"use client";

import type { Address } from "viem";
import { useWatchAsset } from "wagmi";

import { useWalletState } from "@/hooks/useWalletState";

import { Button } from "./ui/primitives";

/** One-click "add this token to MetaMask" (EIP-747 wallet_watchAsset). */
export function AddToWalletButton({ address, symbol, decimals }: { address: Address; symbol: string; decimals: number }) {
  const { connected, wrongNetwork } = useWalletState();
  const watch = useWatchAsset();
  if (!connected) return null;
  return (
    <Button
      size="sm"
      variant="secondary"
      data-testid="add-to-wallet"
      disabled={wrongNetwork || watch.isPending}
      title={wrongNetwork ? "Switch network first" : undefined}
      onClick={() => watch.mutate({ type: "ERC20", options: { address, symbol, decimals } })}
    >
      {watch.isSuccess ? "Added to MetaMask ✓" : watch.isPending ? "Confirm in wallet…" : `Add ${symbol} to MetaMask`}
    </Button>
  );
}
