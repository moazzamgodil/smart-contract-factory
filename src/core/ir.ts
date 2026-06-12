import type { ContractType, ParameterDefinition } from "./types.js";

export type Target =
  | "solidity"
  | "vyper"
  | "move"
  | "cairo"
  | "solana"
  | "ton"
  | "tron"
  | "venom"
  | "cardano"
  | "xrp"
  | "zilliqa";

export type Visibility = "public" | "private" | "internal" | "external";

export interface SourceLocation {
  file?: string;
  line?: number;
  column?: number;
}

export interface ContractOptions {
  name: string;
  target?: Target;
}

export interface StateVariable {
  name: string;
  type: ContractType;
  mutable?: boolean;
  immutable?: boolean;
  visibility?: Visibility;
  initialValue?: Expression;
}

export interface EventDefinition {
  name: string;
  fields: ParameterDefinition[];
}

export interface ModifierDefinition {
  name: string;
  params: ParameterDefinition[];
  body: Statement[];
}

export interface InterfaceDefinition {
  name: string;
  functions: FunctionDefinition[];
}

export interface FunctionOptions {
  visibility?: Visibility;
  payable?: boolean;
  view?: boolean;
  pure?: boolean;
  mutability?: "mutable" | "immutable";
  params?: ParameterDefinition[];
  returns?: ParameterDefinition[];
  modifiers?: string[];
  supportedTargets?: Target[];
}

export interface ConstructorDefinition {
  params: ParameterDefinition[];
  body: Statement[];
}

export interface FunctionDefinition {
  kind: "function";
  name: string;
  options: FunctionOptions;
  body: Statement[];
}

export interface Expression {
  kind:
    | "literal"
    | "ref"
    | "binary"
    | "call"
    | "member"
    | "index"
    | "raw";
  type?: ContractType;
  value?: string | number | boolean | null;
  operator?: string;
  left?: Expression;
  right?: Expression;
  callee?: string;
  args?: Expression[];
  target?: Expression;
  property?: string;
  index?: Expression;
  raw?: string;
}

export type Statement =
  | { kind: "assign"; target: string; value: Expression }
  | { kind: "expression"; expression: Expression }
  | { kind: "require"; condition: Expression; message: string }
  | { kind: "assert"; condition: Expression; message?: string }
  | { kind: "revert"; message: string }
  | { kind: "emit"; eventName: string; data: Record<string, Expression> }
  | { kind: "return"; value?: Expression }
  | { kind: "transfer_native"; to: Expression; amount: Expression }
  | { kind: "break" }
  | { kind: "continue" }
  | { kind: "if"; condition: Expression; then: Statement[]; elseIf: ElseIfBranch[]; elseBranch?: Statement[] }
  | { kind: "for"; init?: Statement; condition?: Expression; step?: Statement; body: Statement[] }
  | { kind: "while"; condition: Expression; body: Statement[] };

export interface ElseIfBranch {
  condition: Expression;
  body: Statement[];
}

export interface ContractIR {
  kind: "contract";
  name: string;
  defaultTarget?: Target;
  states: StateVariable[];
  events: EventDefinition[];
  modifiers: ModifierDefinition[];
  interfaces: InterfaceDefinition[];
  inheritance: string[];
  constructorDef?: ConstructorDefinition;
  functions: FunctionDefinition[];
  metadata?: {
    source?: SourceLocation;
  };
}

export interface CompilationOptions {
  target: Target;
  outDir?: string;
  projectName?: string;
  optimize?: boolean;
}

export interface CompilationArtifact {
  target: Target;
  contractName: string;
  extension: string;
  code: string;
  outputPath?: string;
}
