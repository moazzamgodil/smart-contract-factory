# SmartContractFactory

`smart-contract-factory` is a TypeScript SDK and CLI for writing smart contract logic once in a chain-agnostic DSL and generating source code for multiple blockchain ecosystems.

It is designed for developers who want:

- one TypeScript API for contract definitions
- generated target-language contract files
- compile, test, deploy, and verify command orchestration
- wallet and network connector helpers
- a clear path to support many chains without rewriting business logic per chain

## What it does

- Lets you define contracts with a TypeScript DSL
- Can infer contracts from constrained JS/TS entry files
- Converts that DSL into a chain-agnostic intermediate representation
- Validates whether a target blockchain supports the features you used
- Generates target source files
- Can generate per-chain runnable project scaffolds
- Runs native ecosystem toolchains instead of reimplementing compilers

## What it does not do

- It does not support completely unrestricted arbitrary JavaScript and TypeScript program analysis; it supports constrained contract-oriented entry styles
- It does not replace native blockchain compilers
- It does not guarantee that every feature maps perfectly to every target
- It does not make every chain equally battle-tested yet

Use it as:

`TypeScript DSL -> IR -> target code -> native toolchain`

## Supported blockchains

### EVM-compatible

- Ethereum
- Base
- Arbitrum
- Optimism
- Polygon
- BNB Chain
- Avalanche C-Chain
- other EVM-compatible chains

Targets:

- `solidity`
- `vyper`

### Move-based

- Aptos
- Sui

Target:

- `move`

### Starknet

Target:

- `cairo`

### Solana

Target:

- `solana`

### TON

Target:

- `ton`

Generated language:

- Tolk

### TRON

Target:

- `tron`

Generated language:

- Solidity-style EVM contract source

### Venom

Target:

- `venom`

Generated language:

- TVM-oriented Solidity-style contract source

### Cardano

Target:

- `cardano`

Generated language:

- Aiken

### XRP Ledger

Target:

- `xrp`

Generated output:

- XRPL Hooks C skeleton

### Zilliqa

Target:

- `zilliqa`

Generated language:

- Scilla

## Support status

This is the practical status of the package today.

| Target | Main chains | Codegen | Compile command wrapper | Test command wrapper | Deploy wrapper |
|---|---|---:|---:|---:|---:|
| `solidity` | EVM chains | Yes | Yes | Yes | Yes |
| `vyper` | EVM chains | Yes | Yes | Yes | Partial |
| `move` | Aptos, Sui | Yes | Yes | Yes | Yes |
| `cairo` | Starknet | Yes | Yes | Yes | Yes |
| `solana` | Solana | Yes | Yes | Yes | Yes |
| `ton` | TON | Yes | Yes | Yes | Yes |
| `tron` | TRON | Yes | Yes | Yes | Yes |
| `venom` | Venom | Yes | Yes | Yes | Yes |
| `cardano` | Cardano | Yes | Yes | Yes | Manual deploy flow |
| `xrp` | XRP Ledger | Skeleton | Partial | No | Manual deploy flow |
| `zilliqa` | Zilliqa | Yes | Partial | No | Manual deploy flow |

## Installation

### Package install

```bash
npm install smart-contract-factory
```

### Runtime requirements

- Node.js `20+`
- TypeScript if you are using the SDK in source form

### Optional peer dependencies

Install only what you need for your target chains.

#### EVM

```bash
npm install ethers viem
```

#### Solana

```bash
npm install @solana/web3.js @coral-xyz/anchor
```

#### Aptos

```bash
npm install @aptos-labs/ts-sdk
```

#### Sui

```bash
npm install @mysten/sui
```

#### Starknet

```bash
npm install starknet
```

#### TON

```bash
npm install @ton/ton
```

#### TRON

```bash
npm install tronweb
```

#### Venom

```bash
npm install @eversdk/core @eversdk/lib-node
```

#### Cardano

```bash
npm install @evolution-sdk/lucid
```

#### XRP Ledger

```bash
npm install xrpl
```

#### Zilliqa

```bash
npm install @zilliqa-js/zilliqa
```

## External toolchains

This package should be used through `smart-contract-factory` commands first.

Native toolchains are backend dependencies used by the package. They must be installed so the package commands can work, but they are not the primary interface you should document for users.

Recommended mental model:

- `smart-contract-factory build` - generate source files or project scaffolds
- `smart-contract-factory compile` - run native compilation through SmartContractFactory
- `smart-contract-factory test` - run native tests through SmartContractFactory
- `smart-contract-factory deploy` - run native deployment flows through SmartContractFactory
- `smart-contract-factory verify` - run native verification through SmartContractFactory where supported

The tools below are setup requirements only.

### EVM

- `hardhat` and/or `foundry`
- `solc` if you want direct compiler usage

### Move

- `aptos` CLI
- `sui` CLI

### Starknet

- `scarb`
- `snforge`
- `starkli` for deployment flows

### Solana

- `anchor`
- Rust / Solana toolchain as required by Anchor

### TON

- `acton`

### TRON

- `tronbox` or your preferred TRON Solidity workflow

### Venom

- `locklift`
- `everdev`

### Cardano

- `aiken`
- optional provider stack for off-chain transaction handling

### XRP Ledger

- a Hooks compilation flow such as `wasmcc`

### Zilliqa

- Scilla toolchain

## Quick start

### 1. Initialize a project

```bash
smart-contract-factory init
```

This creates:

- `smart-contract-factory.config.json`
- `smart-contract.example.ts`

### 2. Build generated target files

```bash
smart-contract-factory build --target solidity
```

You can also build other targets:

```bash
smart-contract-factory build --target ton
smart-contract-factory build --target move
smart-contract-factory build --target cardano
smart-contract-factory build --target xrp
smart-contract-factory build --target zilliqa
smart-contract-factory build --target all
smart-contract-factory build --entry ./token.contract.ts --target solidity
smart-contract-factory build --entry ./token.contract.ts --target all --project
```

### 3. Compile through SmartContractFactory

```bash
smart-contract-factory compile --target solidity
```

### 4. Test through SmartContractFactory

```bash
smart-contract-factory test --target solidity
```

### 5. Deploy through SmartContractFactory

```bash
smart-contract-factory deploy --target solidity --network sepolia
```

## Generated output locations

### Normal build output

The CLI writes generated files to:

```text
generated/<target>/
```

Examples:

- `generated/solidity/Counter.sol`
- `generated/vyper/Counter.vy`
- `generated/move/Counter.move`
- `generated/cairo/Counter.cairo`
- `generated/solana/Counter.rs`
- `generated/ton/Counter.tolk`
- `generated/tron/Counter.sol`
- `generated/venom/Counter.sol`
- `generated/cardano/Counter.ak`
- `generated/xrp/Counter.c`
- `generated/zilliqa/Counter.scilla`

### Test output

Package tests also generate persistent artifacts in:

```text
test-output/
```

Examples:

- `test-output/solidity/Token.sol`
- `test-output/vyper/Token.vy`
- `test-output/move/Vault.move`
- `test-output/cairo/Ledger.cairo`
- `test-output/solana/Treasury.rs`
- `test-output/ton/JettonLike.tolk`
- `test-output/tron/Token.sol`
- `test-output/venom/Token.sol`
- `test-output/cardano/GiftCard.ak`
- `test-output/xrp/PaymentGuard.c`
- `test-output/zilliqa/ZilVault.scilla`

## Configuration

Create one of:

- `smart-contract-factory.config.json`
- `smart-contract-factory.config.yml`
- `smart-contract-factory.config.yaml`

### Example JSON config

```json
{
  "contract": {
    "name": "MyContract"
  },
  "targets": ["solidity", "ton", "cardano"],
  "outputDir": "generated",
  "toolchains": {},
  "deployment": {
    "network": "sepolia",
    "rpcUrl": "https://..."
  }
}
```

### Config fields

- `contract.name` - default contract name
- `targets` - default target list
- `entry` - contract entry file used by `build`
- `outputDir` - where generated files go
- `scaffoldProjects` - when true, `build` creates per-chain project scaffolds instead of source-only output
- `toolchains` - custom toolchain settings container
- `deployment.network` - optional deploy network
- `deployment.rpcUrl` - optional RPC endpoint

## TypeScript SDK usage

### Basic example

```ts
import { Contract, Types, compileContract } from "smart-contract-factory";

const contract = new Contract({
  name: "Token",
  target: "solidity"
});

contract.state("owner", Types.Address, { immutable: true, visibility: "public" });
contract.state("balance", Types.Mapping(Types.Address, Types.UInt256));

contract.constructor((ctx) => {
  ctx.assign("owner", ctx.sender());
});

contract.function(
  "transfer",
  {
    visibility: "public",
    params: [
      { name: "to", type: Types.Address },
      { name: "amount", type: Types.UInt256 }
    ]
  },
  (ctx) => {
    ctx.require(ctx.sender().neq("0x0"), "Invalid sender");
    ctx.assign("balance[msg.sender]", ctx.sub("balance[msg.sender]", "amount"));
    ctx.assign("balance[to]", ctx.add("balance[to]", "amount"));
  }
);

const artifact = compileContract(contract, {
  target: "solidity",
  outDir: "./generated/solidity"
});

console.log(artifact.outputPath);
```

## How to choose what to use

Developers usually need to answer three questions:

### 1. How are you defining the contract?

Use one of these:

- `new Contract(...)` if you want the explicit SmartContractFactory DSL
- a constrained class-based entry file if you want a more natural JS/TS authoring style

Use the DSL when:

- you want the clearest supported path
- you want explicit control over contract structure
- you want fewer parser assumptions

Use class-based entry files when:

- you want a more familiar class syntax
- you are willing to stay inside the constrained supported subset

### 2. What are you trying to do?

- define storage -> use `contract.state(...)`
- define constructor logic -> use `contract.constructor(...)`
- define callable behavior -> use `contract.function(...)`
- define emitted events -> use `contract.event(...)`
- define reusable restrictions -> use `contract.modifier(...)`
- define shared API contracts -> use `contract.interface(...)`
- define inheritance relationships -> use `contract.inherit(...)`
- generate target code -> use `compileContract(...)`
- connect to a chain SDK -> use `WalletConnector`

### 3. What level are you working at?

- contract-definition level -> use `Contract`, `Types`, and `ctx`
- compilation level -> use `compileContract(...)`
- project-generation level -> use CLI `build` with `--project`
- runtime integration level -> use `WalletConnector`

## Per-target examples

These examples show the recommended `target` value and the expected generated output file type.

### Solidity / EVM

```ts
import { Contract, Types, compileContract } from "smart-contract-factory";

const contract = new Contract({ name: "Counter", target: "solidity" });
contract.state("count", Types.UInt256, { visibility: "public" });

contract.function("increment", { visibility: "public" }, (ctx) => {
  ctx.assign("count", ctx.add("count", 1));
});

compileContract(contract, {
  target: "solidity",
  outDir: "./generated/solidity"
});
```

Expected output:

- `generated/solidity/Counter.sol`

### Vyper / EVM

```ts
import { Contract, Types, compileContract } from "smart-contract-factory";

const contract = new Contract({ name: "Vault", target: "vyper" });
contract.state("owner", Types.Address);

contract.function("set_owner", {
  visibility: "public",
  params: [{ name: "nextOwner", type: Types.Address }]
}, (ctx) => {
  ctx.assign("owner", "nextOwner");
});

compileContract(contract, {
  target: "vyper",
  outDir: "./generated/vyper"
});
```

Expected output:

- `generated/vyper/Vault.vy`

### Move / Aptos or Sui

```ts
import { Contract, Types, compileContract } from "smart-contract-factory";

const contract = new Contract({ name: "Vault", target: "move" });
contract.state("owner", Types.Address);
contract.state("total", Types.UInt64);

contract.function("deposit", {
  visibility: "public",
  params: [{ name: "amount", type: Types.UInt64 }]
}, (ctx) => {
  ctx.assert(ctx.gt("amount", 0), "amount must be positive");
  ctx.assign("total", ctx.add("total", "amount"));
});

compileContract(contract, {
  target: "move",
  outDir: "./generated/move"
});
```

Expected output:

- `generated/move/Vault.move`

### Cairo / Starknet

```ts
import { Contract, Types, compileContract } from "smart-contract-factory";

const contract = new Contract({ name: "Ledger", target: "cairo" });
contract.state("owner", Types.Address);
contract.state("balances", Types.Mapping(Types.Address, Types.UInt256));

contract.function("credit", {
  visibility: "public",
  params: [
    { name: "account", type: Types.Address },
    { name: "amount", type: Types.UInt256 }
  ]
}, (ctx) => {
  ctx.assign("balances[account]", ctx.add("balances[account]", "amount"));
});

compileContract(contract, {
  target: "cairo",
  outDir: "./generated/cairo"
});
```

Expected output:

- `generated/cairo/Ledger.cairo`

### Solana / Anchor-style Rust

```ts
import { Contract, Types, compileContract } from "smart-contract-factory";

const contract = new Contract({ name: "Treasury", target: "solana" });
contract.state("owner", Types.Address);
contract.state("total", Types.UInt64);

contract.function("deposit", {
  visibility: "public",
  params: [{ name: "amount", type: Types.UInt64 }]
}, (ctx) => {
  ctx.require(ctx.gt("amount", 0), "amount must be positive");
  ctx.assign("total", ctx.add("total", "amount"));
});

compileContract(contract, {
  target: "solana",
  outDir: "./generated/solana"
});
```

Expected output:

- `generated/solana/Treasury.rs`

### TON / Tolk

```ts
import { Contract, Types, compileContract } from "smart-contract-factory";

const contract = new Contract({ name: "JettonLike", target: "ton" });
contract.state("owner", Types.Address);
contract.state("supply", Types.UInt256);

contract.function("mint", {
  visibility: "public",
  params: [{ name: "amount", type: Types.UInt256 }]
}, (ctx) => {
  ctx.assign("supply", ctx.add("supply", "amount"));
});

compileContract(contract, {
  target: "ton",
  outDir: "./generated/ton"
});
```

Expected output:

- `generated/ton/JettonLike.tolk`

### TRON

```ts
import { Contract, Types, compileContract } from "smart-contract-factory";

const contract = new Contract({ name: "Token", target: "tron" });
contract.state("owner", Types.Address, { visibility: "public" });
contract.state("count", Types.UInt256, { visibility: "public" });

compileContract(contract, {
  target: "tron",
  outDir: "./generated/tron"
});
```

Expected output:

- `generated/tron/Token.sol`

### Venom

```ts
import { Contract, Types, compileContract } from "smart-contract-factory";

const contract = new Contract({ name: "Token", target: "venom" });
contract.state("owner", Types.Address, { visibility: "public" });

compileContract(contract, {
  target: "venom",
  outDir: "./generated/venom"
});
```

Expected output:

- `generated/venom/Token.sol`

### Cardano / Aiken

```ts
import { Contract, Types, compileContract } from "smart-contract-factory";

const contract = new Contract({ name: "GiftCard", target: "cardano" });
contract.function("spend", {
  visibility: "public",
  params: [{ name: "amount", type: Types.UInt64 }]
}, (ctx) => {
  ctx.assert(ctx.gt("amount", 0), "amount must be positive");
  ctx.return(1);
});

compileContract(contract, {
  target: "cardano",
  outDir: "./generated/cardano"
});
```

Expected output:

- `generated/cardano/GiftCard.ak`

### XRP Ledger / Hooks

```ts
import { Contract, compileContract } from "smart-contract-factory";

const contract = new Contract({ name: "PaymentGuard", target: "xrp" });
contract.function("hook", { visibility: "public" }, () => {});

compileContract(contract, {
  target: "xrp",
  outDir: "./generated/xrp"
});
```

Expected output:

- `generated/xrp/PaymentGuard.c`

### Zilliqa / Scilla

```ts
import { Contract, Types, compileContract } from "smart-contract-factory";

const contract = new Contract({ name: "ZilVault", target: "zilliqa" });
contract.state("owner", Types.Address);
contract.state("balance", Types.UInt128);

contract.function("Deposit", {
  visibility: "public",
  params: [{ name: "amount", type: Types.UInt128 }]
}, () => {});

compileContract(contract, {
  target: "zilliqa",
  outDir: "./generated/zilliqa"
});
```

Expected output:

- `generated/zilliqa/ZilVault.scilla`

## SDK reference

This section documents the main developer-facing APIs and what each one is for.

### `Contract`

Creates a new contract definition.

#### Purpose

Use `Contract` when you want to define a chain-agnostic contract in code.

#### Basic usage

```ts
const contract = new Contract({
  name: "Token",
  target: "solidity"
});
```

#### Constructor options

- `name` - contract name
- `target` - optional default target

#### When to use it

- always, if you are writing SmartContractFactory DSL directly

### `contract.state(name, type, options?)`

Defines a state variable.

#### Purpose

Use this to define persistent contract storage.

#### Parameters

- `name` - state variable name
- `type` - a value from `Types`
- `options` - optional state settings

#### Common options

- `visibility`
- `immutable`
- `mutable`
- `initialValue`

#### Example

```ts
contract.state("owner", Types.Address, {
  visibility: "public",
  immutable: true
});
```

#### Use this when

- you need contract storage
- you want balances, counters, owner fields, mappings, arrays, or structs

### `contract.constructor(callback, params?)`

Defines initialization logic.

#### Purpose

Use this for state setup that runs when the contract is created.

#### Parameters

- `callback` - receives `ctx`
- `params` - optional constructor parameter definitions

#### Example

```ts
contract.constructor((ctx) => {
  ctx.assign("owner", ctx.sender());
  ctx.assign("count", 0);
});
```

#### Use this when

- you need an owner set at deployment
- you need initial counters, supplies, or configuration

### `contract.function(name, options, callback)`

Defines a callable contract function.

#### Purpose

Use this for business logic that users or other contracts call.

#### Parameters

- `name` - function name
- `options` - function metadata
- `callback` - function body using `ctx`

#### Common options

- `visibility`
- `params`
- `returns`
- `payable`
- `view`
- `pure`
- `modifiers`
- `supportedTargets`

#### Example

```ts
contract.function("increment", {
  visibility: "public",
  params: [{ name: "amount", type: Types.UInt256 }],
  returns: [{ name: "newCount", type: Types.UInt256 }]
}, (ctx) => {
  ctx.assign("count", ctx.add("count", "amount"));
  ctx.return("count");
});
```

#### Use this when

- you want externally callable behavior
- you want target-aware business logic generation

### `contract.event(name, fields)`

Defines an event schema.

#### Purpose

Use this when your target supports events and you want log-style output.

#### Parameters

- `name` - event name
- `fields` - array of `{ name, type }`

#### Example

```ts
contract.event("Transferred", [
  { name: "from", type: Types.Address },
  { name: "to", type: Types.Address },
  { name: "amount", type: Types.UInt256 }
]);
```

#### Use this when

- you want event logs
- you need observable state changes

### `contract.modifier(name, params, callback)`

Defines reusable access or precondition logic.

#### Purpose

Use this when a target supports modifiers and you want reusable restrictions.

#### Example

```ts
contract.modifier("onlyOwner", [], (ctx) => {
  ctx.require(ctx.eq(ctx.sender(), "owner"), "Only owner");
});
```

#### Use this when

- you want reusable gate checks
- you are primarily targeting Solidity-style flows

### `contract.interface(name, functions)`

Defines an interface shape.

#### Purpose

Use this when you want to model a shared API contract.

#### Use this when

- you need standard interfaces
- you are generating EVM-style interface-aware code

### `contract.inherit(...contracts)`

Declares inheritance relationships.

#### Purpose

Use this when the target supports inheritance and your contract extends another one.

#### Example

```ts
contract.inherit("Ownable", "ERC20");
```

#### Use this when

- you are using inheritance-capable targets

## `Types` reference

Use `Types` to define storage fields, parameters, and return types.

### Primitive types

- `Types.Bool`
- `Types.String`
- `Types.Address`
- `Types.Bytes`
- `Types.Bytes32`
- `Types.UInt8`
- `Types.UInt16`
- `Types.UInt32`
- `Types.UInt64`
- `Types.UInt128`
- `Types.UInt256`
- `Types.Int8`
- `Types.Int16`
- `Types.Int32`
- `Types.Int64`
- `Types.Int128`
- `Types.Int256`

### Composite types

#### `Types.Mapping(keyType, valueType)`

Use for key-value storage when supported by the target.

```ts
Types.Mapping(Types.Address, Types.UInt256)
```

#### `Types.Array(itemType, size?)`

Use for dynamic or fixed-size list-like values.

```ts
Types.Array(Types.Address)
Types.Array(Types.UInt256, 10)
```

#### `Types.Struct(name, fields)`

Use when a grouped record type is needed.

```ts
Types.Struct("User", [
  { name: "wallet", type: Types.Address },
  { name: "balance", type: Types.UInt256 }
])
```

#### `Types.Enum(name, values)`

Use when you need named categorical values.

```ts
Types.Enum("Status", ["Pending", "Active", "Closed"])
```

## `ctx` reference

`ctx` is the function-body builder API. It is what you use inside `contract.constructor(...)`, `contract.function(...)`, and modifiers.

### Value builders

#### `ctx.sender()`

Returns the current caller expression.

Use when:

- checking ownership
- assigning caller as owner
- tracking actor identity

#### `ctx.value()`

Returns transferred native value, where meaningful.

Use when:

- handling payable-style flows

#### `ctx.timestamp()`

Returns the current block or transaction timestamp.

Use when:

- deadlines
- vesting
- expiry checks

#### `ctx.blockNumber()`

Returns current block height or analogous expression.

Use when:

- block-based time logic

#### `ctx.chainId()`

Returns chain identifier where meaningful.

Use when:

- chain-aware behavior

### Storage and expression helpers

#### `ctx.assign(target, value)`

Assigns a new value to a state or local-like reference.

```ts
ctx.assign("count", ctx.add("count", 1));
```

Use when:

- updating balances
- changing counters
- setting owners or flags

### Validation helpers

#### `ctx.require(condition, message)`

Adds a guard that rejects invalid execution.

Use when:

- checking ownership
- validating input
- preventing invalid state transitions

#### `ctx.assert(condition, message?)`

Adds an assertion-style guard.

Use when:

- protecting invariants
- enforcing correctness

#### `ctx.revert(message)`

Forces execution failure.

Use when:

- you need an explicit failure path

### Arithmetic helpers

#### `ctx.add(left, right)`
#### `ctx.sub(left, right)`
#### `ctx.mul(left, right)`
#### `ctx.div(left, right)`
#### `ctx.mod(left, right)`

Use these when:

- constructing arithmetic expressions
- updating balances, counters, fees, or shares

Example:

```ts
ctx.assign("total", ctx.add("total", "amount"));
```

### Comparison helpers

#### `ctx.eq(left, right)`
#### `ctx.neq(left, right)`
#### `ctx.gt(left, right)`
#### `ctx.gte(left, right)`
#### `ctx.lt(left, right)`
#### `ctx.lte(left, right)`

Use these when:

- comparing caller identity
- checking balances
- checking amounts, limits, deadlines, and counters

Example:

```ts
ctx.require(ctx.gt("amount", 0), "amount must be positive");
```

### Flow-control helpers

#### `ctx.if(condition, callback)`

Builds a conditional branch.

Use when:

- there are multiple execution paths

#### `ctx.while(condition, callback)`

Builds a loop.

Use when:

- the target supports the loop style you need

#### `ctx.for(init, condition, step, callback)`

Builds a `for`-style loop.

Use when:

- you need indexed iteration

#### `ctx.return(value?)`

Returns from the function.

Use when:

- you want a computed result

#### `ctx.break()`
#### `ctx.continue()`

Use these inside loops.

### Transfer helper

#### `ctx.transferNative(address, amount)`

Builds a native-value transfer where supported.

Use when:

- you want native coin transfer behavior

### Event helper

#### `ctx.emit(eventName, payload)`

Emits an event declared with `contract.event(...)`.

Use when:

- state changes should be observable

Example:

```ts
ctx.emit("Transferred", {
  from: ctx.sender(),
  to: "recipient",
  amount: "amount"
});
```

## DSL features

### Contract definition

- `new Contract({ name, target })`
- `contract.state(...)`
- `contract.constructor(...)`
- `contract.function(...)`
- `contract.event(...)`
- `contract.modifier(...)`
- `contract.interface(...)`
- `contract.inherit(...)`

### Supported types

- `Types.Bool`
- `Types.String`
- `Types.UInt8`
- `Types.UInt16`
- `Types.UInt32`
- `Types.UInt64`
- `Types.UInt128`
- `Types.UInt256`
- `Types.Int8`
- `Types.Int16`
- `Types.Int32`
- `Types.Int64`
- `Types.Int128`
- `Types.Int256`
- `Types.Address`
- `Types.Bytes`
- `Types.Bytes32`
- `Types.Mapping(keyType, valueType)`
- `Types.Array(itemType, size?)`
- `Types.Struct(name, fields)`
- `Types.Enum(name, values)`

### Context API

Inside `constructor` and `function` bodies you can use:

#### Control flow

- `ctx.if(...)`
- `ctx.while(...)`
- `ctx.for(...)`
- `ctx.return(...)`
- `ctx.break()`
- `ctx.continue()`

#### Validation

- `ctx.require(...)`
- `ctx.assert(...)`
- `ctx.revert(...)`

#### Arithmetic

- `ctx.add(...)`
- `ctx.sub(...)`
- `ctx.mul(...)`
- `ctx.div(...)`
- `ctx.mod(...)`

#### Comparison

- `ctx.eq(...)`
- `ctx.neq(...)`
- `ctx.gt(...)`
- `ctx.gte(...)`
- `ctx.lt(...)`
- `ctx.lte(...)`

#### Blockchain context

- `ctx.sender()`
- `ctx.value()`
- `ctx.timestamp()`
- `ctx.blockNumber()`
- `ctx.chainId()`

#### Transfers

- `ctx.transferNative(address, amount)`

#### Events

- `ctx.emit(eventName, payload)`

## CLI reference

### `init`

Creates a starter config and starter contract example.

```bash
smart-contract-factory init
```

### `build`

Generates source files for the selected target.

```bash
smart-contract-factory build --target solidity
smart-contract-factory build --target ton
smart-contract-factory build --target all
smart-contract-factory build --entry ./token.contract.ts --target solidity
smart-contract-factory build --entry ./token.contract.ts --target all --project
```

Supported entry styles:

- SmartContractFactory DSL files using `new Contract(...)`
- constrained class-based JS/TS files with typed fields and methods

### `compile`

Runs the configured native compiler flow.

```bash
smart-contract-factory compile --target solidity
smart-contract-factory compile --target move
smart-contract-factory compile --target ton
```

### `test`

Runs the configured native test flow.

```bash
smart-contract-factory test --target solidity
smart-contract-factory test --target ton
smart-contract-factory test --target venom
```

### `deploy`

Runs the configured native deploy flow.

```bash
smart-contract-factory deploy --target solidity --network sepolia
smart-contract-factory deploy --target ton --network testnet
smart-contract-factory deploy --target tron --network nile
```

### `verify`

Runs the configured native verify flow when available.

```bash
smart-contract-factory verify --target solidity
```

## SDK API reference

### `compileContract(contract, options)`

Compiles a contract definition into a target artifact.

#### Parameters

- `contract` - a `Contract` instance
- `options.target` - target chain identifier
- `options.outDir` - optional output directory

#### Returns

- `target`
- `contractName`
- `extension`
- `code`
- `outputPath` if `outDir` is provided

#### Purpose

Use this when you want to turn a contract definition into a target artifact.

#### Example

```ts
const artifact = compileContract(contract, {
  target: "solidity",
  outDir: "./generated/solidity"
});
```

#### Return field meaning

- `target` - output target that was compiled
- `contractName` - contract name used in generated output
- `extension` - file extension for the target
- `code` - generated source code
- `outputPath` - file location when `outDir` is provided

### `loadContractFromEntry(filePath)`

Parses a constrained entry file and returns a `Contract` instance.

#### Purpose

Use this when your contract definition lives in a source file rather than being assembled inline at runtime.

#### Supported entry styles

- SmartContractFactory DSL files
- constrained class-based files

#### Example

```ts
import { loadContractFromEntry, compileContract } from "smart-contract-factory";

const contract = loadContractFromEntry("./token.contract.ts");
const artifact = compileContract(contract, { target: "solidity" });
```

### `scaffoldProject(artifact, rootDir)`

Creates a per-chain runnable project scaffold from a generated artifact.

#### Purpose

Use this when you want a target-specific starter project around the generated source code.

#### Example

```ts
import { compileContract, scaffoldProject } from "smart-contract-factory";

const artifact = compileContract(contract, { target: "solidity" });
const scaffold = scaffoldProject(artifact, "./generated/solidity-project");
console.log(scaffold.files);
```

#### Returns

- `rootDir` - scaffold root path
- `files` - list of written files

## Wallet connectors

`WalletConnector` provides lazy integrations with popular SDKs.

### Example

```ts
import { WalletConnector } from "smart-contract-factory";

const connector = new WalletConnector();

const evmProvider = await connector.connect("evm", {
  rpcUrl: "https://ethereum-sepolia-rpc.publicnode.com"
});
```

### `connector.connect(target, options?)`

Creates a chain SDK client or provider for the selected ecosystem.

#### Purpose

Use this when you want to connect generated contract workflows to real chain SDKs.

#### Targets and common options

##### `evm`

Options:

- `rpcUrl`

##### `solana`

Options:

- `endpoint`

##### `aptos`

Options:

- `network`

##### `sui`

Options:

- `url`

##### `starknet`

Options:

- `nodeUrl`

##### `ton`

Options:

- `endpoint`

##### `tron`

Options:

- `fullHost`

##### `venom`

Options:

- `endpoint`

##### `cardano`

Options:

- `providerUrl`
- `providerKey`
- `network`

##### `xrp`

Options:

- `url`

##### `zilliqa`

Options:

- `url`

### Supported wallet connector targets

- `evm`
- `solana`
- `aptos`
- `sui`
- `starknet`
- `ton`
- `tron`
- `venom`
- `cardano`
- `xrp`
- `zilliqa`

## Feature support guidance

Use this section to understand what is usually safe to rely on across targets.

### Broadly portable features

These are the safest starting points:

- simple state variables
- constructor initialization
- basic public functions
- arithmetic updates
- input validation
- simple returns

### Features that need target awareness

- mappings
- events
- modifiers
- inheritance
- native transfers
- loops
- advanced storage layouts

### Practical advice

If you want maximum portability:

- keep logic simple
- avoid inheritance-heavy patterns
- avoid target-specific storage assumptions
- validate generated code per target before relying on it

## Testing this package

Run package tests with:

```bash
npm run test
```

Current package tests verify:

- multi-target code generation
- file output for all supported generators
- unsupported-feature validation
- config loading
- optional dependency error handling

## Common errors and fixes

### `Missing optional dependency ...`

Cause:

- You called a wallet connector for a chain whose SDK is not installed

Fix:

- install the matching optional package listed in the install section

Example:

```bash
npm install xrpl
npm install tronweb
npm install @ton/ton
```

### `No verification command configured for target ...`

Cause:

- the selected target does not currently have a verify wrapper

Fix:

- use the chain’s native verify flow directly
- or limit `verify` usage to targets that currently support it

### `... generator does not support mapping types`

Cause:

- you used `Types.Mapping(...)` on a target that does not support the current mapping model

Fix:

- remove the mapping for that target
- redesign the contract state for that target
- split the contract per target where necessary

### Toolchain command not found

Cause:

- native blockchain CLI is not installed or not on `PATH`

Fix:

- install the native toolchain for the target
- confirm it is accessible in your shell

Examples:

```bash
hardhat --version
anchor --version
acton --version
aiken --version
```

### `deploy` fails for Cardano, XRP, or Zilliqa

Cause:

- those targets currently need more chain-specific deployment scripts than the package provides

Fix:

- use generated output as source material
- create a small native deploy script in the target ecosystem

### Generated file exists but compile/test fails

Cause:

- generated code was created successfully, but the chain-specific project around it is incomplete

Fix:

- place generated files into a native project structure for that chain
- add network config, dependencies, and scripts required by that ecosystem

## Security notes

This package helps generate contract source code, but it does not remove the need for security review.

### General rules

- never deploy generated contracts directly to mainnet without review
- test on local or public testnets first
- audit access control logic carefully
- review arithmetic, ownership, upgrade, and transfer behavior
- assume every target has ecosystem-specific attack surfaces

### Private keys and wallets

- never hardcode real private keys in source files
- use environment variables, hardware wallets, or secure signing flows
- avoid committing secrets into Git
- rotate any test credentials that accidentally leak

### Generated code review

Before deployment, review:

- constructor and initialization logic
- ownership assignment
- balance and accounting updates
- event emission correctness
- chain-specific edge cases
- unsupported-feature rewrites or manual patches

### Multi-chain risk

The same logical contract can behave differently across ecosystems because:

- account models differ
- fee models differ
- storage models differ
- execution semantics differ
- deployment and upgrade patterns differ

Do not assume that “generated on all chains” means “equally safe on all chains”.

### Recommended deployment safety process

1. generate target code
2. review the generated file manually
3. compile with the native toolchain
4. run tests in the native ecosystem
5. test on testnet
6. perform peer review or external audit for serious deployments
7. deploy with restricted funds first

## Practical limitations

These are important if you are evaluating the package for production use.

### 1. Arbitrary JS-to-contract parsing is not implemented yet

You currently write contracts using the SmartContractFactory DSL, not free-form existing JavaScript business logic.

### 2. Some targets are stronger than others

- EVM, Move, Cairo, Solana, and TON flows are the most straightforward in the current design
- Cardano, XRP, and Zilliqa support are generator-first and still need deeper chain-specific project templates and production workflows
- TRON and Venom currently reuse Solidity-style code generation rather than using completely separate source-language frontends

### 3. Compile, test, and deploy depend on your local environment

If a native toolchain is missing, those CLI commands will fail until you install the required external tools.

### 4. Unsupported features fail at compile time

If a target does not support a DSL feature, the package throws a validation error instead of silently generating incorrect code.

## Chain selection guide

Use this section if you are deciding which targets actually fit your product.

### Choose `solidity` if

- you want the broadest ecosystem support
- you are deploying to Ethereum or EVM-compatible chains
- you want the most mature audits, tooling, and libraries
- you want compatibility with Hardhat, Foundry, and common wallet stacks

### Choose `vyper` if

- you want EVM deployment but prefer a more minimal language style
- your team is intentionally choosing Vyper
- your contract design is relatively simple and you do not need advanced Solidity-specific patterns

### Choose `move` if

- you are targeting Aptos or Sui
- you prefer resource-oriented contract models
- your logic fits a Move-style storage and capability approach

### Choose `cairo` if

- you are building specifically for Starknet
- you want Starknet-native smart contract workflows

### Choose `solana` if

- you are targeting Solana
- your team is comfortable with Anchor-style program development
- you need Solana’s execution and account model

### Choose `ton` if

- you are targeting TON
- you want TON-native contract workflows and Tolk output

### Choose `tron` if

- you want TRON deployment with familiar Solidity-style logic
- you want a TVM/EVM-like workflow rather than a completely different contract language

### Choose `venom` if

- you are targeting Venom or a TVM-oriented environment
- your team wants Solidity-like source generation with Venom-specific toolchains around it

### Choose `cardano` if

- you want validator-oriented Cardano workflows
- you are prepared to separate on-chain validators from off-chain transaction logic
- your team understands eUTxO constraints

### Choose `xrp` if

- you specifically need XRPL Hooks-style logic
- you understand that support is currently skeleton-oriented, not full production contract synthesis

### Choose `zilliqa` if

- you are targeting Scilla and Zilliqa specifically
- you are prepared to finish the native project wiring around generated Scilla code

### Practical recommendation

If you are choosing a first production target, start with one of:

- `solidity`
- `move`
- `cairo`
- `solana`
- `ton`

These fit the current package shape more naturally than Cardano, XRP, or Zilliqa.

## Recommended project structures

These are the recommended user-facing layouts when you want to use generated files in real projects.

### Single repo, multi-chain

```text
my-dapp/
  contracts/
    source/
      token.contract.ts
    generated/
      solidity/
      vyper/
      move/
      cairo/
      solana/
      ton/
      tron/
      venom/
      cardano/
      xrp/
      zilliqa/
  apps/
    web/
  scripts/
  smart-contract-factory.config.json
```

Use this if:

- you want one repo for all targets
- you are comparing output across chains
- you want generated files versioned together

### Separate native projects per chain

```text
my-dapp/
  contract-definitions/
    token.contract.ts
    smart-contract-factory.config.json
  evm-hardhat/
    contracts/
    test/
    hardhat.config.ts
  starknet/
    src/
    Scarb.toml
  solana-anchor/
    programs/
    tests/
    Anchor.toml
  ton/
    contracts/
  cardano/
    validators/
    aiken.toml
```

Use this if:

- you need serious production workflows per chain
- each chain has its own team or deployment pipeline
- you want native ecosystem conventions preserved

### EVM-focused structure

```text
my-evm-project/
  contracts/
    generated/
      solidity/
      vyper/
  test/
  scripts/
  hardhat.config.ts
  foundry.toml
```

Recommended when:

- Ethereum-compatible chains are your main deployment targets

### Solana-focused structure

```text
my-solana-project/
  programs/
    treasury/
      src/
        lib.rs
  tests/
  Anchor.toml
```

Recommended flow:

- generate `solana` output
- move the generated `.rs` file into your Anchor program source
- complete account constraints and Anchor-specific project wiring

### TON-focused structure

```text
my-ton-project/
  contracts/
    generated/
      ton/
  scripts/
  tests/
```

Recommended flow:

- generate `.tolk`
- place it into an Acton or TON project
- use native TON toolchain scripts for build, test, and deploy

### Cardano-focused structure

```text
my-cardano-project/
  validators/
    generated/
      cardano/
  offchain/
  aiken.toml
```

Recommended flow:

- generate `.ak`
- move validators into an Aiken project
- build off-chain transaction logic separately with Lucid

### XRP-focused structure

```text
my-xrpl-project/
  hooks/
    generated/
      xrp/
  scripts/
```

Recommended flow:

- generate `.c`
- compile to WebAssembly with your Hooks toolchain
- deploy using `xrpl.js` `SetHook` transactions or equivalent workflow

### Zilliqa-focused structure

```text
my-zilliqa-project/
  contracts/
    generated/
      zilliqa/
  scripts/
```

Recommended flow:

- generate `.scilla`
- place it into a Scilla-native project
- handle deployment and invocation with Zilliqa SDK tooling

## FAQ

### Does this convert arbitrary JavaScript into smart contracts?

No.

Current usage requires defining your contract with the SmartContractFactory DSL in TypeScript.

### Can I write once and deploy everywhere with zero changes?

Not reliably.

You can generate code for many targets, but some chains require different patterns or manual follow-up work.

### Which targets are the most mature in this package?

Currently the best-aligned targets are:

- `solidity`
- `move`
- `cairo`
- `solana`
- `ton`

### Which targets need more manual work?

These generally require more native ecosystem work after generation:

- `cardano`
- `xrp`
- `zilliqa`
- sometimes `tron` and `venom`, depending on the exact workflow

### Can I use this in an existing Hardhat or Anchor project?

Yes.

That is one of the better ways to use it today: generate source files, then place them into a normal native project.

### Does `build` compile the contract on-chain?

No.

`build` generates source files only.

Use:

- `smart-contract-factory compile` for compilation
- `smart-contract-factory test` for testing
- `smart-contract-factory deploy` for deployment

### Why does one chain support a feature and another does not?

Because blockchain execution models differ. Mappings, events, upgrades, transfers, and storage patterns are not universal.

### Should I trust generated code without reading it?

No.

Always review generated output before shipping.

### Can I commit generated files to Git?

Yes, and in many teams that is a good idea.

Generated files can act as reviewable artifacts and help make build results explicit.

### Should I version `test-output/`?

Usually no.

That folder is mainly for local inspection and testing artifacts. For production workflows, keep canonical generated artifacts in your normal project directories.

## Recommended usage pattern

For now, the best workflow is:

1. Define contracts in the TypeScript DSL
2. Generate target files
3. Inspect generated source
4. Run `smart-contract-factory compile`, `smart-contract-factory test`, and `smart-contract-factory deploy` as needed
5. Add chain-specific deployment and testing projects around the generated files

## End-to-end walkthroughs

These walkthroughs are intentionally practical. They show how to go from a SmartContractFactory contract definition to a chain-specific workflow.

### Ethereum with Hardhat

Use this flow when you want a conventional EVM project with generated Solidity and SmartContractFactory as the main CLI.

#### Step 1: Create a project

```bash
mkdir my-evm-app
cd my-evm-app
npm init -y
npm install smart-contract-factory
npm install -D hardhat
```

#### Step 2: Initialize Hardhat

```bash
npx hardhat --init
```

Create or keep a standard Hardhat project layout:

```text
my-evm-app/
  contracts/
  scripts/
  test/
  hardhat.config.ts
```

#### Step 3: Define your SmartContractFactory contract

Create `token.contract.ts`:

```ts
import { Contract, Types, compileContract } from "smart-contract-factory";

const contract = new Contract({ name: "Token", target: "solidity" });

contract.state("owner", Types.Address, { immutable: true, visibility: "public" });
contract.state("count", Types.UInt256, { visibility: "public" });

contract.constructor((ctx) => {
  ctx.assign("owner", ctx.sender());
  ctx.assign("count", 0);
});

contract.function("increment", { visibility: "public" }, (ctx) => {
  ctx.assign("count", ctx.add("count", 1));
});

compileContract(contract, {
  target: "solidity",
  outDir: "./contracts"
});
```

#### Step 4: Generate Solidity

Run the contract definition with your preferred TypeScript runner, or adapt it into your build flow. After it runs, you should have:

- `contracts/Token.sol`

#### Step 5: Compile with SmartContractFactory

```bash
smart-contract-factory compile --target solidity
```

#### Step 6: Add tests

Create a normal Hardhat test in `test/` and test the generated contract as you would any hand-written Solidity contract.

#### Step 7: Deploy with SmartContractFactory

Create `scripts/deploy.ts`:

```ts
import { ethers } from "hardhat";

async function main() {
  const factory = await ethers.getContractFactory("Token");
  const contract = await factory.deploy();
  await contract.waitForDeployment();
  console.log(await contract.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
```

Run:

```bash
smart-contract-factory deploy --target solidity --network sepolia
```

#### Recommended result

- use SmartContractFactory commands as the primary workflow
- keep Hardhat installed as the backend toolchain
- use direct Hardhat commands only when you need lower-level control

### TON with Acton

Use this flow when you want TON smart contract development with generated Tolk and SmartContractFactory as the main CLI.

#### Step 1: Create a TON project

```bash
mkdir my-ton-app
cd my-ton-app
npm init -y
npm install smart-contract-factory @ton/ton
```

Initialize your TON project using the recommended Acton or Blueprint-style workflow from TON docs.

#### Step 2: Create a contract definition

Create `jetton.contract.ts`:

```ts
import { Contract, Types, compileContract } from "smart-contract-factory";

const contract = new Contract({ name: "JettonLike", target: "ton" });

contract.state("owner", Types.Address);
contract.state("supply", Types.UInt256);

contract.constructor((ctx) => {
  ctx.assign("owner", ctx.sender());
  ctx.assign("supply", 0);
});

contract.function("mint", {
  visibility: "public",
  params: [{ name: "amount", type: Types.UInt256 }]
}, (ctx) => {
  ctx.assign("supply", ctx.add("supply", "amount"));
});

compileContract(contract, {
  target: "ton",
  outDir: "./contracts"
});
```

#### Step 3: Generate TON source

After running the file, you should have:

- `contracts/JettonLike.tolk`

#### Step 4: Compile with SmartContractFactory

SmartContractFactory will use the installed TON backend toolchain:

```bash
smart-contract-factory compile --target ton
```

#### Step 5: Test with SmartContractFactory

```bash
smart-contract-factory test --target ton
```

#### Step 6: Deploy

Use your Acton deployment script or TON deployment flow for testnet first.

Example pattern:

```bash
smart-contract-factory deploy --target ton --network testnet
```

#### Recommended result

- keep generated `.tolk` files under `contracts/`
- use SmartContractFactory commands as the main interface
- keep TON-native tools installed as backend dependencies
- test on testnet before mainnet

### Cardano with Aiken and Lucid

Use this flow when you want generated Aiken validators and TypeScript off-chain code with SmartContractFactory as the main CLI.

#### Step 1: Create a Cardano project

```bash
mkdir my-cardano-app
cd my-cardano-app
npm init -y
npm install smart-contract-factory @evolution-sdk/lucid
```

Create a structure like:

```text
my-cardano-app/
  validators/
  offchain/
  aiken.toml
```

#### Step 2: Create a contract definition

Create `giftcard.contract.ts`:

```ts
import { Contract, Types, compileContract } from "smart-contract-factory";

const contract = new Contract({ name: "GiftCard", target: "cardano" });

contract.function("spend", {
  visibility: "public",
  params: [{ name: "amount", type: Types.UInt64 }]
}, (ctx) => {
  ctx.assert(ctx.gt("amount", 0), "amount must be positive");
  ctx.return(1);
});

compileContract(contract, {
  target: "cardano",
  outDir: "./validators"
});
```

#### Step 3: Generate Aiken validator source

After running the file, you should have:

- `validators/GiftCard.ak`

#### Step 4: Compile with SmartContractFactory

```bash
smart-contract-factory compile --target cardano
```

#### Step 5: Test with SmartContractFactory

```bash
smart-contract-factory test --target cardano
```

#### Step 6: Build off-chain logic with Lucid

Example `offchain/send.ts`:

```ts
import { Blockfrost, Lucid } from "@evolution-sdk/lucid";

const lucid = await Lucid(
  new Blockfrost("https://cardano-preprod.blockfrost.io/api/v0", "<projectId>"),
  "Preprod"
);

// select wallet here
// load validator here
// build transaction here
```

#### Step 7: Deploy or use validator

Cardano deployment is not a single "deploy contract" command in the EVM sense. The usual flow is:

- compile validator
- derive script address or hash
- build and sign transactions that reference the validator
- submit those transactions with Lucid

#### Recommended result

- use SmartContractFactory commands as the primary interface
- keep Aiken installed as the backend build and test engine
- use Lucid for off-chain transaction construction and submission

## Package scripts

```bash
npm run build
npm run test
npm run dev
```
