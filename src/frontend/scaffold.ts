import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { CompilationArtifact } from "../core/ir.js";

export interface ScaffoldResult {
  rootDir: string;
  files: string[];
}

const writeMany = (rootDir: string, files: Record<string, string>): string[] => {
  const written: string[] = [];
  for (const [relativePath, content] of Object.entries(files)) {
    const fullPath = join(rootDir, relativePath);
    mkdirSync(dirname(fullPath), { recursive: true });
    writeFileSync(fullPath, content, "utf8");
    written.push(fullPath);
  }
  return written;
};

const projectPackageJson = (name: string, testScript: string, deployScript = "echo \"configure deploy script\""): string =>
  JSON.stringify({
    name,
    private: true,
    scripts: {
      build: "echo \"use native toolchain build\"",
      test: testScript,
      deploy: deployScript
    }
  }, null, 2);

const capitalize = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1);

export const scaffoldProject = (artifact: CompilationArtifact, rootDir: string): ScaffoldResult => {
  const contractName = artifact.contractName;
  const lowerName = contractName.toLowerCase();
  let files: Record<string, string>;

  switch (artifact.target) {
    case "solidity":
    case "tron":
    case "venom":
      files = {
        [`contracts/${contractName}${artifact.extension}`]: artifact.code,
        "scripts/deploy.ts": `console.log("Deploy ${contractName} with your ${artifact.target} toolchain here.");\n`,
        [`test/${contractName}.spec.ts`]: `console.log("Add ${artifact.target} tests for ${contractName}.");\n`,
        "package.json": projectPackageJson(`${lowerName}-${artifact.target}-project`, `echo "run ${artifact.target} tests"`),
        "README.md": `# ${contractName} ${capitalize(artifact.target)} Project\n\nGenerated scaffold for ${artifact.target}.\n`
      };
      break;
    case "vyper":
      files = {
        [`contracts/${contractName}${artifact.extension}`]: artifact.code,
        [`tests/${contractName}_test.py`]: `print("Add Vyper tests for ${contractName}")\n`,
        "README.md": `# ${contractName} Vyper Project\n\nGenerated scaffold for Vyper.\n`
      };
      break;
    case "move":
      files = {
        [`sources/${contractName}${artifact.extension}`]: artifact.code,
        "Move.toml": `[package]\nname = "${contractName}"\nversion = "0.0.1"\n`,
        "README.md": `# ${contractName} Move Project\n\nGenerated scaffold for Aptos/Sui Move.\n`
      };
      break;
    case "cairo":
      files = {
        "src/lib.cairo": artifact.code,
        "Scarb.toml": `[package]\nname = "${lowerName}"\nversion = "0.1.0"\n`,
        [`tests/${contractName}.cairo`]: `// Add Starknet tests for ${contractName}\n`
      };
      break;
    case "solana":
      files = {
        [`programs/${lowerName}/src/lib.rs`]: artifact.code,
        "Anchor.toml": `[programs.localnet]\n${lowerName} = "11111111111111111111111111111111"\n`,
        [`tests/${contractName}.ts`]: `console.log("Add Anchor tests for ${contractName}");\n`
      };
      break;
    case "ton":
      files = {
        [`contracts/${contractName}${artifact.extension}`]: artifact.code,
        "scripts/deploy.ts": `console.log("Add TON deploy logic for ${contractName}.");\n`,
        "package.json": projectPackageJson(`${lowerName}-ton-project`, "echo \"run acton test\"", "echo \"run acton deploy\"")
      };
      break;
    case "cardano":
      files = {
        [`validators/${contractName}${artifact.extension}`]: artifact.code,
        "offchain/send.ts": `console.log("Add Lucid off-chain flow for ${contractName}.");\n`,
        "aiken.toml": `name = "${lowerName}"\nversion = "0.1.0"\n`
      };
      break;
    case "xrp":
      files = {
        [`hooks/${contractName}${artifact.extension}`]: artifact.code,
        "scripts/deploy.ts": `console.log("Compile ${contractName} to WASM and submit SetHook transaction.");\n`,
        "package.json": projectPackageJson(`${lowerName}-xrp-project`, `echo "compile hook wasm"`)
      };
      break;
    case "zilliqa":
      files = {
        [`contracts/${contractName}${artifact.extension}`]: artifact.code,
        "scripts/deploy.ts": `console.log("Deploy ${contractName} with zilliqa-js here.");\n`,
        "package.json": projectPackageJson(`${lowerName}-zilliqa-project`, `echo "run Scilla checks"`)
      };
      break;
    default:
      files = {
        [`${contractName}${artifact.extension}`]: artifact.code
      };
      break;
  }

  return {
    rootDir,
    files: writeMany(rootDir, files)
  };
};
