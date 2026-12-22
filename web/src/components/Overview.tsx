"use client";

import type { ReactNode } from "react";

import type { TokenInfo } from "@/hooks/useTokenInfo";
import { useTokenBalance } from "@/hooks/useTokenReads";
import { useWalletState } from "@/hooks/useWalletState";
import { addressExplorerUrl, targetChain } from "@/lib/config/chains";
import { useTokenContract } from "@/lib/contracts/token-context";
import { formatTokenAmount } from "@/lib/token/amount";
import { shortAddress } from "@/lib/token/address";

import { AddToWalletButton } from "./AddToWalletButton";
import { TokenCoin } from "./TokenCoin";
import { CopyButton, Dot, ExternalLink, Skeleton } from "./ui/primitives";

/** The sky part of a token's page: which token this is, and how much of it you hold. */
export function BalanceHero({ info, label, title }: { info: TokenInfo | undefined; label: ReactNode; title: string }) {
  const { address, connected, wrongNetwork, ready, status } = useWalletState();
  const token = useTokenContract();
  const balance = useTokenBalance(ready ? address : undefined);
  const joining = status === "reconnecting" || status === "connecting";
  const amount = info && balance.data !== undefined ? formatTokenAmount(balance.data, info.decimals, 4) : undefined;

  return (
    <div className="relative flex min-h-[300px] flex-col justify-between gap-10 sm:min-h-[340px]">
      {token && info && (
        <div className="pointer-events-none absolute -top-3 -right-5 rotate-12 drop-shadow-[0_24px_30px_rgb(12_32_104/0.4)] sm:top-auto sm:right-0 sm:-bottom-16">
          <TokenCoin key={amount} symbol={info.symbol} seed={token.address} pixels={660} className={amount === undefined ? "size-24 sm:size-[250px] lg:size-[340px]" : "coin-flip size-24 sm:size-[250px] lg:size-[340px]"} />
        </div>
      )}
      <div className="relative max-w-[72%] sm:max-w-[62%]">
        <p className="label-mono">{label}</p>
        <h1 className="display mt-3 text-[clamp(26px,2.8vw,38px)] leading-tight break-words">{title}</h1>
      </div>

      <div className="@container relative sm:max-w-[66%]">
        <div data-testid="balance">
          {!ready && !joining ? (
            <p className="display max-w-[11em] text-[clamp(38px,5vw,68px)] leading-[1.08]">
              {wrongNetwork ? "Switch network" : "Connect a wallet"} <span className="text-soft">to see what you hold</span>
            </p>
          ) : (
            <>
              <p className="text-[17px]">Your balance</p>
              {amount === undefined ? (
                <Skeleton className="mt-2 h-24 w-4/5" />
              ) : (
                // sized so that the longest balance still fits on one line
                <p className="tabular display mt-1 leading-[1.05] whitespace-nowrap" style={{ fontSize: `min(128px, calc(100cqw / ${Math.max(5, amount.length) * 0.56}))` }} title={`${balance.data} base units`}>
                  {amount}
                </p>
              )}
              <p className="display text-3xl text-soft">{info?.symbol}</p>
            </>
          )}
        </div>
        {ready && info && balance.data !== undefined && <SupplyShare balance={balance.data} supply={info.totalSupply} />}
        <div className="mt-6 flex flex-wrap items-center gap-2 text-[15px]">
          <span className="inline-flex min-h-10 items-center gap-2.5 rounded-full bg-surface-2 px-4" data-testid="connection-status">
            <Dot tone={!connected ? "idle" : wrongNetwork ? "warn" : "ok"} />
            {!connected ? (joining ? "Connecting…" : "Wallet not connected") : wrongNetwork ? "Connected · wrong network" : `Connected · ${targetChain.name}`}
          </span>
          {address && (
            <span className="inline-flex min-h-10 items-center gap-1 rounded-full bg-surface-2 pr-1.5 pl-4 font-mono text-sm" data-testid="wallet-address">
              <span className="hidden lg:inline">{address}</span>
              <span className="lg:hidden">{shortAddress(address, 6)}</span>
              <CopyButton value={address} label="Copy wallet address" />
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/** Share of total supply, computed in basis points with bigint math. */
function SupplyShare({ balance, supply }: { balance: bigint; supply: bigint }) {
  if (supply === 0n) return null;
  const bps = (balance * 10_000n) / supply; // 0..10000
  const pct = `${bps / 100n}.${(bps % 100n).toString().padStart(2, "0")}%`;
  return (
    <div className="mt-6 max-w-md">
      <div className="h-2 overflow-hidden rounded-full bg-surface-2">
        <div className="h-full rounded-full bg-accent transition-[width] duration-700" style={{ width: `${Number(bps) / 100}%` }} />
      </div>
      <p className="mt-2 text-[15px]"><span className="tabular">{pct}</span> of all there is</p>
    </div>
  );
}

/** The facts of the contract itself. */
export function TokenFacts({ info }: { info: TokenInfo | undefined }) {
  const token = useTokenContract();
  const explorer = token && addressExplorerUrl(token.address);
  return (
    <dl className="grid grid-cols-2 gap-2 rounded-tile bg-surface p-2 lg:grid-cols-[1.5fr_0.8fr_0.8fr_1.9fr]">
      <Fact label="Total supply" className="col-span-2 lg:col-span-1" testId="total-supply">{info && formatTokenAmount(info.totalSupply, info.decimals, 2)}</Fact>
      <Fact label="Symbol">{info?.symbol}</Fact>
      <Fact label="Decimals">{info && String(info.decimals)}</Fact>
      <div className="col-span-2 flex min-h-[116px] flex-col justify-between gap-3 rounded-cell bg-canvas p-4 lg:col-span-1">
        <dt className="text-[15px] text-ink-3">Contract</dt>
        <dd className="flex flex-wrap items-center gap-x-1 gap-y-2 font-mono text-[15px]">
          {token ? (
            <>
              {explorer ? <ExternalLink href={explorer}>{shortAddress(token.address, 6)}</ExternalLink> : <span>{shortAddress(token.address, 6)}</span>}
              <CopyButton value={token.address} label="Copy contract address" />
              {info && <span className="ml-auto"><AddToWalletButton address={token.address} symbol={info.symbol} decimals={info.decimals} /></span>}
            </>
          ) : (
            "Not configured"
          )}
        </dd>
      </div>
    </dl>
  );
}

function Fact({ label, className, testId, children }: { label: string; className?: string; testId?: string; children: ReactNode }) {
  return (
    <div className={`flex min-h-[116px] min-w-0 flex-col justify-between gap-3 rounded-cell bg-canvas p-4 ${className ?? ""}`}>
      <dt className="text-[15px] text-ink-3">{label}</dt>
      <dd className="tabular display truncate text-[32px] leading-none" data-testid={testId}>{children ?? <Skeleton className="h-8 w-20" />}</dd>
    </div>
  );
}
