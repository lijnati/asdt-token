"use client";

import { useBytecode, useReadContracts } from "wagmi";

import { useTokenContract } from "@/lib/contracts/token-context";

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
  const token = useTokenContract();
  const code = useBytecode({
    address: token?.address,
    chainId: token?.chainId,
    query: { enabled: Boolean(token) },
  });
  const deployed = Boolean(code.data && code.data !== "0x");

  const reads = useReadContracts({
    allowFailure: false,
    contracts: token
      ? ([
          { ...token, functionName: "name" },
          { ...token, functionName: "symbol" },
          { ...token, functionName: "decimals" },
          { ...token, functionName: "totalSupply" },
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
    configured: Boolean(token),
    deployed,
    isLoading: code.isLoading || (deployed && reads.isLoading),
    notDeployed: code.isSuccess && !deployed,
    error: code.error ?? reads.error,
    refetch: () => Promise.all([code.refetch(), reads.refetch()]),
  };
}
