import { defineChain } from "viem";
import { sepolia } from "viem/chains";

import { env } from "./env";

/** Local Hardhat node (`npm run node` in contracts/). */
export const hardhatLocal = defineChain({
  id: 31337,
  name: "Hardhat Local",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: { default: { http: [env.localRpcUrl] } },
  testnet: true,
});

export const targetChain = env.chain === "sepolia" ? sepolia : hardhatLocal;

export function txExplorerUrl(hash: string): string | undefined {
  const base = targetChain.blockExplorers?.default.url;
  return base ? `${base}/tx/${hash}` : undefined;
}

export function addressExplorerUrl(address: string): string | undefined {
  const base = targetChain.blockExplorers?.default.url;
  return base ? `${base}/address/${address}` : undefined;
}
