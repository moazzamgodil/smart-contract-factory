import { TargetGenerator } from "../../core/generator.js";
import type { ContractIR, FunctionDefinition } from "../../core/ir.js";
import type { ContractType } from "../../core/types.js";
import { renderExpression, renderStatements, type RenderDialect } from "../shared/rendering.js";

const tolkType = (type: ContractType): string => {
  if (type.kind === "primitive") {
    switch (type.name) {
      case "bool":
        return "bool";
      case "string":
        return "string";
      case "address":
        return "address";
      case "bytes":
      case "bytes32":
        return "slice";
      case "u8":
      case "u16":
      case "u32":
      case "u64":
      case "u128":
      case "u256":
      case "i8":
      case "i16":
      case "i32":
      case "i64":
      case "i128":
      case "i256":
        return "int";
    }
  }
  if (type.kind === "mapping") {
    return `map<${tolkType(type.key)}, ${tolkType(type.value)}>`;
  }
  if (type.kind === "array") {
    return `array<${tolkType(type.item)}>`;
  }
  return type.name;
};

const tonDialect: RenderDialect = {
  sender: "in.src",
  value: "in.valueCoins",
  timestamp: "now()",
  blockNumber: "0",
  chainId: "0",
  require: (condition, message) => `assert (${condition}) throw ${JSON.stringify(message)}`,
  assert: (condition, message) => `assert (${condition}) throw ${JSON.stringify(message ?? "assertion failed")}`,
  revert: (message) => `throw ${JSON.stringify(message)}`,
  transferNative: (to, amount) => `send(SendParameters { to: ${to}, value: ${amount}, bounce: false })`
};

const renderFunction = (fn: FunctionDefinition): string => {
  const params = (fn.options.params ?? []).map((param) => `${param.name}: ${tolkType(param.type)}`).join(", ");
  const returnType = fn.options.returns?.[0] ? `: ${tolkType(fn.options.returns[0].type)}` : "";
  return `fun ${fn.name}(${params})${returnType} {\n${renderStatements(fn.body, tonDialect, 1)}\n}`;
};

export class TonGenerator extends TargetGenerator {
  readonly extension = ".tolk";

  render(contract: ContractIR): string {
    const storageFields = contract.states.map((state) => `  ${state.name}: ${tolkType(state.type)}`).join("\n");
    const events = contract.events
      .map((event) => `struct ${event.name}Event {\n${event.fields.map((field) => `  ${field.name}: ${tolkType(field.type)}`).join("\n")}\n}`)
      .join("\n\n");
    const constructorBlock = contract.constructorDef
      ? `fun init() {\n${renderStatements(contract.constructorDef.body, tonDialect, 1)}\n}\n`
      : "";
    const functions = contract.functions.map(renderFunction).join("\n\n");
    return `struct Storage {\n${storageFields}\n}\n\ncontract ${contract.name} {\n  storage: Storage\n}\n\n${events ? `${events}\n\n` : ""}${constructorBlock}${functions}`;
  }
}
