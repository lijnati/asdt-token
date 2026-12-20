"use client";

import Link from "next/link";

import { targetChain } from "@/lib/config/chains";
import { useWalletState } from "@/hooks/useWalletState";

import { LogoMark, Wordmark } from "./Logo";
import { WalletButton } from "./WalletButton";
import { Dot } from "./ui/primitives";

export function Header({ active }: { active?: "/dashboard" | "/create" | "/build" | "/tokens" }) {
  const pathname = active;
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
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-4 sm:px-6">
        <Link href="/" className="rounded-md focus-visible:outline-2 focus-visible:outline-accent" aria-label="ASDT home">
          <span className="sm:hidden"><LogoMark /></span>
          <span className="hidden sm:inline"><Wordmark /></span>
        </Link>
        <nav className="mr-auto flex min-w-0 items-center gap-0.5 text-[13px] sm:gap-1 sm:text-sm">
          {[["/dashboard", "Dashboard"], ["/create", "Create"], ["/build", "Build"], ["/tokens", "Tokens"]].map(([href, label]) => (
            <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}
              className={pathname === href ? "rounded-lg bg-surface-2 px-2 py-1.5 text-ink sm:px-2.5" : "rounded-lg px-2 py-1.5 text-ink-3 sm:px-2.5 hover:text-ink"}>
              {label}
            </Link>
          ))}
        </nav>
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
