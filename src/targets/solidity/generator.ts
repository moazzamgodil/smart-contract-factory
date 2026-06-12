import { TargetGenerator } from "../../core/generator.js";
import type { ContractIR, FunctionDefinition } from "../../core/ir.js";
import type { ContractType } from "../../core/types.js";
import { renderExpression, renderGenericType, renderStatements, type RenderDialect } from "../shared/rendering.js";

const solidityDialect: RenderDialect = {
  sender: "msg.sender",
  value: "msg.value",
  timestamp: "block.timestamp",
  blockNumber: "block.number",
  chainId: "block.chainid",
  require: (condition, message) => `require(${condition}, ${JSON.stringify(message)})`,
  assert: (condition, message) => (message ? `if (!(${condition})) revert(${JSON.stringify(message)})` : `assert(${condition})`),
  revert: (message) => `revert(${JSON.stringify(message)})`,
  transferNative: (to, amount) => `payable(${to}).transfer(${amount})`
};

const renderFunction = (fn: FunctionDefinition): string => {
  const params = (fn.options.params ?? [])
    .map((param) => `${renderGenericType(param.type)} ${param.name}`)
    .join(", ");
  const returns = (fn.options.returns ?? []).length > 0
    ? ` returns (${(fn.options.returns ?? []).map((param) => `${renderGenericType(param.type)} ${param.name}`).join(", ")})`
    : "";
  const modifiers = fn.options.modifiers?.join(" ") ? ` ${fn.options.modifiers?.join(" ")}` : "";
  const flags = [fn.options.visibility ?? "public", fn.options.payable ? "payable" : "", fn.options.view ? "view" : "", fn.options.pure ? "pure" : ""]
    .filter(Boolean)
    .join(" ");
  return `  function ${fn.name}(${params}) ${flags}${modifiers}${returns} {\n${renderStatements(fn.body, solidityDialect, 2)}\n  }`;
};

export class SolidityGenerator extends TargetGenerator {
  readonly extension = ".sol";

  render(contract: ContractIR): string {
    const structTypes = contract.states
      .map((state) => state.type)
      .filter((type): type is Extract<ContractType, { kind: "struct" }> => type.kind === "struct")
      .filter((value, index, array) => array.findIndex((item) => item.name === value.name) === index);
    const enumTypes = contract.states
      .map((state) => state.type)
      .filter((type): type is Extract<ContractType, { kind: "enum" }> => type.kind === "enum")
      .filter((value, index, array) => array.findIndex((item) => item.name === value.name) === index);
    const inheritance = contract.inheritance.length > 0 ? ` is ${contract.inheritance.join(", ")}` : "";
    const structs = structTypes
      .map((type) => `  struct ${type.name} {\n${type.fields.map((field) => `    ${renderGenericType(field.type)} ${field.name};`).join("\n")}\n  }`)
      .join("\n\n");
    const enums = enumTypes
      .map((type) => `  enum ${type.name} { ${type.values.join(", ")} }`)
      .join("\n\n");
    const events = contract.events
      .map((event) => `  event ${event.name}(${event.fields.map((field) => `${renderGenericType(field.type)} ${field.name}`).join(", ")});`)
      .join("\n");
    const states = contract.states
      .map((state) => {
        const visibility = state.visibility ?? "private";
        const immutable = state.immutable ? " immutable" : "";
        const initial = state.initialValue ? ` = ${renderExpression(state.initialValue, solidityDialect)}` : "";
        return `  ${renderGenericType(state.type)} ${visibility}${immutable} ${state.name}${initial};`;
      })
      .join("\n");
    const constructorBlock = contract.constructorDef
      ? `\n  constructor(${contract.constructorDef.params
          .map((param) => `${renderGenericType(param.type)} ${param.name}`)
          .join(", ")}) {\n${renderStatements(contract.constructorDef.body, solidityDialect, 2)}\n  }\n`
      : "";
    const functions = contract.functions.map(renderFunction).join("\n\n");
    return `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract ${contract.name}${inheritance} {
${[structs, enums, events, states].filter(Boolean).join("\n\n")}
${constructorBlock}${functions ? `\n${functions}\n` : ""}
}`;
  }
}
