import { TargetGenerator } from "../../core/generator.js";
import type { ContractIR, FunctionDefinition } from "../../core/ir.js";
import type { ContractType } from "../../core/types.js";

const scillaType = (type: ContractType): string => {
  if (type.kind === "primitive") {
    switch (type.name) {
      case "bool":
        return "Bool";
      case "string":
        return "String";
      case "address":
        return "ByStr20";
      case "bytes32":
        return "ByStr32";
      case "bytes":
        return "ByStr";
      case "u32":
        return "Uint32";
      case "u64":
        return "Uint64";
      case "u128":
        return "Uint128";
      case "u256":
        return "Uint256";
      default:
        return "Int32";
    }
  }
  if (type.kind === "mapping") {
    return `Map ${scillaType(type.key)} ${scillaType(type.value)}`;
  }
  if (type.kind === "array") {
    return `List ${scillaType(type.item)}`;
  }
  return type.name;
};

const renderTransition = (fn: FunctionDefinition): string => {
  const params = (fn.options.params ?? []).map((param) => `(${param.name} : ${scillaType(param.type)})`).join(" ");
  return `transition ${fn.name}${params}\n  e = {_eventname : "${fn.name}"};\n  event e\nend`;
};

export class ZilliqaGenerator extends TargetGenerator {
  readonly extension = ".scilla";

  render(contract: ContractIR): string {
    const fields = contract.states
      .map((state) => `field ${state.name} : ${scillaType(state.type)} = ${state.type.kind === "primitive" && state.type.name === "address" ? "0x0000000000000000000000000000000000000000" : "0"}`)
      .join("\n");
    const transitions = contract.functions.map(renderTransition).join("\n\n");
    return `scilla_version 0\n\ncontract ${contract.name}\n(\n)\n\n${fields}\n\n${transitions}\n`;
  }
}
