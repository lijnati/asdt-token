"use client";

import { useEffect, useRef, useState } from "react";
import { useConnect, useConnectors, useDisconnect } from "wagmi";

import { useHasInjectedProvider, useWalletState } from "@/hooks/useWalletState";
import { describeError } from "@/lib/errors";
import { shortAddress } from "@/lib/token/address";

import { Button, CopyButton, Dot } from "./ui/primitives";

export function WalletButton() {
  const { address, status, wrongNetwork } = useWalletState();
  const connectors = useConnectors();
  const connect = useConnect();
  const disconnect = useDisconnect();
  const hasProvider = useHasInjectedProvider();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (status === "connected" && address) {
    return (
      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="menu"
          aria-expanded={open}
          data-testid="wallet-chip"
          className="flex min-h-11 items-center gap-2.5 rounded-full bg-surface pr-3.5 pl-4 font-mono text-sm text-ink hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-current"
        >
          <Dot tone={wrongNetwork ? "warn" : "ok"} />
          {shortAddress(address)}
          <svg viewBox="0 0 16 16" className="size-3 text-ink-3" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="m4 6 4 4 4-4" /></svg>
        </button>
        {open && (
          <div role="menu" className="on-paper absolute right-0 z-20 mt-2 w-72 rounded-[20px] bg-canvas p-2 shadow-[0_18px_48px_-12px_rgb(12_32_104/0.55)]">
            <div className="flex items-center justify-between gap-2 px-3 py-1.5">
              <span className="truncate font-mono text-sm text-ink-2">{address}</span>
              <CopyButton value={address} label="Copy address" />
            </div>
            <button
              role="menuitem"
              type="button"
              onClick={() => {
                setOpen(false);
                disconnect.mutate();
              }}
              className="min-h-11 w-full rounded-xl bg-surface px-3 text-left text-[15px] text-ink hover:bg-surface-2"
            >
              Disconnect
            </button>
          </div>
        )}
      </div>
    );
  }

  if (!hasProvider) {
    return (
      <a
        href="https://metamask.io/download/"
        target="_blank"
        rel="noopener noreferrer"
        className="label-mono inline-flex min-h-11 shrink-0 items-center rounded-full bg-accent px-4 whitespace-nowrap text-accent-ink hover:bg-[#5be5ab]"
      >
        <span className="sm:hidden">Install</span><span className="hidden sm:inline">Install MetaMask</span>
      </a>
    );
  }

  const busy = status === "connecting" || status === "reconnecting" || connect.isPending;
  const connector = connectors[0];

  return (
    <div className="relative flex flex-col items-end">
      <Button
        size="sm"
        disabled={busy || !connector}
        onClick={() => connector && connect.mutate({ connector })}
      >
        {busy ? "Connecting…" : "Connect MetaMask"}
      </Button>
      {connect.isError && (
        <span role="alert" className="on-paper absolute top-full right-0 z-20 mt-2 w-64 rounded-cell bg-[#fde0dd] px-4 py-3 text-sm">
          {describeError(connect.error)}
        </span>
      )}
    </div>
  );
}
