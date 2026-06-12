import assert from "node:assert/strict";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Contract } from "../core/contract.js";
import { compileContract } from "../core/compiler.js";
import { loadConfig } from "../core/config.js";
import { UnsupportedFeatureError } from "../core/errors.js";
import { Types } from "../core/types.js";
import { WalletConnector } from "../tooling/wallet.js";

type TestCase = {
  name: string;
  run: () => Promise<void> | void;
};

const tests: TestCase[] = [];
const testOutputRoot = join(process.cwd(), "test-output");

const test = (name: string, run: () => Promise<void> | void): void => {
  tests.push({ name, run });
};

const resetDir = (path: string): string => {
  mkdirSync(path, { recursive: true });
  return path;
};

const createEvmContract = (): InstanceType<typeof Contract> => {
  const contract = new Contract({ name: "Token", target: "solidity" });
  contract.state("owner", Types.Address, { immutable: true, visibility: "public" });
  contract.state("count", Types.UInt256, { visibility: "public" });
  contract.event("Transferred", [
    { name: "from", type: Types.Address },
    { name: "to", type: Types.Address },
    { name: "amount", type: Types.UInt256 }
  ]);
  contract.constructor((ctx) => {
    ctx.assign("owner", ctx.sender());
    ctx.assign("count", 0);
  });
  contract.function(
    "increment",
    {
      visibility: "public",
      params: [{ name: "amount", type: Types.UInt256 }],
      returns: [{ name: "newCount", type: Types.UInt256 }]
    },
    (ctx) => {
      ctx.require(ctx.neq(ctx.sender(), "0x0"), "Invalid sender");
      ctx.assign("count", ctx.add("count", "amount"));
      ctx.emit("Transferred", {
        from: ctx.sender(),
        to: "owner",
        amount: "amount"
      });
      ctx.return("count");
    }
  );
  return contract;
};

const createMoveContract = (): InstanceType<typeof Contract> => {
  const contract = new Contract({ name: "Vault", target: "move" });
  contract.state("owner", Types.Address);
  contract.state("total", Types.UInt64);
  contract.constructor((ctx) => {
    ctx.assign("owner", ctx.sender());
    ctx.assign("total", 0);
  });
  contract.function(
    "deposit",
    {
      visibility: "public",
      params: [{ name: "amount", type: Types.UInt64 }]
    },
    (ctx) => {
      ctx.assert(ctx.gt("amount", 0), "Amount must be positive");
      ctx.assign("total", ctx.add("total", "amount"));
    }
  );
  return contract;
};

const createCairoContract = (): InstanceType<typeof Contract> => {
  const contract = new Contract({ name: "Ledger", target: "cairo" });
  contract.state("owner", Types.Address);
  contract.state("balances", Types.Mapping(Types.Address, Types.UInt256));
  contract.event("BalanceUpdated", [
    { name: "account", type: Types.Address },
    { name: "amount", type: Types.UInt256 }
  ]);
  contract.constructor((ctx) => {
    ctx.assign("owner", ctx.sender());
  });
  contract.function(
    "credit",
    {
      visibility: "public",
      params: [
        { name: "account", type: Types.Address },
        { name: "amount", type: Types.UInt256 }
      ]
    },
    (ctx) => {
      ctx.assign("balances[account]", ctx.add("balances[account]", "amount"));
      ctx.emit("BalanceUpdated", { account: "account", amount: "amount" });
    }
  );
  return contract;
};

const createSolanaContract = (): InstanceType<typeof Contract> => {
  const contract = new Contract({ name: "Treasury", target: "solana" });
  contract.state("owner", Types.Address);
  contract.state("total", Types.UInt64);
  contract.constructor((ctx) => {
    ctx.assign("owner", ctx.sender());
    ctx.assign("total", 0);
  });
  contract.function(
    "deposit",
    {
      visibility: "public",
      params: [{ name: "amount", type: Types.UInt64 }]
    },
    (ctx) => {
      ctx.require(ctx.gt("amount", 0), "Amount must be positive");
      ctx.assign("total", ctx.add("total", "amount"));
    }
  );
  return contract;
};

const createTonContract = (): InstanceType<typeof Contract> => {
  const contract = new Contract({ name: "JettonLike", target: "ton" });
  contract.state("owner", Types.Address);
  contract.state("supply", Types.UInt256);
  contract.event("Minted", [
    { name: "to", type: Types.Address },
    { name: "amount", type: Types.UInt256 }
  ]);
  contract.constructor((ctx) => {
    ctx.assign("owner", ctx.sender());
    ctx.assign("supply", 0);
  });
  contract.function("mint", { visibility: "public", params: [{ name: "amount", type: Types.UInt256 }] }, (ctx) => {
    ctx.assign("supply", ctx.add("supply", "amount"));
    ctx.emit("Minted", { to: ctx.sender(), amount: "amount" });
  });
  return contract;
};

const createCardanoContract = (): InstanceType<typeof Contract> => {
  const contract = new Contract({ name: "GiftCard", target: "cardano" });
  contract.state("owner", Types.Address);
  contract.function("spend", { visibility: "public", params: [{ name: "amount", type: Types.UInt64 }] }, (ctx) => {
    ctx.assert(ctx.gt("amount", 0), "amount must be positive");
    ctx.return(1);
  });
  return contract;
};

const createZilliqaContract = (): InstanceType<typeof Contract> => {
  const contract = new Contract({ name: "ZilVault", target: "zilliqa" });
  contract.state("owner", Types.Address);
  contract.state("balance", Types.UInt128);
  contract.function("Deposit", { visibility: "public", params: [{ name: "amount", type: Types.UInt128 }] }, () => {});
  return contract;
};

const createXrpContract = (): InstanceType<typeof Contract> => {
  const contract = new Contract({ name: "PaymentGuard", target: "xrp" });
  contract.function("hook", { visibility: "public" }, () => {});
  return contract;
};

test("generates Solidity source and file output", () => {
  const contract = createEvmContract();
  const outDir = resetDir(join(testOutputRoot, "solidity"));
  const artifact = compileContract(contract, { target: "solidity", outDir });
  assert.equal(artifact.extension, ".sol");
  assert.ok(artifact.outputPath);
  assert.ok(existsSync(artifact.outputPath));
  assert.match(artifact.code, /pragma solidity \^0\.8\.24;/u);
  assert.match(artifact.code, /contract Token/u);
  assert.match(artifact.code, /event Transferred/u);
});

test("generates Vyper source and file output", () => {
  const contract = createEvmContract();
  const outDir = resetDir(join(testOutputRoot, "vyper"));
  const artifact = compileContract(contract, { target: "vyper", outDir });
  assert.equal(artifact.extension, ".vy");
  assert.ok(artifact.outputPath);
  assert.ok(existsSync(artifact.outputPath));
  assert.match(artifact.code, /event Transferred/u);
  assert.match(artifact.code, /def increment/u);
});

test("generates Move source and file output", () => {
  const contract = createMoveContract();
  const outDir = resetDir(join(testOutputRoot, "move"));
  const artifact = compileContract(contract, { target: "move", outDir });
  assert.equal(artifact.extension, ".move");
  assert.ok(artifact.outputPath);
  assert.ok(existsSync(artifact.outputPath));
  assert.match(artifact.code, /module smart_contract_factory::vault/u);
  assert.match(artifact.code, /public fun deposit/u);
});

test("generates Cairo source and file output", () => {
  const contract = createCairoContract();
  const outDir = resetDir(join(testOutputRoot, "cairo"));
  const artifact = compileContract(contract, { target: "cairo", outDir });
  assert.equal(artifact.extension, ".cairo");
  assert.ok(artifact.outputPath);
  assert.ok(existsSync(artifact.outputPath));
  assert.match(artifact.code, /#\[starknet::contract\]/u);
  assert.match(artifact.code, /fn credit/u);
});

test("generates Solana Rust source and file output", () => {
  const contract = createSolanaContract();
  const outDir = resetDir(join(testOutputRoot, "solana"));
  const artifact = compileContract(contract, { target: "solana", outDir });
  assert.equal(artifact.extension, ".rs");
  assert.ok(artifact.outputPath);
  assert.ok(existsSync(artifact.outputPath));
  assert.match(artifact.code, /use anchor_lang::prelude::\*/u);
  assert.match(artifact.code, /pub fn deposit/u);
});

test("generates TON Tolk source and file output", () => {
  const contract = createTonContract();
  const outDir = resetDir(join(testOutputRoot, "ton"));
  const artifact = compileContract(contract, { target: "ton", outDir });
  assert.equal(artifact.extension, ".tolk");
  assert.ok(artifact.outputPath);
  assert.ok(existsSync(artifact.outputPath));
  assert.match(artifact.code, /contract JettonLike/u);
  assert.match(artifact.code, /fun mint/u);
});

test("generates TRON Solidity source and file output", () => {
  const contract = createEvmContract();
  const outDir = resetDir(join(testOutputRoot, "tron"));
  const artifact = compileContract(contract, { target: "tron", outDir });
  assert.equal(artifact.extension, ".sol");
  assert.ok(artifact.outputPath);
  assert.ok(existsSync(artifact.outputPath));
  assert.match(artifact.code, /contract Token/u);
});

test("generates Venom Solidity source and file output", () => {
  const contract = createEvmContract();
  const outDir = resetDir(join(testOutputRoot, "venom"));
  const artifact = compileContract(contract, { target: "venom", outDir });
  assert.equal(artifact.extension, ".sol");
  assert.ok(artifact.outputPath);
  assert.ok(existsSync(artifact.outputPath));
  assert.match(artifact.code, /contract Token/u);
});

test("generates Cardano Aiken source and file output", () => {
  const contract = createCardanoContract();
  const outDir = resetDir(join(testOutputRoot, "cardano"));
  const artifact = compileContract(contract, { target: "cardano", outDir });
  assert.equal(artifact.extension, ".ak");
  assert.ok(artifact.outputPath);
  assert.ok(existsSync(artifact.outputPath));
  assert.match(artifact.code, /validator spend/u);
});

test("generates XRPL Hooks C source and file output", () => {
  const contract = createXrpContract();
  const outDir = resetDir(join(testOutputRoot, "xrp"));
  const artifact = compileContract(contract, { target: "xrp", outDir });
  assert.equal(artifact.extension, ".c");
  assert.ok(artifact.outputPath);
  assert.ok(existsSync(artifact.outputPath));
  assert.match(artifact.code, /int64_t hook/u);
});

test("generates Zilliqa Scilla source and file output", () => {
  const contract = createZilliqaContract();
  const outDir = resetDir(join(testOutputRoot, "zilliqa"));
  const artifact = compileContract(contract, { target: "zilliqa", outDir });
  assert.equal(artifact.extension, ".scilla");
  assert.ok(artifact.outputPath);
  assert.ok(existsSync(artifact.outputPath));
  assert.match(artifact.code, /contract ZilVault/u);
  assert.match(artifact.code, /transition Deposit/u);
});

test("rejects unsupported mapping for Move", () => {
  const contract = new Contract({ name: "BadMove", target: "move" });
  contract.state("balances", Types.Mapping(Types.Address, Types.UInt256));
  assert.throws(
    () => compileContract(contract, { target: "move" }),
    (error: unknown) => error instanceof UnsupportedFeatureError && /mapping types/u.test(error.message)
  );
});

test("rejects unsupported mapping for Solana", () => {
  const contract = new Contract({ name: "BadSolana", target: "solana" });
  contract.state("balances", Types.Mapping(Types.Address, Types.UInt256));
  assert.throws(
    () => compileContract(contract, { target: "solana" }),
    (error: unknown) => error instanceof UnsupportedFeatureError && /mapping types/u.test(error.message)
  );
});

test("loads JSON config", () => {
  const dir = mkdtempSync(join(tmpdir(), "scf-config-json-"));
  writeFileSync(
    join(dir, "smart-contract-factory.config.json"),
    JSON.stringify({
      contract: { name: "JsonContract" },
      targets: ["solidity", "cairo"],
      outputDir: "artifacts",
      toolchains: {}
    }),
    "utf8"
  );
  const config = loadConfig(dir);
  assert.equal(config.contract.name, "JsonContract");
  assert.deepEqual(config.targets, ["solidity", "cairo"]);
  rmSync(dir, { recursive: true, force: true });
});

test("loads YAML config", () => {
  const dir = mkdtempSync(join(tmpdir(), "scf-config-yaml-"));
  writeFileSync(
    join(dir, "smart-contract-factory.config.yml"),
    [
      "contract:",
      "  name: YamlContract",
      "targets:",
      "  - move",
      "  - solana",
      "outputDir: generated",
      "toolchains: {}"
    ].join("\n"),
    "utf8"
  );
  const config = loadConfig(dir);
  assert.equal(config.contract.name, "YamlContract");
  assert.deepEqual(config.targets, ["move", "solana"]);
  rmSync(dir, { recursive: true, force: true });
});

test("wallet connector reports missing optional dependency cleanly", async () => {
  const connector = new WalletConnector();
  await assert.rejects(
    () => connector.connect("evm", { rpcUrl: "http://127.0.0.1:8545" }),
    /Missing optional dependency ethers/u
  );
});

test("builds generated files for all targets into a unified directory structure", () => {
  const root = resetDir(join(testOutputRoot, "all-targets"));
  const outputs = {
    solidity: createEvmContract(),
    vyper: createEvmContract(),
    move: createMoveContract(),
    cairo: createCairoContract(),
    solana: createSolanaContract(),
    ton: createTonContract(),
    tron: createEvmContract(),
    venom: createEvmContract(),
    cardano: createCardanoContract(),
    xrp: createXrpContract(),
    zilliqa: createZilliqaContract()
  } as const;

  const expectedFiles = [
    ["solidity", "Token.sol"],
    ["vyper", "Token.vy"],
    ["move", "Vault.move"],
    ["cairo", "Ledger.cairo"],
    ["solana", "Treasury.rs"],
    ["ton", "JettonLike.tolk"],
    ["tron", "Token.sol"],
    ["venom", "Token.sol"],
    ["cardano", "GiftCard.ak"],
    ["xrp", "PaymentGuard.c"],
    ["zilliqa", "ZilVault.scilla"]
  ] as const;

  for (const [target, contract] of Object.entries(outputs) as Array<[keyof typeof outputs, InstanceType<typeof Contract>]>) {
    const dir = join(root, target);
    mkdirSync(dir, { recursive: true });
    compileContract(contract, { target, outDir: dir });
  }

  for (const [target, file] of expectedFiles) {
    assert.ok(existsSync(join(root, target, file)));
  }
});

const run = async (): Promise<void> => {
  let passed = 0;
  for (const currentTest of tests) {
    try {
      await currentTest.run();
      passed += 1;
      console.log(`PASS ${currentTest.name}`);
    } catch (error) {
      console.error(`FAIL ${currentTest.name}`);
      throw error;
    }
  }
  console.log(`All tests passed (${passed}/${tests.length})`);
};

await run();
