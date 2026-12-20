"use client";

import type { Address } from "viem";
import { useReadContract } from "wagmi";

import { asdtContract } from "@/lib/contracts/asdt";

/** Polls lightly so transfers made elsewhere still show up. */
const REFRESH_MS = 6_000;

export function useTokenBalance(owner: Address | undefined) {
  return useReadContract({
    ...asdtContract!,
    functionName: "balanceOf",
    args: owner ? [owner] : undefined,
    query: { enabled: Boolean(asdtContract && owner), refetchInterval: REFRESH_MS },
  });
}

export function useAllowance(owner: Address | undefined, spender: Address | undefined) {
  return useReadContract({
    ...asdtContract!,
    functionName: "allowance",
    args: owner && spender ? [owner, spender] : undefined,
    query: {
      enabled: Boolean(asdtContract && owner && spender),
      refetchInterval: REFRESH_MS,
    },
  });
}
