"use client";

import Link from "next/link";

import { targetChain } from "@/lib/config/chains";
import { useWalletState } from "@/hooks/useWalletState";

import { Wordmark } from "./Logo";
import { WalletButton } from "./WalletButton";
import { Dot } from "./ui/primitives";

export function Header() {
  const { connected, wrongNetwork, status } = useWalletState();
  const label = !connected
    ? status === "reconnecting" || status === "connecting"
      ? "Connecting"
      : "Not connected"
    : wrongNetwork
      ? "Wrong network"
      : targetChain.name;

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="rounded-md focus-visible:outline-2 focus-visible:outline-accent" aria-label="ASDT home">
          <Wordmark suffix="Dashboard" />
        </Link>
        <div className="flex items-center gap-2 sm:gap-3">
          <span
            data-testid="network-status"
            className="hidden items-center gap-2 rounded-full border border-line px-2.5 py-1 text-xs text-ink-2 sm:inline-flex"
          >
            <Dot tone={!connected ? "idle" : wrongNetwork ? "warn" : "ok"} />
            {label}
          </span>
          <WalletButton />
        </div>
      </div>
    </header>
  );
}
