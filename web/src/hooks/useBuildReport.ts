"use client";

import { useQuery } from "@tanstack/react-query";
import type { Address } from "viem";
import { usePublicClient } from "wagmi";

import { runChecks, type VerifiedStatus } from "@/lib/build/checks";
import { targetChain } from "@/lib/config/chains";

async function fetchVerification(address: Address): Promise<VerifiedStatus> {
  const res = await fetch(`/api/verification?address=${address}`);
  return (await res.json()) as VerifiedStatus;
}

/** Live report card for a token address (ERC-20, proxy, risky functions, Etherscan). */
export function useBuildReport(address: Address | undefined) {
  const client = usePublicClient({ chainId: targetChain.id });
  return useQuery({
    queryKey: ["build-report", address],
    enabled: Boolean(client && address),
    staleTime: 60_000,
    queryFn: () => runChecks(client!, address!, fetchVerification(address!)),
  });
}
