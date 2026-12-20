"use client";

import { targetChain } from "@/lib/config/chains";
import { useWalletState } from "@/hooks/useWalletState";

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
        <div className="flex items-center gap-2.5">
          <Logo />
          <span className="text-sm font-semibold tracking-tight">ASDT</span>
          <span className="hidden text-sm text-ink-3 sm:inline">Dashboard</span>
        </div>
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

function Logo() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
      <rect width="24" height="24" rx="6" fill="#ededef" />
      <path d="M7 16.5 12 6.5l5 10" fill="none" stroke="#09090b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9.2 13h5.6" stroke="#09090b" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
