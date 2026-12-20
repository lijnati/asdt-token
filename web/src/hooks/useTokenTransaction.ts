"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef } from "react";
import type { Address } from "viem";
import { useWaitForTransactionReceipt, useWriteContract } from "wagmi";

import { useTokenContract } from "@/lib/contracts/token-context";
import { describeError } from "@/lib/errors";

export type TxStatus =
  | { kind: "idle" }
  | { kind: "signing" }
  | { kind: "pending"; hash: `0x${string}` }
  | { kind: "success"; hash: `0x${string}`; blockNumber: bigint }
  | { kind: "failed"; hash?: `0x${string}`; message: string };

type Call =
  | { functionName: "transfer"; args: readonly [Address, bigint] }
  | { functionName: "approve"; args: readonly [Address, bigint] };

/**
 * Wraps an ASDT write with an explicit lifecycle:
 * signing → pending (broadcast, awaiting receipt) → success | failed.
 * Success is only reported once the receipt is mined with status "success".
 */
export function useTokenTransaction(onConfirmed?: () => void) {
  const queryClient = useQueryClient();
  const token = useTokenContract();
  const write = useWriteContract();
  const receipt = useWaitForTransactionReceipt({
    hash: write.data,
    chainId: token?.chainId,
  });

  const submit = useCallback(
    (call: Call) => {
      if (!token) return;
      write.mutate({ ...token, ...call });
    },
    [write, token],
  );

  const reset = useCallback(() => write.reset(), [write]);

  let status: TxStatus = { kind: "idle" };
  if (write.isPending) status = { kind: "signing" };
  else if (write.isError) status = { kind: "failed", message: describeError(write.error) };
  else if (write.data) {
    const hash = write.data;
    if (receipt.isError) status = { kind: "failed", hash, message: describeError(receipt.error) };
    else if (receipt.data?.status === "success")
      status = { kind: "success", hash, blockNumber: receipt.data.blockNumber };
    else if (receipt.data?.status === "reverted")
      status = { kind: "failed", hash, message: "Transaction reverted on-chain." };
    else status = { kind: "pending", hash };
  }

  // Refresh balances, allowances and activity once per confirmed tx.
  const handled = useRef<string | undefined>(undefined);
  const confirmedHash = status.kind === "success" ? status.hash : undefined;
  useEffect(() => {
    if (!confirmedHash || handled.current === confirmedHash) return;
    handled.current = confirmedHash;
    void queryClient.invalidateQueries();
    onConfirmed?.();
  }, [confirmedHash, queryClient, onConfirmed]);

  return { status, submit, reset, busy: status.kind === "signing" || status.kind === "pending" };
}
