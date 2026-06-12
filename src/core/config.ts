import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import YAML from "yaml";
import { z } from "zod";
import type { Target } from "./ir.js";

export const configSchema = z.object({
  contract: z.object({
    name: z.string().min(1)
  }),
  targets: z.array(z.enum(["solidity", "vyper", "move", "cairo", "solana", "ton", "tron", "venom", "cardano", "xrp", "zilliqa"])).default(["solidity"]),
  entry: z.string().default("smart-contract.example.ts"),
  outputDir: z.string().default("generated"),
  scaffoldProjects: z.boolean().default(false),
  toolchains: z.record(z.string(), z.object({
    command: z.string().optional(),
    args: z.array(z.string()).optional()
  })).default({}),
  deployment: z.object({
    network: z.string().optional(),
    rpcUrl: z.string().optional()
  }).optional()
});

export type SmartContractFactoryConfig = z.infer<typeof configSchema>;

export const defaultConfig: SmartContractFactoryConfig = {
  contract: {
    name: "MyContract"
  },
  targets: ["solidity"],
  entry: "smart-contract.example.ts",
  outputDir: "generated",
  scaffoldProjects: false,
  toolchains: {}
};

export const loadConfig = (cwd: string): SmartContractFactoryConfig => {
  const jsonPath = resolve(cwd, "smart-contract-factory.config.json");
  const yamlPath = resolve(cwd, "smart-contract-factory.config.yml");
  const ymlPath = resolve(cwd, "smart-contract-factory.config.yaml");

  if (existsSync(jsonPath)) {
    return configSchema.parse(JSON.parse(readFileSync(jsonPath, "utf8")));
  }

  if (existsSync(yamlPath)) {
    return configSchema.parse(YAML.parse(readFileSync(yamlPath, "utf8")));
  }

  if (existsSync(ymlPath)) {
    return configSchema.parse(YAML.parse(readFileSync(ymlPath, "utf8")));
  }

  return defaultConfig;
};

export const resolveTargets = (value: Target | "all" | undefined, fallback: Target[]): Target[] => {
  if (value === "all") {
    return ["solidity", "vyper", "move", "cairo", "solana", "ton", "tron", "venom", "cardano", "xrp", "zilliqa"];
  }
  if (value) {
    return [value];
  }
  return fallback;
};
