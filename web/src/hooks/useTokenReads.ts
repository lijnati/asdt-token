"use client";

import type { Address } from "viem";
import { useReadContract } from "wagmi";

import { useTokenContract } from "@/lib/contracts/token-context";

/** Polls lightly so transfers made elsewhere still show up. */
const REFRESH_MS = 6_000;

export function useTokenBalance(owner: Address | undefined) {
  const token = useTokenContract();
  return useReadContract({
    ...token!,
    functionName: "balanceOf",
    args: owner ? [owner] : undefined,
    query: { enabled: Boolean(token && owner), refetchInterval: REFRESH_MS },
  });
}

export function useAllowance(owner: Address | undefined, spender: Address | undefined) {
  const token = useTokenContract();
  return useReadContract({
    ...token!,
    functionName: "allowance",
    args: owner && spender ? [owner, spender] : undefined,
    query: {
      enabled: Boolean(token && owner && spender),
      refetchInterval: REFRESH_MS,
    },
  });
}
