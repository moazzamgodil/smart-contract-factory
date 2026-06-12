import { TargetGenerator } from "../../core/generator.js";
import type { ContractIR, FunctionDefinition } from "../../core/ir.js";
import { renderStatements, type RenderDialect } from "../shared/rendering.js";

const rustType = (type: ContractIR["states"][number]["type"]): string => {
  if (type.kind === "primitive") {
    switch (type.name) {
      case "bool":
        return "bool";
      case "address":
        return "Pubkey";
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
        return "u128";
      default:
        return "String";
    }
  }
  if (type.kind === "array") {
    return `Vec<${rustType(type.item)}>`;
  }
  if (type.kind === "struct" || type.kind === "enum") {
    return type.name;
  }
  return "String";
};

const solanaDialect: RenderDialect = {
  sender: "ctx.accounts.authority.key()",
  value: "0",
  timestamp: "Clock::get()?.unix_timestamp",
  blockNumber: "0",
  chainId: "0",
  require: (condition, message) => `require!(${condition}, SmartContractFactoryError::Custom(${JSON.stringify(message)}.into()))`,
  assert: (condition, message) => `require!(${condition}, SmartContractFactoryError::Custom(${JSON.stringify(message ?? "assertion failed")}.into()))`,
  revert: (message) => `return err!(SmartContractFactoryError::Custom(${JSON.stringify(message)}.into()))`,
  transferNative: () => "return err!(SmartContractFactoryError::NativeTransfersUnsupported)"
};

const renderFunction = (fn: FunctionDefinition): string => {
  const params = (fn.options.params ?? []).map((param) => `${param.name}: ${rustType(param.type)}`).join(", ");
  return `    pub fn ${fn.name}(ctx: Context<Execute>${params ? `, ${params}` : ""}) -> Result<()> {\n${renderStatements(fn.body, solanaDialect, 3)}\n        Ok(())\n    }`;
};

export class SolanaGenerator extends TargetGenerator {
  readonly extension = ".rs";

  render(contract: ContractIR): string {
    const accountState = contract.states.length > 0
      ? `#[account]\npub struct ${contract.name}State {\n${contract.states.map((state) => `    pub ${state.name}: ${rustType(state.type)},`).join("\n")}\n}\n`
      : "";
    const constructorBlock = contract.constructorDef
      ? `    pub fn initialize(ctx: Context<Execute>) -> Result<()> {\n${renderStatements(contract.constructorDef.body, solanaDialect, 3)}\n        Ok(())\n    }\n`
      : "";
    const functions = contract.functions.map(renderFunction).join("\n\n");
    return `use anchor_lang::prelude::*;\n\ndeclare_id!("11111111111111111111111111111111");\n\n#[program]\npub mod ${contract.name.toLowerCase()} {\n    use super::*;\n\n${constructorBlock}${functions}\n}\n\n#[derive(Accounts)]\npub struct Execute<'info> {\n    #[account(mut)]\n    pub authority: Signer<'info>,\n}\n\n#[error_code]\npub enum SmartContractFactoryError {\n    #[msg("Native transfers are unsupported in this generated template")]\n    NativeTransfersUnsupported,\n    #[msg("Custom runtime error")]\n    Custom(String),\n}\n\n${accountState}`;
  }
}
