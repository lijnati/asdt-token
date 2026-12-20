"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import type { Address, Hash } from "viem";
import { usePublicClient } from "wagmi";

import { env } from "@/lib/config/env";

import { transferEvent, useTokenContract } from "@/lib/contracts/token-context";

export type TransferItem = {
  id: string;
  from: Address;
  to: Address;
  value: bigint;
  hash: Hash;
  blockNumber: bigint;
};

type Page = { items: TransferItem[]; scannedFrom: bigint; nextCursor: bigint | undefined };

const PAGE_SIZE = 10;
/** Upper bound on eth_getLogs calls per page, to protect rate-limited RPCs. */
const MAX_REQUESTS_PER_PAGE = 8;

/**
 * Reads ASDT Transfer events straight from the chain, newest first.
 *
 * Public RPCs cap the block span of eth_getLogs, so history is scanned
 * backwards in windows of NEXT_PUBLIC_LOG_BLOCK_RANGE blocks, starting at the
 * latest block and never going below the deployment block. Each "page" stops
 * once it has PAGE_SIZE events or has made MAX_REQUESTS_PER_PAGE requests;
 * the cursor lets the user keep loading older history on demand.
 */
export function useTransferHistory() {
  const token = useTokenContract();
  const client = usePublicClient({ chainId: token?.chainId });

  return useInfiniteQuery({
    queryKey: ["token-transfers", token?.address, token?.chainId],
    enabled: Boolean(client && token),
    initialPageParam: undefined as bigint | undefined,
    refetchInterval: 10_000,
    queryFn: async ({ pageParam }): Promise<Page> => {
      if (!client || !token) throw new Error("Not configured");
      let to = pageParam ?? (await client.getBlockNumber());
      const floor = token.deployBlock;
      const logBlockRange = env.logBlockRange;
      const items: TransferItem[] = [];
      let requests = 0;

      while (to >= floor && items.length < PAGE_SIZE && requests < MAX_REQUESTS_PER_PAGE) {
        const from = to - logBlockRange + 1n > floor ? to - logBlockRange + 1n : floor;
        const logs = await client.getLogs({
          address: token.address,
          event: transferEvent,
          fromBlock: from,
          toBlock: to,
          strict: true,
        });
        requests++;
        for (const log of logs.reverse()) {
          items.push({
            id: `${log.transactionHash}-${log.logIndex}`,
            from: log.args.from,
            to: log.args.to,
            value: log.args.value,
            hash: log.transactionHash,
            blockNumber: log.blockNumber,
          });
        }
        to = from - 1n;
      }

      return { items, scannedFrom: to + 1n, nextCursor: to >= floor ? to : undefined };
    },
    getNextPageParam: (last) => last.nextCursor,
  });
}
