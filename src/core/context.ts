import type {
  ElseIfBranch,
  Expression,
  FunctionOptions,
  Statement
} from "./ir.js";
import { ValidationError } from "./errors.js";

type ValueInput = Expr | Expression | string | number | boolean | null;
type BlockCallback = (ctx: ContractFunctionContext) => void;

const toExpression = (value: ValueInput): Expression => {
  if (value instanceof Expr) {
    return value.node;
  }

  if (typeof value === "object" && value !== null && "kind" in value) {
    return value;
  }

  if (typeof value === "string") {
    if (value.startsWith("\"") && value.endsWith("\"")) {
      return { kind: "literal", value: value.slice(1, -1) };
    }

    if (/^(true|false)$/u.test(value)) {
      return { kind: "literal", value: value === "true" };
    }

    if (/^0x[a-fA-F0-9]+$/u.test(value) || /^[A-Za-z_][A-Za-z0-9_\[\]\.]*$/u.test(value)) {
      return { kind: "ref", value };
    }

    if (/^-?\d+$/u.test(value)) {
      return { kind: "literal", value: Number(value) };
    }

    return { kind: "raw", raw: value };
  }

  return { kind: "literal", value };
};

export class Expr {
  readonly node: Expression;

  constructor(node: Expression) {
    this.node = node;
  }

  eq(other: ValueInput): Expr {
    return new Expr({ kind: "binary", operator: "==", left: this.node, right: toExpression(other) });
  }

  neq(other: ValueInput): Expr {
    return new Expr({ kind: "binary", operator: "!=", left: this.node, right: toExpression(other) });
  }

  gt(other: ValueInput): Expr {
    return new Expr({ kind: "binary", operator: ">", left: this.node, right: toExpression(other) });
  }

  gte(other: ValueInput): Expr {
    return new Expr({ kind: "binary", operator: ">=", left: this.node, right: toExpression(other) });
  }

  lt(other: ValueInput): Expr {
    return new Expr({ kind: "binary", operator: "<", left: this.node, right: toExpression(other) });
  }

  lte(other: ValueInput): Expr {
    return new Expr({ kind: "binary", operator: "<=", left: this.node, right: toExpression(other) });
  }
}

export class ConditionalBuilder {
  private readonly parent: ContractFunctionContext;
  private readonly rootCondition: Expression;
  private readonly thenStatements: Statement[];
  private readonly elseIfBranches: ElseIfBranch[] = [];
  private elseBranch?: Statement[];

  constructor(parent: ContractFunctionContext, condition: Expression, thenStatements: Statement[]) {
    this.parent = parent;
    this.rootCondition = condition;
    this.thenStatements = thenStatements;
  }

  elseIf(condition: ValueInput, callback: BlockCallback): ConditionalBuilder {
    const branchContext = new ContractFunctionContext(this.parent.functionOptions);
    callback(branchContext);
    this.elseIfBranches.push({
      condition: toExpression(condition),
      body: branchContext.statements
    });
    return this;
  }

  else(callback: BlockCallback): ContractFunctionContext {
    const branchContext = new ContractFunctionContext(this.parent.functionOptions);
    callback(branchContext);
    this.elseBranch = branchContext.statements;
    const statement: Statement = {
      kind: "if",
      condition: this.rootCondition,
      then: this.thenStatements,
      elseIf: this.elseIfBranches,
      elseBranch: this.elseBranch
    };
    this.parent.push(statement);
    return this.parent;
  }

  end(): ContractFunctionContext {
    const statement: Statement = this.elseBranch
      ? {
          kind: "if",
          condition: this.rootCondition,
          then: this.thenStatements,
          elseIf: this.elseIfBranches,
          elseBranch: this.elseBranch
        }
      : {
          kind: "if",
          condition: this.rootCondition,
          then: this.thenStatements,
          elseIf: this.elseIfBranches
        };
    this.parent.push(statement);
    return this.parent;
  }
}

export class ContractFunctionContext {
  readonly statements: Statement[] = [];
  readonly functionOptions: FunctionOptions | undefined;

  constructor(functionOptions?: FunctionOptions) {
    this.functionOptions = functionOptions;
  }

  push(statement: Statement): void {
    this.statements.push(statement);
  }

  ref(name: string): Expr {
    return new Expr({ kind: "ref", value: name });
  }

  literal(value: string | number | boolean | null): Expr {
    return new Expr({ kind: "literal", value });
  }

  raw(value: string): Expr {
    return new Expr({ kind: "raw", raw: value });
  }

  sender(): Expr {
    return new Expr({ kind: "call", callee: "sender", args: [] });
  }

  value(): Expr {
    return new Expr({ kind: "call", callee: "value", args: [] });
  }

  timestamp(): Expr {
    return new Expr({ kind: "call", callee: "timestamp", args: [] });
  }

  blockNumber(): Expr {
    return new Expr({ kind: "call", callee: "blockNumber", args: [] });
  }

  chainId(): Expr {
    return new Expr({ kind: "call", callee: "chainId", args: [] });
  }

  add(left: ValueInput, right: ValueInput): Expr {
    return new Expr({ kind: "binary", operator: "+", left: toExpression(left), right: toExpression(right) });
  }

  sub(left: ValueInput, right: ValueInput): Expr {
    return new Expr({ kind: "binary", operator: "-", left: toExpression(left), right: toExpression(right) });
  }

  mul(left: ValueInput, right: ValueInput): Expr {
    return new Expr({ kind: "binary", operator: "*", left: toExpression(left), right: toExpression(right) });
  }

  div(left: ValueInput, right: ValueInput): Expr {
    return new Expr({ kind: "binary", operator: "/", left: toExpression(left), right: toExpression(right) });
  }

  mod(left: ValueInput, right: ValueInput): Expr {
    return new Expr({ kind: "binary", operator: "%", left: toExpression(left), right: toExpression(right) });
  }

  eq(left: ValueInput, right: ValueInput): Expr {
    return this.refOrExpr(left).eq(right);
  }

  neq(left: ValueInput, right: ValueInput): Expr {
    return this.refOrExpr(left).neq(right);
  }

  gt(left: ValueInput, right: ValueInput): Expr {
    return this.refOrExpr(left).gt(right);
  }

  gte(left: ValueInput, right: ValueInput): Expr {
    return this.refOrExpr(left).gte(right);
  }

  lt(left: ValueInput, right: ValueInput): Expr {
    return this.refOrExpr(left).lt(right);
  }

  lte(left: ValueInput, right: ValueInput): Expr {
    return this.refOrExpr(left).lte(right);
  }

  assign(target: string, value: ValueInput): void {
    this.push({ kind: "assign", target, value: toExpression(value) });
  }

  require(condition: ValueInput, message: string): void {
    this.push({ kind: "require", condition: toExpression(condition), message });
  }

  assert(condition: ValueInput, message?: string): void {
    this.push(
      message
        ? { kind: "assert", condition: toExpression(condition), message }
        : { kind: "assert", condition: toExpression(condition) }
    );
  }

  revert(message: string): void {
    this.push({ kind: "revert", message });
  }

  emit(eventName: string, data: Record<string, ValueInput>): void {
    const normalized = Object.fromEntries(
      Object.entries(data).map(([key, value]) => [key, toExpression(value)])
    );
    this.push({ kind: "emit", eventName, data: normalized });
  }

  return(value?: ValueInput): void {
    this.push(value === undefined ? { kind: "return" } : { kind: "return", value: toExpression(value) });
  }

  break(): void {
    this.push({ kind: "break" });
  }

  continue(): void {
    this.push({ kind: "continue" });
  }

  transferNative(address: ValueInput, amount: ValueInput): void {
    this.push({
      kind: "transfer_native",
      to: toExpression(address),
      amount: toExpression(amount)
    });
  }

  expression(expression: ValueInput): void {
    this.push({ kind: "expression", expression: toExpression(expression) });
  }

  if(condition: ValueInput, callback: BlockCallback): ConditionalBuilder {
    const branchContext = new ContractFunctionContext(this.functionOptions);
    callback(branchContext);
    return new ConditionalBuilder(this, toExpression(condition), branchContext.statements);
  }

  while(condition: ValueInput, callback: BlockCallback): void {
    const branchContext = new ContractFunctionContext(this.functionOptions);
    callback(branchContext);
    this.push({
      kind: "while",
      condition: toExpression(condition),
      body: branchContext.statements
    });
  }

  for(
    init: Statement | undefined,
    condition: ValueInput | undefined,
    step: Statement | undefined,
    callback: BlockCallback
  ): void {
    const branchContext = new ContractFunctionContext(this.functionOptions);
    callback(branchContext);
    this.push(
      init || condition !== undefined || step
        ? {
            kind: "for",
            ...(init ? { init } : {}),
            ...(condition === undefined ? {} : { condition: toExpression(condition) }),
            ...(step ? { step } : {}),
            body: branchContext.statements
          }
        : {
            kind: "for",
            body: branchContext.statements
          }
    );
  }

  statementAssign(target: string, value: ValueInput): Statement {
    return { kind: "assign", target, value: toExpression(value) };
  }

  private refOrExpr(value: ValueInput): Expr {
    if (value instanceof Expr) {
      return value;
    }

    if (typeof value === "object" && value !== null && "kind" in value) {
      return new Expr(value);
    }

    if (typeof value === "string" && value.length === 0) {
      throw new ValidationError("Empty string cannot be used as expression");
    }

    return new Expr(toExpression(value));
  }
}
