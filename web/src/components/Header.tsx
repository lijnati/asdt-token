"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

import { targetChain } from "@/lib/config/chains";
import { useWalletState } from "@/hooks/useWalletState";

import { LogoMark } from "./Logo";
import { WalletButton } from "./WalletButton";
import { Dot, cx } from "./ui/primitives";

const SECTIONS = [["/dashboard", "Dashboard"], ["/create", "Create"], ["/build", "Build"], ["/tokens", "Tokens"]] as const;
export type Section = (typeof SECTIONS)[number][0];

function onScroll(notify: () => void) {
  addEventListener("scroll", notify, { passive: true });
  return () => removeEventListener("scroll", notify);
}

/** Lies on the sky at the top of the page, and turns to paper once the page scrolls under it. */
export function Header({ active }: { active?: Section }) {
  const { connected, wrongNetwork, status } = useWalletState();
  const scrolled = useSyncExternalStore(onScroll, () => scrollY > 16, () => false);
  const label = !connected
    ? status === "reconnecting" || status === "connecting"
      ? "Connecting"
      : "Not connected"
    : wrongNetwork
      ? "Wrong network"
      : targetChain.name;

  // No filter or transform here: they would trap the phone's fixed tab bar inside the header.
  return (
    <header
      className={cx(
        "sticky top-0 z-30 -mb-20 h-20 border-b transition-colors duration-200",
        scrolled ? "on-paper border-line bg-canvas" : "on-sky border-transparent",
      )}
    >
      <div className="flex h-full items-center justify-between gap-4 pr-5 pl-7 md:grid md:grid-cols-[1fr_auto_1fr] md:px-8">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2.5 justify-self-start rounded-lg text-2xl tracking-[-0.05em] focus-visible:outline-2 focus-visible:outline-current" aria-label="ASDT home">
          <LogoMark className="size-6" /> ASDT
        </Link>
        <nav
          aria-label="Main"
          className={cx(
            "fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] grid grid-cols-4 gap-1 rounded-full bg-[#06120d] p-1.5 text-white shadow-[0_12px_32px_-8px_rgb(6_18_13/0.5)]",
            "md:static md:flex md:bg-transparent md:p-0 md:text-ink md:shadow-none",
          )}
        >
          {SECTIONS.map(([href, name]) => (
            <Link
              key={href}
              href={href}
              aria-current={active === href ? "page" : undefined}
              className={cx(
                "inline-flex min-h-11 items-center justify-center rounded-full text-sm tracking-[-0.01em] md:label-mono md:px-4",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current",
                active === href ? "bg-white text-[#06120d] md:bg-surface md:text-ink" : "hover:underline hover:underline-offset-6",
              )}
            >
              {name}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-4 justify-self-end">
          <span data-testid="network-status" className="hidden items-center gap-2 text-sm whitespace-nowrap lg:inline-flex">
            <Dot tone={!connected ? "idle" : wrongNetwork ? "warn" : "ok"} />
            {label}
          </span>
          <WalletButton />
        </div>
      </div>
    </header>
  );
}
