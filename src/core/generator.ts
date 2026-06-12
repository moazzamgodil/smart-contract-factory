import type { ContractIR, Expression, Statement } from "./ir.js";
import type { ContractType } from "./types.js";

export interface GeneratorContext {
  renderType(type: ContractType): string;
  renderExpression(expression: Expression): string;
  renderStatement(statement: Statement, indent: number): string;
  indent(level: number): string;
}

export abstract class TargetGenerator {
  abstract readonly extension: string;
  abstract render(contract: ContractIR): string;
}

export const indent = (level: number): string => "  ".repeat(level);
