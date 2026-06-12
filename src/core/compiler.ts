import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { CompilationArtifact, CompilationOptions, ContractIR, Target } from "./ir.js";
import { validateIR } from "./validator.js";
import { SolidityGenerator } from "../targets/solidity/generator.js";
import { VyperGenerator } from "../targets/vyper/generator.js";
import { MoveGenerator } from "../targets/move/generator.js";
import { CairoGenerator } from "../targets/cairo/generator.js";
import { SolanaGenerator } from "../targets/solana/generator.js";
import { TonGenerator } from "../targets/ton/generator.js";
import { CardanoGenerator } from "../targets/cardano/generator.js";
import { XrpGenerator } from "../targets/xrp/generator.js";
import { ZilliqaGenerator } from "../targets/zilliqa/generator.js";
import { TargetGenerator } from "./generator.js";
import { isContractInstance, type ContractInstance } from "./contract.js";

const generators: Record<Target, TargetGenerator> = {
  solidity: new SolidityGenerator(),
  vyper: new VyperGenerator(),
  move: new MoveGenerator(),
  cairo: new CairoGenerator(),
  solana: new SolanaGenerator(),
  ton: new TonGenerator(),
  tron: new SolidityGenerator(),
  venom: new SolidityGenerator(),
  cardano: new CardanoGenerator(),
  xrp: new XrpGenerator(),
  zilliqa: new ZilliqaGenerator()
};

const normalizeContract = (input: ContractIR | ContractInstance): ContractIR =>
  isContractInstance(input) ? input.toIR() : input;

export const compileContract = (
  input: ContractIR | ContractInstance,
  options: CompilationOptions
): CompilationArtifact => {
  const contract = normalizeContract(input);
  validateIR(contract, options);
  const generator = generators[options.target];
  const code = generator.render(contract);
  const artifact: CompilationArtifact = {
    target: options.target,
    contractName: contract.name,
    extension: generator.extension,
    code
  };

  if (options.outDir) {
    mkdirSync(options.outDir, { recursive: true });
    const outputPath = join(options.outDir, `${contract.name}${generator.extension}`);
    writeFileSync(outputPath, code, "utf8");
    artifact.outputPath = outputPath;
  }

  return artifact;
};
