import { env } from "@/lib/config/env";
import { targetChain } from "@/lib/config/chains";

import { asdtAbi } from "./asdt-abi";
import { buildRegistryAbi } from "./build-registry-abi";
import { factoryAbi } from "./factory-abi";

export { asdtAbi, buildRegistryAbi, factoryAbi };

export const asdtContract = env.tokenAddress
  ? ({ address: env.tokenAddress, abi: asdtAbi, chainId: targetChain.id } as const)
  : undefined;

export const factoryContract = env.factoryAddress
  ? ({ address: env.factoryAddress, abi: factoryAbi, chainId: targetChain.id } as const)
  : undefined;

export const buildRegistryContract = env.buildRegistryAddress
  ? ({ address: env.buildRegistryAddress, abi: buildRegistryAbi, chainId: targetChain.id } as const)
  : undefined;
