"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { parseEventLogs, type Address } from "viem";
import { useWaitForTransactionReceipt, useWriteContract } from "wagmi";

import { factoryAbi, factoryContract } from "@/lib/contracts/asdt";
import { describeError } from "@/lib/errors";

export type CreateParams = { name: string; symbol: string; decimals: number; supply: bigint; recipient: Address };

export type CreateStatus =
  | { kind: "idle" }
  | { kind: "signing" }
  | { kind: "pending"; hash: `0x${string}` }
  | { kind: "success"; hash: `0x${string}`; token: Address; blockNumber: bigint }
  | { kind: "failed"; hash?: `0x${string}`; message: string };

const FACTORY_ERRORS: Record<string, string> = {
  InvalidName: "The factory rejected the name.",
  InvalidSymbol: "The factory rejected the symbol.",
  InvalidDecimals: "Decimals must be between 0 and 18.",
  InvalidSupply: "Supply must be between 1 and 1,000,000,000 tokens.",
  InvalidRecipient: "Invalid recipient address.",
};

/** createToken → receipt → new token address taken from the TokenCreated event. */
export function useCreateToken() {
  const queryClient = useQueryClient();
  const write = useWriteContract();
  const receipt = useWaitForTransactionReceipt({ hash: write.data, chainId: factoryContract?.chainId });

  const create = useCallback(
    (p: CreateParams) => {
      if (!factoryContract) return;
      write.mutate({
        ...factoryContract,
        functionName: "createToken",
        args: [p.name, p.symbol, p.decimals, p.supply, p.recipient],
      });
    },
    [write],
  );

  let status: CreateStatus = { kind: "idle" };
  if (write.isPending) status = { kind: "signing" };
  else if (write.isError) {
    const msg = describeError(write.error);
    const known = Object.keys(FACTORY_ERRORS).find((k) => msg.includes(k));
    status = { kind: "failed", message: known ? FACTORY_ERRORS[known] : msg };
  } else if (write.data) {
    const hash = write.data;
    if (receipt.isError) status = { kind: "failed", hash, message: describeError(receipt.error) };
    else if (receipt.data?.status === "reverted") status = { kind: "failed", hash, message: "Transaction reverted on-chain." };
    else if (receipt.data?.status === "success") {
      const [ev] = parseEventLogs({ abi: factoryAbi, logs: receipt.data.logs, eventName: "TokenCreated" });
      status = ev
        ? { kind: "success", hash, token: ev.args.token, blockNumber: receipt.data.blockNumber }
        : { kind: "failed", hash, message: "Mined, but no TokenCreated event was found." };
    } else status = { kind: "pending", hash };
  }

  const reset = useCallback(() => {
    write.reset();
    void queryClient.invalidateQueries({ queryKey: ["factory-tokens"] });
  }, [write, queryClient]);

  return { status, create, reset, busy: status.kind === "signing" || status.kind === "pending" };
}
