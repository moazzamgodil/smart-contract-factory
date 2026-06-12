import type { CompilationOptions, ContractIR, Statement, Target } from "./ir.js";
import type { ContractType } from "./types.js";
import { UnsupportedFeatureError, ValidationError } from "./errors.js";

const targetCapabilities: Record<Target, { mappings: boolean; inheritance: boolean; modifiers: boolean; events: boolean }> = {
  solidity: { mappings: true, inheritance: true, modifiers: true, events: true },
  vyper: { mappings: true, inheritance: false, modifiers: false, events: true },
  move: { mappings: false, inheritance: false, modifiers: false, events: false },
  cairo: { mappings: true, inheritance: false, modifiers: false, events: true },
  solana: { mappings: false, inheritance: false, modifiers: false, events: true },
  ton: { mappings: true, inheritance: false, modifiers: false, events: true },
  tron: { mappings: true, inheritance: true, modifiers: true, events: true },
  venom: { mappings: true, inheritance: true, modifiers: false, events: true },
  cardano: { mappings: false, inheritance: false, modifiers: false, events: false },
  xrp: { mappings: false, inheritance: false, modifiers: false, events: false },
  zilliqa: { mappings: true, inheritance: false, modifiers: false, events: true }
};

const visitType = (type: ContractType, callback: (type: ContractType) => void): void => {
  callback(type);
  if (type.kind === "mapping") {
    visitType(type.key, callback);
    visitType(type.value, callback);
  }
  if (type.kind === "array") {
    visitType(type.item, callback);
  }
  if (type.kind === "struct") {
    for (const field of type.fields) {
      visitType(field.type, callback);
    }
  }
};

const validateStatement = (statement: Statement, target: Target): void => {
  if (target === "move" && statement.kind === "transfer_native") {
    throw new UnsupportedFeatureError("Move target does not support transferNative via core generator");
  }

  if (target === "vyper" && statement.kind === "for" && statement.init?.kind === "assign") {
    return;
  }

  if (target === "solana" && statement.kind === "require") {
    return;
  }

  if (target === "xrp" && statement.kind === "transfer_native") {
    throw new UnsupportedFeatureError("XRP Hooks target does not support transferNative via generated hooks");
  }
};

export const validateIR = (contract: ContractIR, options: CompilationOptions): void => {
  if (!contract.name) {
    throw new ValidationError("Contract name is required");
  }

  const caps = targetCapabilities[options.target];

  if (!caps.inheritance && contract.inheritance.length > 0) {
    throw new UnsupportedFeatureError(`${options.target} generator does not support inheritance`);
  }

  if (!caps.modifiers && contract.modifiers.length > 0) {
    throw new UnsupportedFeatureError(`${options.target} generator does not support modifiers`);
  }

  if (!caps.events && contract.events.length > 0) {
    throw new UnsupportedFeatureError(`${options.target} generator does not support events`);
  }

  for (const state of contract.states) {
    visitType(state.type, (type) => {
      if (!caps.mappings && type.kind === "mapping") {
        throw new UnsupportedFeatureError(`${options.target} generator does not support mapping types`);
      }
    });
  }

  for (const fn of contract.functions) {
    if (fn.options.supportedTargets && !fn.options.supportedTargets.includes(options.target)) {
      throw new UnsupportedFeatureError(`Function ${fn.name} is not supported for target ${options.target}`);
    }
    for (const statement of fn.body) {
      validateStatement(statement, options.target);
    }
  }

  if (contract.constructorDef) {
    for (const statement of contract.constructorDef.body) {
      validateStatement(statement, options.target);
    }
  }
};
