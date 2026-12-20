import { env } from "@/lib/config/env";
import { targetChain } from "@/lib/config/chains";

import { asdtAbi } from "./asdt-abi";
import { factoryAbi } from "./factory-abi";

export { asdtAbi, factoryAbi };

export const asdtContract = env.tokenAddress
  ? ({ address: env.tokenAddress, abi: asdtAbi, chainId: targetChain.id } as const)
  : undefined;

export const factoryContract = env.factoryAddress
  ? ({ address: env.factoryAddress, abi: factoryAbi, chainId: targetChain.id } as const)
  : undefined;
