import { TargetGenerator } from "../../core/generator.js";
import type { ContractIR, FunctionDefinition } from "../../core/ir.js";
import type { ContractType } from "../../core/types.js";
import { renderExpression } from "../shared/rendering.js";

const aikenType = (type: ContractType): string => {
  if (type.kind === "primitive") {
    switch (type.name) {
      case "bool":
        return "Bool";
      case "string":
        return "ByteArray";
      case "address":
        return "ByteArray";
      case "bytes":
      case "bytes32":
        return "ByteArray";
      default:
        return "Int";
    }
  }
  if (type.kind === "array") {
    return `List<${aikenType(type.item)}>`;
  }
  if (type.kind === "struct" || type.kind === "enum") {
    return type.name;
  }
  return "Data";
};

const renderBody = (fn: FunctionDefinition): string => {
  const lines = fn.body.map((statement) => {
    if (statement.kind === "require" || statement.kind === "assert") {
      return `  expect ${renderExpression(statement.condition, {
        sender: "owner",
        value: "0",
        timestamp: "0",
        blockNumber: "0",
        chainId: "0",
        require: () => "",
        assert: () => "",
        revert: () => "",
        transferNative: () => ""
      })}`;
    }
    if (statement.kind === "return" && statement.value) {
      return `  ${renderExpression(statement.value, {
        sender: "owner",
        value: "0",
        timestamp: "0",
        blockNumber: "0",
        chainId: "0",
        require: () => "",
        assert: () => "",
        revert: () => "",
        transferNative: () => ""
      })}`;
    }
    return "  True";
  });
  return lines.length > 0 ? lines.join("\n") : "  True";
};

const renderFunction = (fn: FunctionDefinition): string => {
  const params = (fn.options.params ?? []).map((param) => `${param.name}: ${aikenType(param.type)}`).join(", ");
  return `validator ${fn.name}(${params}) {\n${renderBody(fn)}\n}`;
};

export class CardanoGenerator extends TargetGenerator {
  readonly extension = ".ak";

  render(contract: ContractIR): string {
    const types = contract.states.map((state) => `type ${state.name}_state = ${aikenType(state.type)}`).join("\n");
    const validators = contract.functions.map(renderFunction).join("\n\n");
    return `use aiken/collection/list\n\n${types}\n\n${validators}\n`;
  }
}
