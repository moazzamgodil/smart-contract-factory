#!/usr/bin/env node
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { Command } from "commander";
import { Contract, type ContractInstance } from "./core/contract.js";
import { compileContract } from "./core/compiler.js";
import { loadConfig, resolveTargets } from "./core/config.js";
import { Types } from "./core/types.js";
import type { Target } from "./core/ir.js";
import { CompilerAdapter } from "./tooling/compiler-adapters.js";
import { DeploymentAdapter } from "./tooling/deployers.js";
import { loadContractFromEntry } from "./frontend/parser.js";
import { scaffoldProject } from "./frontend/scaffold.js";

const program = new Command();
const compiler = new CompilerAdapter();
const deployer = new DeploymentAdapter();

const createStarterContract = (): ContractInstance => {
  const contract = new Contract({
    name: "Counter",
    target: "solidity"
  });

  contract.state("owner", Types.Address, { immutable: true, visibility: "public" });
  contract.state("count", Types.UInt256, { visibility: "public" });

  contract.constructor((ctx: import("./core/context.js").ContractFunctionContext) => {
    ctx.assign("owner", ctx.sender());
    ctx.assign("count", 0);
  });

  contract.function("increment", { visibility: "public" }, (ctx: import("./core/context.js").ContractFunctionContext) => {
    ctx.require(ctx.neq(ctx.sender(), "0x0"), "Invalid sender");
    ctx.assign("count", ctx.add("count", 1));
  });

  return contract;
};

program
  .name("smart-contract-factory")
  .description("Chain-agnostic smart contract DSL, generators, and multi-chain tool orchestration")
  .version("0.1.0");

program
  .command("init")
  .description("Create starter config and example contract definition")
  .action(() => {
    const cwd = process.cwd();
    const configPath = resolve(cwd, "smart-contract-factory.config.json");
    const examplePath = resolve(cwd, "smart-contract.example.ts");
    const config = {
      contract: { name: "Counter" },
      targets: ["solidity", "vyper"],
      entry: "smart-contract.example.ts",
      outputDir: "generated",
      scaffoldProjects: false,
      toolchains: {}
    };
    writeFileSync(configPath, JSON.stringify(config, null, 2));
    writeFileSync(
      examplePath,
      `import { Contract, Types } from "smart-contract-factory";

const contract = new Contract({ name: "Counter", target: "solidity" });

contract.state("owner", Types.Address, { immutable: true, visibility: "public" });
contract.state("count", Types.UInt256, { visibility: "public" });

contract.constructor((ctx) => {
  ctx.assign("owner", ctx.sender());
  ctx.assign("count", 0);
});

contract.function("increment", { visibility: "public" }, (ctx) => {
  ctx.assign("count", ctx.add("count", 1));
});

export default contract;
`,
      "utf8"
    );
    process.stdout.write(`Created ${configPath} and ${examplePath}\n`);
  });

program
  .command("build")
  .description("Generate target source code into the configured output directory")
  .option("-t, --target <target>", "Target chain or all")
  .option("-e, --entry <entry>", "Contract entry file")
  .option("--project", "Generate per-chain runnable project scaffolds")
  .action((options: { target?: Target | "all"; entry?: string; project?: boolean }) => {
    const cwd = process.cwd();
    const config = loadConfig(cwd);
    const targets = resolveTargets(options.target, config.targets);
    const entryPath = resolve(cwd, options.entry ?? config.entry);
    const contract = loadContractFromEntry(entryPath);
    const outDir = resolve(cwd, config.outputDir);
    mkdirSync(outDir, { recursive: true });
    for (const target of targets) {
      if (options.project ?? config.scaffoldProjects) {
        const artifact = compileContract(contract, { target });
        const projectRoot = resolve(outDir, `${target}-project`);
        const scaffold = scaffoldProject(artifact, projectRoot);
        process.stdout.write(`Generated scaffold in ${scaffold.rootDir}\n`);
      } else {
        const targetDir = resolve(outDir, target);
        mkdirSync(targetDir, { recursive: true });
        const artifact = compileContract(contract, { target, outDir: targetDir });
        process.stdout.write(`Generated ${artifact.outputPath}\n`);
      }
    }
  });

program
  .command("compile")
  .description("Run the native toolchain for the selected target")
  .option("-t, --target <target>", "Target chain", "solidity")
  .action(async (options: { target: Target }) => {
    await compiler.compile({ cwd: process.cwd(), target: options.target });
  });

program
  .command("test")
  .description("Run the native test toolchain for the selected target")
  .option("-t, --target <target>", "Target chain", "solidity")
  .action(async (options: { target: Target }) => {
    await compiler.test({ cwd: process.cwd(), target: options.target });
  });

program
  .command("deploy")
  .description("Deploy generated contracts using target-specific tooling")
  .option("-t, --target <target>", "Target chain", "solidity")
  .option("-n, --network <network>", "Network name")
  .option("--rpc-url <rpcUrl>", "RPC URL")
  .action(async (options: { target: Target; network?: string; rpcUrl?: string }) => {
    await deployer.deploy({
      cwd: process.cwd(),
      target: options.target,
      ...(options.network ? { network: options.network } : {}),
      ...(options.rpcUrl ? { rpcUrl: options.rpcUrl } : {})
    });
  });

program
  .command("verify")
  .description("Run target-specific verification tooling")
  .option("-t, --target <target>", "Target chain", "solidity")
  .action(async (options: { target: Target }) => {
    await compiler.verify({ cwd: process.cwd(), target: options.target });
  });

await program.parseAsync(process.argv);
