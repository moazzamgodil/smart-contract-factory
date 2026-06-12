import type { Expression, Statement } from "../../core/ir.js";
import type { ContractType } from "../../core/types.js";
import { indent } from "../../core/generator.js";

export interface RenderDialect {
  sender: string;
  value: string;
  timestamp: string;
  blockNumber: string;
  chainId: string;
  require: (condition: string, message: string) => string;
  assert: (condition: string, message?: string) => string;
  revert: (message: string) => string;
  transferNative: (to: string, amount: string) => string;
}

export const primitiveTypeMap = {
  bool: "bool",
  string: "string",
  address: "address",
  bytes: "bytes",
  bytes32: "bytes32",
  u8: "uint8",
  u16: "uint16",
  u32: "uint32",
  u64: "uint64",
  u128: "uint128",
  u256: "uint256",
  i8: "int8",
  i16: "int16",
  i32: "int32",
  i64: "int64",
  i128: "int128",
  i256: "int256"
} as const;

export const renderGenericType = (
  type: ContractType,
  primitiveOverride?: Partial<Record<keyof typeof primitiveTypeMap, string>>
): string => {
  if (type.kind === "primitive") {
    return primitiveOverride?.[type.name] ?? primitiveTypeMap[type.name];
  }
  if (type.kind === "mapping") {
    return `mapping(${renderGenericType(type.key, primitiveOverride)} => ${renderGenericType(type.value, primitiveOverride)})`;
  }
  if (type.kind === "array") {
    return `${renderGenericType(type.item, primitiveOverride)}[${type.size ?? ""}]`;
  }
  if (type.kind === "struct" || type.kind === "enum") {
    return type.name;
  }
  return "unknown";
};

export const renderExpression = (expression: Expression, dialect: RenderDialect): string => {
  switch (expression.kind) {
    case "literal":
      if (typeof expression.value === "string") {
        return JSON.stringify(expression.value);
      }
      return String(expression.value);
    case "ref":
      return String(expression.value);
    case "binary":
      return `${renderExpression(expression.left!, dialect)} ${expression.operator} ${renderExpression(expression.right!, dialect)}`;
    case "call":
      if (expression.callee === "sender") {
        return dialect.sender;
      }
      if (expression.callee === "value") {
        return dialect.value;
      }
      if (expression.callee === "timestamp") {
        return dialect.timestamp;
      }
      if (expression.callee === "blockNumber") {
        return dialect.blockNumber;
      }
      if (expression.callee === "chainId") {
        return dialect.chainId;
      }
      return `${expression.callee}(${(expression.args ?? []).map((arg) => renderExpression(arg, dialect)).join(", ")})`;
    case "member":
      return `${renderExpression(expression.target!, dialect)}.${expression.property}`;
    case "index":
      return `${renderExpression(expression.target!, dialect)}[${renderExpression(expression.index!, dialect)}]`;
    case "raw":
      return expression.raw ?? "";
    default:
      return "";
  }
};

export const renderStatements = (
  statements: Statement[],
  dialect: RenderDialect,
  level: number
): string => statements.map((statement) => renderStatement(statement, dialect, level)).join("\n");

export const renderStatement = (
  statement: Statement,
  dialect: RenderDialect,
  level: number
): string => {
  const pad = indent(level);
  switch (statement.kind) {
    case "assign":
      return `${pad}${statement.target} = ${renderExpression(statement.value, dialect)};`;
    case "expression":
      return `${pad}${renderExpression(statement.expression, dialect)};`;
    case "require":
      return `${pad}${dialect.require(renderExpression(statement.condition, dialect), statement.message)};`;
    case "assert":
      return `${pad}${dialect.assert(renderExpression(statement.condition, dialect), statement.message)};`;
    case "revert":
      return `${pad}${dialect.revert(statement.message)};`;
    case "emit":
      return `${pad}emit ${statement.eventName}(${Object.values(statement.data)
        .map((value) => renderExpression(value, dialect))
        .join(", ")});`;
    case "return":
      return statement.value
        ? `${pad}return ${renderExpression(statement.value, dialect)};`
        : `${pad}return;`;
    case "transfer_native":
      return `${pad}${dialect.transferNative(
        renderExpression(statement.to, dialect),
        renderExpression(statement.amount, dialect)
      )};`;
    case "break":
      return `${pad}break;`;
    case "continue":
      return `${pad}continue;`;
    case "if": {
      const elseIfBranches = statement.elseIf
        .map((branch) => ` else if (${renderExpression(branch.condition, dialect)}) {\n${renderStatements(branch.body, dialect, level + 1)}\n${pad}}`)
        .join("");
      const elseBranch = statement.elseBranch
        ? ` else {\n${renderStatements(statement.elseBranch, dialect, level + 1)}\n${pad}}`
        : "";
      return `${pad}if (${renderExpression(statement.condition, dialect)}) {\n${renderStatements(
        statement.then,
        dialect,
        level + 1
      )}\n${pad}}${elseIfBranches}${elseBranch}`;
    }
    case "for": {
      const init = statement.init && statement.init.kind === "assign"
        ? `${statement.init.target} = ${renderExpression(statement.init.value, dialect)}`
        : "";
      const condition = statement.condition ? renderExpression(statement.condition, dialect) : "";
      const step = statement.step && statement.step.kind === "assign"
        ? `${statement.step.target} = ${renderExpression(statement.step.value, dialect)}`
        : "";
      return `${pad}for (${init}; ${condition}; ${step}) {\n${renderStatements(statement.body, dialect, level + 1)}\n${pad}}`;
    }
    case "while":
      return `${pad}while (${renderExpression(statement.condition, dialect)}) {\n${renderStatements(statement.body, dialect, level + 1)}\n${pad}}`;
  }
};
