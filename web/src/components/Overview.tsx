"use client";

import type { TokenInfo } from "@/hooks/useTokenInfo";
import { useTokenBalance } from "@/hooks/useTokenReads";
import { useWalletState } from "@/hooks/useWalletState";
import { addressExplorerUrl, targetChain } from "@/lib/config/chains";
import { useTokenContract } from "@/lib/contracts/token-context";
import { formatTokenAmount } from "@/lib/token/amount";
import { shortAddress } from "@/lib/token/address";

import { AddToWalletButton } from "./AddToWalletButton";
import { Card, CopyButton, Dot, ExternalLink, Skeleton } from "./ui/primitives";

export function Overview({ info }: { info: TokenInfo | undefined }) {
  const { address, connected, wrongNetwork, ready, status } = useWalletState();
  const token = useTokenContract();
  const balance = useTokenBalance(ready ? address : undefined);

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <Card className="relative overflow-hidden p-5 sm:p-7 lg:col-span-3">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-accent/15 blur-3xl" />
        <p className="relative text-[13px] text-ink-3">Your balance</p>
        <div className="relative mt-3 flex items-baseline gap-2" data-testid="balance">
          {!ready ? (
            <span className="text-4xl font-semibold tracking-tight text-ink-3 sm:text-5xl">—</span>
          ) : balance.data === undefined || !info ? (
            <Skeleton className="h-12 w-56" />
          ) : (
            <span className="tabular text-4xl font-semibold tracking-tight sm:text-5xl" title={`${balance.data} base units`}>
              {formatTokenAmount(balance.data, info.decimals, 4)}
            </span>
          )}
          <span className="text-lg font-medium text-ink-3">{info?.symbol ?? "ASDT"}</span>
        </div>
        {ready && info && balance.data !== undefined && (
          <SupplyShare balance={balance.data} supply={info.totalSupply} />
        )}
        <div className="relative mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px]">
          <span className="inline-flex items-center gap-2 text-ink-2" data-testid="connection-status">
            <Dot tone={!connected ? "idle" : wrongNetwork ? "warn" : "ok"} />
            {!connected
              ? status === "reconnecting" || status === "connecting"
                ? "Connecting…"
                : "Wallet not connected"
              : wrongNetwork
                ? "Connected · wrong network"
                : `Connected · ${targetChain.name}`}
          </span>
          {address && (
            <span className="inline-flex items-center gap-1 font-mono text-ink-2" data-testid="wallet-address">
              <span className="hidden sm:inline">{address}</span>
              <span className="sm:hidden">{shortAddress(address, 6)}</span>
              <CopyButton value={address} label="Copy wallet address" />
            </span>
          )}
        </div>
      </Card>

      <Card className="p-5 sm:p-6 lg:col-span-2">
        <p className="text-[13px] text-ink-3">Token</p>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-4 text-sm">
          <Stat label="Name" value={info?.name} />
          <Stat label="Symbol" value={info?.symbol} />
          <Stat
            label="Total supply"
            value={info ? `${formatTokenAmount(info.totalSupply, info.decimals, 2)}` : undefined}
            testId="total-supply"
          />
          <Stat label="Decimals" value={info ? String(info.decimals) : undefined} />
          <div className="col-span-2">
            <dt className="text-xs text-ink-3">Contract</dt>
            <dd className="mt-1 flex items-center gap-1 font-mono text-[13px] text-ink-2">
              {token ? (
                <>
                  {addressExplorerUrl(token.address) ? (
                    <ExternalLink href={addressExplorerUrl(token.address)!}>{shortAddress(token.address, 6)}</ExternalLink>
                  ) : (
                    <span>{shortAddress(token.address, 6)}</span>
                  )}
                  <CopyButton value={token.address} label="Copy contract address" />
                  {info && (
                    <span className="ml-auto font-sans">
                      <AddToWalletButton address={token.address} symbol={info.symbol} decimals={info.decimals} />
                    </span>
                  )}
                </>
              ) : (
                "Not configured"
              )}
            </dd>
          </div>
        </dl>
      </Card>
    </div>
  );
}

/** Share of total supply, computed in basis points with bigint math. */
function SupplyShare({ balance, supply }: { balance: bigint; supply: bigint }) {
  if (supply === 0n) return null;
  const bps = (balance * 10_000n) / supply; // 0..10000
  const pct = `${bps / 100n}.${(bps % 100n).toString().padStart(2, "0")}%`;
  return (
    <div className="relative mt-5 max-w-md">
      <div className="mb-1.5 flex justify-between text-xs text-ink-3">
        <span>Share of supply</span>
        <span className="tabular text-ink-2">{pct}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full rounded-full bg-gradient-to-r from-accent to-[#0f9f68]" style={{ width: `${Number(bps) / 100}%` }} />
      </div>
    </div>
  );
}

function Stat({ label, value, testId }: { label: string; value: string | undefined; testId?: string }) {
  return (
    <div>
      <dt className="text-xs text-ink-3">{label}</dt>
      <dd className="tabular mt-1 truncate text-ink" data-testid={testId}>
        {value ?? <Skeleton className="h-4 w-20" />}
      </dd>
    </div>
  );
}
