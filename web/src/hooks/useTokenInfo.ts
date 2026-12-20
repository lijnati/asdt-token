"use client";

import { useBytecode, useReadContracts } from "wagmi";

import { asdtContract } from "@/lib/contracts/asdt";

export type TokenInfo = {
  name: string;
  symbol: string;
  decimals: number;
  totalSupply: bigint;
};

/**
 * Token metadata + supply, plus a bytecode check so a stale address
 * (e.g. after restarting the local node) is reported instead of failing silently.
 */
export function useTokenInfo() {
  const code = useBytecode({
    address: asdtContract?.address,
    chainId: asdtContract?.chainId,
    query: { enabled: Boolean(asdtContract) },
  });
  const deployed = Boolean(code.data && code.data !== "0x");

  const reads = useReadContracts({
    allowFailure: false,
    contracts: asdtContract
      ? ([
          { ...asdtContract, functionName: "name" },
          { ...asdtContract, functionName: "symbol" },
          { ...asdtContract, functionName: "decimals" },
          { ...asdtContract, functionName: "totalSupply" },
        ] as const)
      : undefined,
    query: { enabled: deployed },
  });

  const info: TokenInfo | undefined = reads.data
    ? {
        name: reads.data[0],
        symbol: reads.data[1],
        decimals: reads.data[2],
        totalSupply: reads.data[3],
      }
    : undefined;

  return {
    info,
    configured: Boolean(asdtContract),
    deployed,
    isLoading: code.isLoading || (deployed && reads.isLoading),
    notDeployed: code.isSuccess && !deployed,
    error: code.error ?? reads.error,
    refetch: () => Promise.all([code.refetch(), reads.refetch()]),
  };
}
