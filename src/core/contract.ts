import { ContractFunctionContext } from "./context.js";
import type {
  ConstructorDefinition,
  ContractIR,
  ContractOptions,
  EventDefinition,
  FunctionDefinition,
  FunctionOptions,
  InterfaceDefinition,
  ModifierDefinition,
  StateVariable
} from "./ir.js";
import type { ParameterDefinition, ContractType } from "./types.js";

type ContextCallback = (ctx: ContractFunctionContext) => void;

class ContractImpl {
  private readonly ir: ContractIR;

  constructor(options: ContractOptions) {
    this.ir = {
      kind: "contract",
      name: options.name,
      ...(options.target ? { defaultTarget: options.target } : {}),
      states: [],
      events: [],
      modifiers: [],
      interfaces: [],
      inheritance: [],
      functions: []
    };
  }

  state(name: string, type: ContractType, options: Omit<StateVariable, "name" | "type"> = {}): this {
    this.ir.states.push({
      name,
      type,
      ...options
    });
    return this;
  }

  event(name: string, fields: ParameterDefinition[]): this {
    const definition: EventDefinition = { name, fields };
    this.ir.events.push(definition);
    return this;
  }

  modifier(name: string, params: ParameterDefinition[] = [], callback: ContextCallback): this {
    const ctx = new ContractFunctionContext();
    callback(ctx);
    const definition: ModifierDefinition = { name, params, body: ctx.statements };
    this.ir.modifiers.push(definition);
    return this;
  }

  interface(name: string, functions: FunctionDefinition[]): this {
    const definition: InterfaceDefinition = { name, functions };
    this.ir.interfaces.push(definition);
    return this;
  }

  inherit(...contracts: string[]): this {
    this.ir.inheritance.push(...contracts);
    return this;
  }

  defineConstructor(callback: ContextCallback, params: ParameterDefinition[] = []): this {
    const ctx = new ContractFunctionContext();
    callback(ctx);
    const definition: ConstructorDefinition = {
      params,
      body: ctx.statements
    };
    this.ir.constructorDef = definition;
    return this;
  }

  function(name: string, options: FunctionOptions = {}, callback: ContextCallback): this {
    const ctx = new ContractFunctionContext(options);
    callback(ctx);
    this.ir.functions.push({
      kind: "function",
      name,
      options,
      body: ctx.statements
    });
    return this;
  }

  toIR(): ContractIR {
    return structuredClone(this.ir);
  }
}

export interface ContractInstance {
  state(name: string, type: ContractType, options?: Omit<StateVariable, "name" | "type">): this;
  event(name: string, fields: ParameterDefinition[]): this;
  modifier(name: string, params: ParameterDefinition[] | undefined, callback: ContextCallback): this;
  interface(name: string, functions: FunctionDefinition[]): this;
  inherit(...contracts: string[]): this;
  constructor(callback: ContextCallback, params?: ParameterDefinition[]): this;
  function(name: string, options: FunctionOptions | undefined, callback: ContextCallback): this;
  toIR(): ContractIR;
}

export interface ContractConstructor {
  new (options: ContractOptions): ContractInstance;
}

export const isContractInstance = (value: unknown): value is ContractInstance =>
  typeof value === "object" &&
  value !== null &&
  "toIR" in value &&
  typeof (value as { toIR?: unknown }).toIR === "function";

export const Contract: ContractConstructor = function (
  this: unknown,
  options: ContractOptions
): ContractInstance {
  const instance = new ContractImpl(options) as ContractImpl & ContractInstance;
  Object.defineProperty(instance, "constructor", {
    value: instance.defineConstructor.bind(instance),
    configurable: true,
    writable: false
  });
  return instance;
} as unknown as ContractConstructor;
