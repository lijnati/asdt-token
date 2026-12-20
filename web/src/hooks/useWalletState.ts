"use client";

import { useSyncExternalStore } from "react";
import { useConnection } from "wagmi";

import { targetChain } from "@/lib/config/chains";

function subscribe() {
  return () => {};
}

/** True once mounted in a browser that exposes an EIP-1193 provider. */
export function useHasInjectedProvider() {
  return useSyncExternalStore(
    subscribe,
    () => typeof window !== "undefined" && "ethereum" in window && Boolean((window as { ethereum?: unknown }).ethereum),
    () => true, // assume present during SSR to avoid flashing the install prompt
  );
}

/** Connection + network state derived once and shared by the UI. */
export function useWalletState() {
  const connection = useConnection();
  const connected = connection.status === "connected";
  const wrongNetwork = connected && connection.chainId !== targetChain.id;
  return {
    address: connection.address,
    status: connection.status,
    connected,
    chainId: connection.chainId,
    wrongNetwork,
    ready: connected && !wrongNetwork,
  };
}
