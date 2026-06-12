import { SmartContractFactoryError } from "../core/errors.js";

export type WalletTarget = "evm" | "solana" | "aptos" | "sui" | "starknet" | "ton" | "tron" | "venom" | "cardano" | "xrp" | "zilliqa";

const importOptional = async (moduleName: string): Promise<any> => {
  try {
    return await import(moduleName);
  } catch (error) {
    throw new SmartContractFactoryError(
      `Missing optional dependency ${moduleName}. Install it to use this wallet connector. Original error: ${String(error)}`
    );
  }
};

export class WalletConnector {
  async connect(target: WalletTarget, options: Record<string, unknown> = {}): Promise<unknown> {
    switch (target) {
      case "evm": {
        const ethers = await importOptional("ethers");
        const rpcUrl = String(options.rpcUrl ?? "");
        return new ethers.JsonRpcProvider(rpcUrl);
      }
      case "solana": {
        const web3 = await importOptional("@solana/web3.js");
        const endpoint = String(options.endpoint ?? "https://api.devnet.solana.com");
        return new web3.Connection(endpoint, "confirmed");
      }
      case "aptos": {
        const sdk = await importOptional("@aptos-labs/ts-sdk");
        const network = options.network ?? "devnet";
        return new sdk.Aptos(new sdk.AptosConfig({ network }));
      }
      case "sui": {
        const sui = await importOptional("@mysten/sui/client");
        const url = String(options.url ?? "https://fullnode.devnet.sui.io");
        return new sui.SuiClient({ url });
      }
      case "starknet": {
        const starknet = await importOptional("starknet");
        const nodeUrl = String(options.nodeUrl ?? "");
        return new starknet.RpcProvider({ nodeUrl });
      }
      case "ton": {
        const ton = await importOptional("@ton/ton");
        const endpoint = String(options.endpoint ?? "https://toncenter.com/api/v2/jsonRPC");
        return new ton.TonClient({ endpoint });
      }
      case "tron": {
        const tronModule = await importOptional("tronweb");
        const TronWeb = tronModule.TronWeb ?? tronModule.default ?? tronModule;
        const fullHost = String(options.fullHost ?? "https://api.shasta.trongrid.io");
        return new TronWeb({ fullHost });
      }
      case "venom": {
        const core = await importOptional("@eversdk/core");
        const libNode = await importOptional("@eversdk/lib-node");
        if (typeof core.TonClient?.useBinaryLibrary === "function") {
          core.TonClient.useBinaryLibrary(libNode.libNode);
        }
        return new core.TonClient({
          network: {
            endpoints: [String(options.endpoint ?? "https://gql-testnet.venom.foundation/graphql")]
          }
        });
      }
      case "cardano": {
        const lucid = await importOptional("@evolution-sdk/lucid");
        const providerUrl = String(options.providerUrl ?? "https://cardano-preprod.blockfrost.io/api/v0");
        const providerKey = String(options.providerKey ?? "");
        return await lucid.Lucid(new lucid.Blockfrost(providerUrl, providerKey), String(options.network ?? "Preprod"));
      }
      case "xrp": {
        const xrpl = await importOptional("xrpl");
        return new xrpl.Client(String(options.url ?? "wss://s.altnet.rippletest.net:51233"));
      }
      case "zilliqa": {
        const zil = await importOptional("@zilliqa-js/zilliqa");
        return new zil.Zilliqa(String(options.url ?? "https://dev-api.zilliqa.com"));
      }
      default:
        throw new SmartContractFactoryError(`Unsupported wallet target ${String(target)}`);
    }
  }
}
