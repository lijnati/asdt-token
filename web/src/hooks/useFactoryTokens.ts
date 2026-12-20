"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import type { Address, Hash } from "viem";
import { usePublicClient } from "wagmi";

import { env } from "@/lib/config/env";
import { factoryAbi, factoryContract } from "@/lib/contracts/asdt";

export type CreatedToken = {
  token: Address;
  creator: Address;
  recipient: Address;
  name: string;
  symbol: string;
  decimals: number;
  initialSupply: bigint;
  hash: Hash;
  blockNumber: bigint;
};

const PAGE_SIZE = 12;
const MAX_REQUESTS_PER_PAGE = 8;
const tokenCreated = factoryAbi.find(
  (x): x is Extract<(typeof factoryAbi)[number], { type: "event"; name: "TokenCreated" }> => x.type === "event" && x.name === "TokenCreated",
)!;

/**
 * Every token created by the factory, newest first, read from TokenCreated
 * events (same windowed backward scan as the Activity feed).
 */
export function useFactoryTokens() {
  const client = usePublicClient({ chainId: factoryContract?.chainId });
  return useInfiniteQuery({
    queryKey: ["factory-tokens", factoryContract?.address],
    enabled: Boolean(client && factoryContract),
    initialPageParam: undefined as bigint | undefined,
    refetchInterval: 15_000,
    queryFn: async ({ pageParam }) => {
      if (!client || !factoryContract) throw new Error("Factory not configured");
      let to = pageParam ?? (await client.getBlockNumber());
      const floor = env.factoryDeployBlock;
      const items: CreatedToken[] = [];
      let requests = 0;
      while (to >= floor && items.length < PAGE_SIZE && requests < MAX_REQUESTS_PER_PAGE) {
        const from = to - env.logBlockRange + 1n > floor ? to - env.logBlockRange + 1n : floor;
        const logs = await client.getLogs({ address: factoryContract.address, event: tokenCreated, fromBlock: from, toBlock: to, strict: true });
        requests++;
        for (const l of logs.reverse()) {
          items.push({ ...l.args, hash: l.transactionHash, blockNumber: l.blockNumber });
        }
        to = from - 1n;
      }
      return { items, nextCursor: to >= floor ? to : undefined };
    },
    getNextPageParam: (last) => last.nextCursor,
  });
}
