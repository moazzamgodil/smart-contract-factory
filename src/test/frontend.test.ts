import assert from "node:assert/strict";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { compileContract } from "../core/compiler.js";
import { loadContractFromEntry } from "../frontend/parser.js";
import { scaffoldProject } from "../frontend/scaffold.js";

const tempRoot = mkdtempSync(join(tmpdir(), "scf-frontend-"));

const dslEntry = join(tempRoot, "dsl-contract.ts");
writeFileSync(
  dslEntry,
  `import { Contract, Types } from "smart-contract-factory";
const contract = new Contract({ name: "ParsedDsl", target: "solidity" });
contract.state("owner", Types.Address, { visibility: "public" });
contract.state("count", Types.UInt256, { visibility: "public" });
contract.constructor((ctx) => {
  ctx.assign("owner", ctx.sender());
  ctx.assign("count", 0);
});
contract.function("increment", { visibility: "public", params: [{ name: "amount", type: Types.UInt256 }] }, (ctx) => {
  ctx.require(ctx.neq(ctx.sender(), "0x0"), "invalid sender");
  ctx.assign("count", ctx.add("count", "amount"));
  ctx.return("count");
});
export default contract;
`,
  "utf8"
);

const classEntry = join(tempRoot, "class-contract.ts");
writeFileSync(
  classEntry,
  `export default class ClassVault {
  static target = "ton";
  owner: address;
  total: u64 = 0;
  constructor(ctx) {
    this.owner = ctx.sender();
  }
  deposit(ctx, amount: u64): u64 {
    this.total = this.total + amount;
    return this.total;
  }
}
`,
  "utf8"
);

const dslContract = loadContractFromEntry(dslEntry);
const dslArtifact = compileContract(dslContract, { target: "solidity" });
assert.match(dslArtifact.code, /contract ParsedDsl/u);
assert.match(dslArtifact.code, /function increment/u);

const classContract = loadContractFromEntry(classEntry);
const tonArtifact = compileContract(classContract, { target: "ton" });
assert.match(tonArtifact.code, /contract ClassVault/u);
assert.match(tonArtifact.code, /fun deposit/u);

const scaffoldRoot = join(tempRoot, "scaffold-solidity");
mkdirSync(scaffoldRoot, { recursive: true });
const scaffold = scaffoldProject(dslArtifact, scaffoldRoot);
assert.ok(scaffold.files.some((file) => file.endsWith("Token.sol")) === false);
assert.ok(existsSync(join(scaffoldRoot, "contracts", "ParsedDsl.sol")));
assert.ok(existsSync(join(scaffoldRoot, "scripts", "deploy.ts")));

rmSync(tempRoot, { recursive: true, force: true });
console.log("frontend and scaffold tests passed");
