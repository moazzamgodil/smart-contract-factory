import { TargetGenerator } from "../../core/generator.js";
import type { ContractIR, FunctionDefinition } from "../../core/ir.js";
import { renderExpression, renderStatements, type RenderDialect } from "../shared/rendering.js";

const vyperType = (kind: string): string => {
  switch (kind) {
    case "bool":
      return "bool";
    case "string":
      return "String[256]";
    case "address":
      return "address";
    case "bytes":
      return "Bytes[1024]";
    case "bytes32":
      return "bytes32";
    case "u8":
      return "uint8";
    case "u16":
      return "uint16";
    case "u32":
      return "uint32";
    case "u64":
      return "uint64";
    case "u128":
      return "uint128";
    case "u256":
      return "uint256";
    case "i8":
      return "int8";
    case "i16":
      return "int16";
    case "i32":
      return "int32";
    case "i64":
      return "int64";
    case "i128":
      return "int128";
    case "i256":
      return "int256";
    default:
      return kind;
  }
};

const mapType = (type: ContractIR["states"][number]["type"]): string => {
  if (type.kind === "primitive") {
    return vyperType(type.name);
  }
  if (type.kind === "mapping") {
    return `HashMap[${mapType(type.key)}, ${mapType(type.value)}]`;
  }
  if (type.kind === "array") {
    return `DynArray[${mapType(type.item)}, ${type.size ?? 100}]`;
  }
  return type.name;
};

const vyperDialect: RenderDialect = {
  sender: "msg.sender",
  value: "msg.value",
  timestamp: "block.timestamp",
  blockNumber: "block.number",
  chainId: "chain.id",
  require: (condition, message) => `assert ${condition}, ${JSON.stringify(message)}`,
  assert: (condition, message) => `assert ${condition}${message ? `, ${JSON.stringify(message)}` : ""}`,
  revert: (message) => `raise ${JSON.stringify(message)}`,
  transferNative: (to, amount) => `send(${to}, ${amount})`
};

const renderFunction = (fn: FunctionDefinition): string => {
  const params = (fn.options.params ?? []).map((param) => `${param.name}: ${mapType(param.type)}`).join(", ");
  const returnParam = fn.options.returns?.[0];
  const returns = returnParam ? ` -> ${mapType(returnParam.type)}` : "";
  const decorator = fn.options.visibility === "internal" ? "@internal" : "@external";
  return `${decorator}
def ${fn.name}(${params})${returns}:
${renderStatements(fn.body, vyperDialect, 1) || "  pass"}`;
};

export class VyperGenerator extends TargetGenerator {
  readonly extension = ".vy";

  render(contract: ContractIR): string {
    const events = contract.events
      .map((event) => `event ${event.name}:\n${event.fields.map((field) => `  ${field.name}: ${mapType(field.type)}`).join("\n")}`)
      .join("\n\n");
    const states = contract.states.map((state) => `${state.name}: ${mapType(state.type)}`).join("\n");
    const constructorBlock = contract.constructorDef
      ? `@deploy
def __init__(${contract.constructorDef.params.map((param) => `${param.name}: ${mapType(param.type)}`).join(", ")}):
${renderStatements(contract.constructorDef.body, vyperDialect, 1) || "  pass"}`
      : "";
    const functions = contract.functions.map(renderFunction).join("\n\n");
    return [events, states, constructorBlock, functions].filter(Boolean).join("\n\n");
  }
}
