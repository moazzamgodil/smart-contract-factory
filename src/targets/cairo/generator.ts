import { TargetGenerator } from "../../core/generator.js";
import type { ContractIR, FunctionDefinition } from "../../core/ir.js";
import { renderStatements, type RenderDialect } from "../shared/rendering.js";

const cairoType = (type: ContractIR["states"][number]["type"]): string => {
  if (type.kind === "primitive") {
    switch (type.name) {
      case "bool":
        return "bool";
      case "address":
        return "ContractAddress";
      default:
        return "u256";
    }
  }
  if (type.kind === "mapping") {
    return `LegacyMap::<${cairoType(type.key)}, ${cairoType(type.value)}>`;
  }
  if (type.kind === "array") {
    return `Array::<${cairoType(type.item)}>`;
  }
  return type.name;
};

const cairoDialect: RenderDialect = {
  sender: "get_caller_address()",
  value: "0",
  timestamp: "get_block_timestamp()",
  blockNumber: "get_block_number()",
  chainId: "get_tx_info().unbox().chain_id",
  require: (condition, message) => `assert(${condition}, ${JSON.stringify(message)})`,
  assert: (condition, message) => `assert(${condition}, ${JSON.stringify(message ?? "assertion failed")})`,
  revert: (message) => `panic_with_felt252(${JSON.stringify(message)})`,
  transferNative: () => "panic_with_felt252('native transfer unsupported')"
};

const renderFunction = (fn: FunctionDefinition): string => {
  const params = (fn.options.params ?? []).map((param) => `${param.name}: ${cairoType(param.type)}`).join(", ");
  return `    fn ${fn.name}(ref self: ContractState${params ? `, ${params}` : ""}) {\n${renderStatements(fn.body, cairoDialect, 3)}\n    }`;
};

export class CairoGenerator extends TargetGenerator {
  readonly extension = ".cairo";

  render(contract: ContractIR): string {
    const storage = contract.states
      .map((state) => `        ${state.name}: ${cairoType(state.type)},`)
      .join("\n");
    const events = contract.events.length > 0
      ? `    #[event]\n    #[derive(Drop, starknet::Event)]\n    enum Event {\n${contract.events.map((event) => `        ${event.name}: ${event.name},`).join("\n")}\n    }\n`
      : "";
    const eventStructs = contract.events
      .map((event) => `    #[derive(Drop, starknet::Event)]\n    struct ${event.name} {\n${event.fields.map((field) => `        ${field.name}: ${cairoType(field.type)},`).join("\n")}\n    }\n`)
      .join("\n");
    const constructorBlock = contract.constructorDef
      ? `    #[constructor]\n    fn constructor(ref self: ContractState) {\n${renderStatements(contract.constructorDef.body, cairoDialect, 3)}\n    }\n`
      : "";
    const functions = contract.functions.map(renderFunction).join("\n\n");
    return `#[starknet::contract]\nmod ${contract.name.toLowerCase()} {\n    use starknet::ContractAddress;\n    use starknet::get_block_number;\n    use starknet::get_block_timestamp;\n    use starknet::get_caller_address;\n    use starknet::get_tx_info;\n\n    #[storage]\n    struct Storage {\n${storage}\n    }\n\n${events}${eventStructs}${constructorBlock}${functions}\n}`;
  }
}
