"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { erc20Abi, type Address } from "viem";

import { targetChain } from "@/lib/config/chains";

/**
 * The ERC-20 the dashboard components operate on. ASDT is just the token
 * provided on /dashboard; /token/[address] provides any other token.
 * Only the standard ERC-20 ABI is used, so any compliant token works.
 */
export type TokenContract = {
  address: Address;
  abi: typeof erc20Abi;
  chainId: typeof targetChain.id;
  /** First block to scan for Transfer logs. */
  deployBlock: bigint;
};

const Ctx = createContext<TokenContract | undefined>(undefined);

export function TokenProvider({ address, deployBlock, children }: { address: Address | undefined; deployBlock: bigint; children: ReactNode }) {
  const value = useMemo(
    () => (address ? { address, abi: erc20Abi, chainId: targetChain.id, deployBlock } : undefined),
    [address, deployBlock],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** undefined when no token is configured. */
export function useTokenContract(): TokenContract | undefined {
  return useContext(Ctx);
}

export const transferEvent = erc20Abi.find(
  (x): x is Extract<(typeof erc20Abi)[number], { type: "event"; name: "Transfer" }> => x.type === "event" && x.name === "Transfer",
)!;
