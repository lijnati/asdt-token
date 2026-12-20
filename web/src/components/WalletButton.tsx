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
          className="flex h-9 items-center gap-2 rounded-lg border border-line-strong bg-surface-2 pl-3 pr-2.5 font-mono text-[13px] text-ink hover:border-ink-3"
        >
          <Dot tone={wrongNetwork ? "warn" : "ok"} />
          {shortAddress(address)}
          <svg viewBox="0 0 16 16" className="size-3 text-ink-3" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="m4 6 4 4 4-4" /></svg>
        </button>
        {open && (
          <div role="menu" className="absolute right-0 z-20 mt-2 w-64 rounded-xl border border-line-strong bg-surface-2 p-1.5 shadow-2xl shadow-black/50">
            <div className="flex items-center justify-between gap-2 px-2.5 py-2">
              <span className="truncate font-mono text-xs text-ink-2">{address}</span>
              <CopyButton value={address} label="Copy address" />
            </div>
            <div className="my-1 h-px bg-line" />
            <button
              role="menuitem"
              type="button"
              onClick={() => {
                setOpen(false);
                disconnect.mutate();
              }}
              className="w-full rounded-lg px-2.5 py-2 text-left text-[13px] text-ink-2 hover:bg-surface hover:text-ink"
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
        className="inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-lg bg-ink px-3.5 text-[13px] font-medium text-canvas hover:bg-white"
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
        className="h-9 px-3.5"
        disabled={busy || !connector}
        onClick={() => connector && connect.mutate({ connector })}
      >
        {busy ? "Connecting…" : "Connect MetaMask"}
      </Button>
      {connect.isError && (
        <span role="alert" className="absolute top-14 max-w-64 text-right text-xs text-bad">
          {describeError(connect.error)}
        </span>
      )}
    </div>
  );
}
