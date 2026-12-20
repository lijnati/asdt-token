"use client";

import { useQuery } from "@tanstack/react-query";
import { erc20Abi, type Address } from "viem";
import { usePublicClient } from "wagmi";

import { buildRegistryContract } from "@/lib/contracts/asdt";

export type BuiltToken = { token: Address; submitter: Address; registeredAt: number; name: string; symbol: string; decimals: number; totalSupply: bigint };

/** Every token registered in BuildRegistry, newest first, with its ERC-20 metadata. */
export function useRegistryTokens() {
  const client = usePublicClient({ chainId: buildRegistryContract?.chainId });
  return useQuery({
    queryKey: ["registry-tokens", buildRegistryContract?.address],
    enabled: Boolean(client && buildRegistryContract),
    refetchInterval: 20_000,
    queryFn: async () => {
      const reg = buildRegistryContract!;
      const count = await client!.readContract({ ...reg, functionName: "tokenCount" });
      const addrs = await client!.readContract({ ...reg, functionName: "getTokens", args: [0n, count] });
      const rows = await Promise.all(
        addrs.map(async (token): Promise<BuiltToken | undefined> => {
          try {
            const r = (fn: "name" | "symbol" | "decimals" | "totalSupply") => client!.readContract({ address: token, abi: erc20Abi, functionName: fn });
            const [entry, name, symbol, decimals, totalSupply] = await Promise.all([
              client!.readContract({ ...reg, functionName: "entryOf", args: [token] }),
              r("name"), r("symbol"), r("decimals"), r("totalSupply"),
            ]);
            return { token, submitter: entry.submitter, registeredAt: Number(entry.registeredAt), name: name as string, symbol: symbol as string, decimals: decimals as number, totalSupply: totalSupply as bigint };
          } catch {
            return undefined; // token stopped behaving like an ERC-20 — hide it
          }
        }),
      );
      return rows.filter((x): x is BuiltToken => Boolean(x)).reverse();
    },
  });
}
