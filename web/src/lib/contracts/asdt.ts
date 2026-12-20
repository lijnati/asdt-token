import { env } from "@/lib/config/env";
import { targetChain } from "@/lib/config/chains";

import { asdtAbi } from "./asdt-abi";

export { asdtAbi };

/** Contract descriptor shared by every read/write hook. */
export const asdtContract = env.tokenAddress
  ? ({ address: env.tokenAddress, abi: asdtAbi, chainId: targetChain.id } as const)
  : undefined;

export const transferEvent = asdtAbi.find(
  (x): x is Extract<(typeof asdtAbi)[number], { type: "event"; name: "Transfer" }> =>
    x.type === "event" && x.name === "Transfer",
)!;
