import { execa } from "execa";
import type { Target } from "../core/ir.js";
import { ToolchainError } from "../core/errors.js";

export interface ToolchainCommand {
  command: string;
  args: string[];
}

export interface CompileCommandOptions {
  cwd: string;
  target: Target;
  projectDir?: string;
}

const compileCommands: Record<Target, ToolchainCommand[]> = {
  solidity: [
    { command: "npx", args: ["hardhat", "compile"] },
    { command: "forge", args: ["build"] },
    { command: "solc", args: ["--bin"] }
  ],
  vyper: [
    { command: "vyper", args: [] }
  ],
  move: [
    { command: "aptos", args: ["move", "compile"] },
    { command: "sui", args: ["move", "build"] }
  ],
  cairo: [
    { command: "scarb", args: ["build"] },
    { command: "snforge", args: ["test"] }
  ],
  solana: [
    { command: "anchor", args: ["build"] },
    { command: "cargo", args: ["build-bpf"] }
  ],
  ton: [
    { command: "acton", args: ["build"] }
  ],
  tron: [
    { command: "npx", args: ["hardhat", "compile"] },
    { command: "tronbox", args: ["compile"] }
  ],
  venom: [
    { command: "locklift", args: ["build"] },
    { command: "everdev", args: ["sol", "compile"] }
  ],
  cardano: [
    { command: "aiken", args: ["build"] }
  ],
  xrp: [
    { command: "wasmcc", args: [] }
  ],
  zilliqa: [
    { command: "scilla-checker", args: [] }
  ]
};

const testCommands: Record<Target, ToolchainCommand[]> = {
  solidity: [
    { command: "npx", args: ["hardhat", "test"] },
    { command: "forge", args: ["test"] }
  ],
  vyper: [
    { command: "pytest", args: [] }
  ],
  move: [
    { command: "aptos", args: ["move", "test"] },
    { command: "sui", args: ["move", "test"] }
  ],
  cairo: [
    { command: "snforge", args: ["test"] }
  ],
  solana: [
    { command: "anchor", args: ["test"] }
  ],
  ton: [
    { command: "acton", args: ["test"] }
  ],
  tron: [
    { command: "tronbox", args: ["test"] },
    { command: "npx", args: ["hardhat", "test"] }
  ],
  venom: [
    { command: "locklift", args: ["test"] },
    { command: "everdev", args: ["contract", "run-local"] }
  ],
  cardano: [
    { command: "aiken", args: ["check"] }
  ],
  xrp: [],
  zilliqa: []
};

const verifyCommands: Record<Target, ToolchainCommand[]> = {
  solidity: [
    { command: "npx", args: ["hardhat", "verify"] },
    { command: "forge", args: ["verify-contract"] }
  ],
  vyper: [],
  move: [],
  cairo: [],
  solana: [],
  ton: [],
  tron: [],
  venom: [],
  cardano: [],
  xrp: [],
  zilliqa: []
};

const runFirstAvailable = async (commands: ToolchainCommand[], cwd: string): Promise<void> => {
  let lastError: unknown;
  for (const candidate of commands) {
    try {
      await execa(candidate.command, candidate.args, { cwd, stdio: "inherit" });
      return;
    } catch (error) {
      lastError = error;
    }
  }
  throw new ToolchainError(`Unable to execute toolchain command. Last error: ${String(lastError)}`);
};

export class CompilerAdapter {
  async compile(options: CompileCommandOptions): Promise<void> {
    await runFirstAvailable(compileCommands[options.target], options.projectDir ?? options.cwd);
  }

  async test(options: CompileCommandOptions): Promise<void> {
    await runFirstAvailable(testCommands[options.target], options.projectDir ?? options.cwd);
  }

  async verify(options: CompileCommandOptions): Promise<void> {
    const commands = verifyCommands[options.target];
    if (commands.length === 0) {
      throw new ToolchainError(`No verification command configured for target ${options.target}`);
    }
    await runFirstAvailable(commands, options.projectDir ?? options.cwd);
  }
}
