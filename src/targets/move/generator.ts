import { TargetGenerator } from "../../core/generator.js";
import type { ContractIR, FunctionDefinition } from "../../core/ir.js";
import { renderExpression, renderStatements, type RenderDialect } from "../shared/rendering.js";

const moveType = (type: ContractIR["states"][number]["type"]): string => {
  if (type.kind === "primitive") {
    switch (type.name) {
      case "bool":
        return "bool";
      case "address":
        return "address";
      case "u8":
        return "u8";
      case "u16":
        return "u16";
      case "u32":
        return "u32";
      case "u64":
        return "u64";
      case "u128":
        return "u128";
      case "u256":
        return "u256";
      default:
        return "vector<u8>";
    }
  }
  if (type.kind === "array") {
    return `vector<${moveType(type.item)}>`;
  }
  if (type.kind === "struct" || type.kind === "enum") {
    return type.name;
  }
  return "vector<u8>";
};

const moveDialect: RenderDialect = {
  sender: "signer::address_of(account)",
  value: "0",
  timestamp: "timestamp::now_seconds()",
  blockNumber: "0",
  chainId: "0",
  require: (condition, message) => `assert!(${condition}, ${JSON.stringify(message)})`,
  assert: (condition, message) => `assert!(${condition}, ${JSON.stringify(message ?? "assertion failed")})`,
  revert: (message) => `abort ${JSON.stringify(message)}`,
  transferNative: () => "abort 1001"
};

const renderFunction = (fn: FunctionDefinition): string => {
  const params = ["account: &signer", ...(fn.options.params ?? []).map((param) => `${param.name}: ${moveType(param.type)}`)].join(", ");
  return `  public fun ${fn.name}(${params}) {\n${renderStatements(fn.body, moveDialect, 2)}\n  }`;
};

export class MoveGenerator extends TargetGenerator {
  readonly extension = ".move";

  render(contract: ContractIR): string {
    const resources = contract.states.length > 0
      ? `  struct ${contract.name}State has key {\n${contract.states.map((state) => `    ${state.name}: ${moveType(state.type)},`).join("\n")}\n  }\n`
      : "";
    const constructorBlock = contract.constructorDef
      ? `  public entry fun init(account: &signer) {\n${renderStatements(contract.constructorDef.body, moveDialect, 2)}\n  }\n`
      : "";
    const functions = contract.functions.map(renderFunction).join("\n\n");
    return `module smart_contract_factory::${contract.name.toLowerCase()} {\nuse std::signer;\nuse std::timestamp;\n\n${resources}${constructorBlock}${functions}\n}`;
  }
}
