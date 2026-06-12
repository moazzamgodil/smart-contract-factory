import { execa } from "execa";
import type { Target } from "../core/ir.js";
import { ToolchainError } from "../core/errors.js";

export interface DeployOptions {
  cwd: string;
  target: Target;
  network?: string;
  rpcUrl?: string;
}

export class DeploymentAdapter {
  async deploy(options: DeployOptions): Promise<void> {
    switch (options.target) {
      case "solidity":
        await execa("npx", ["hardhat", "run", "scripts/deploy.ts", ...(options.network ? ["--network", options.network] : [])], {
          cwd: options.cwd,
          stdio: "inherit"
        });
        return;
      case "move":
        if (options.network?.startsWith("sui")) {
          await execa("sui", ["client", "publish"], { cwd: options.cwd, stdio: "inherit" });
          return;
        }
        await execa("aptos", ["move", "publish"], { cwd: options.cwd, stdio: "inherit" });
        return;
      case "cairo":
        await execa("starkli", ["deploy"], { cwd: options.cwd, stdio: "inherit" });
        return;
      case "solana":
        await execa("anchor", ["deploy"], { cwd: options.cwd, stdio: "inherit" });
        return;
      case "ton":
        await execa("acton", ["script", "scripts/deploy.tolk", "--net", options.network ?? "testnet"], {
          cwd: options.cwd,
          stdio: "inherit"
        });
        return;
      case "tron":
        await execa("tronbox", ["migrate", "--network", options.network ?? "nile"], { cwd: options.cwd, stdio: "inherit" });
        return;
      case "venom":
        await execa("locklift", ["deploy"], { cwd: options.cwd, stdio: "inherit" });
        return;
      case "cardano":
        throw new ToolchainError("Cardano deployment depends on the off-chain transaction builder and wallet flow; generate artifacts first and deploy with Lucid/Aiken scripts");
      case "xrp":
        throw new ToolchainError("XRPL Hooks deployment requires SetHook transaction flows using xrpl.js and compiled WASM artifacts");
      case "zilliqa":
        throw new ToolchainError("Zilliqa deployment requires Scilla deployment scripts or zilliqa-js integration");
      case "vyper":
        throw new ToolchainError("Vyper deployment is chain-specific and should be handled through the EVM deployment flow");
    }
  }
}
