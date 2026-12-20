"use client";

import { useState } from "react";
import { zeroAddress } from "viem";

import type { TokenInfo } from "@/hooks/useTokenInfo";
import { useTransferHistory, type TransferItem } from "@/hooks/useTransferHistory";
import { useWalletState } from "@/hooks/useWalletState";
import { txExplorerUrl } from "@/lib/config/chains";
import { describeError } from "@/lib/errors";
import { formatTokenAmount } from "@/lib/token/amount";
import { shortAddress } from "@/lib/token/address";

import { Button, Card, CardHeader, CopyButton, Skeleton, cx } from "./ui/primitives";

export function Activity({ info }: { info: TokenInfo }) {
  const history = useTransferHistory();
  const { address } = useWalletState();
  const [mineOnly, setMineOnly] = useState(false);

  const all = history.data?.pages.flatMap((p) => p.items) ?? [];
  const items = mineOnly && address ? all.filter((t) => t.from === address || t.to === address) : all;
  const scannedFrom = history.data?.pages.at(-1)?.scannedFrom;

  return (
    <Card>
      <CardHeader
        title="Activity"
        description="Recent ASDT Transfer events, read directly from chain logs"
        right={
          address && (
            <div className="flex rounded-lg border border-line bg-canvas p-0.5 text-xs">
              {(["All", "Mine"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setMineOnly(k === "Mine")}
                  aria-pressed={mineOnly === (k === "Mine")}
                  className={cx("rounded-md px-2.5 py-1", mineOnly === (k === "Mine") ? "bg-surface-2 text-ink" : "text-ink-3 hover:text-ink")}
                >
                  {k}
                </button>
              ))}
            </div>
          )
        }
      />

      {history.isError ? (
        <div className="px-5 py-8 text-center text-[13px]">
          <p className="text-bad">Couldn&apos;t load activity</p>
          <p className="mt-1 text-ink-3">{describeError(history.error)}</p>
          <p className="mt-1 text-ink-3">The RPC may limit log queries; try a smaller NEXT_PUBLIC_LOG_BLOCK_RANGE.</p>
          <Button variant="secondary" size="sm" className="mt-4" onClick={() => history.refetch()}>
            Retry
          </Button>
        </div>
      ) : history.isLoading ? (
        <div className="space-y-3 px-5 py-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-5 w-full" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="px-5 py-10 text-center text-[13px] text-ink-3">
          {mineOnly ? "No transfers involving your wallet in the scanned range." : "No transfers found yet."}
        </p>
      ) : (
        <ul className="divide-y divide-line" data-testid="activity-list">
          <li className="hidden grid-cols-[1.2fr_1.2fr_1fr_1fr] gap-4 px-5 py-2.5 text-xs text-ink-3 md:grid">
            <span>From</span>
            <span>To</span>
            <span className="text-right">Amount</span>
            <span className="text-right">Transaction</span>
          </li>
          {items.map((t) => (
            <Row key={t.id} t={t} info={info} me={address} />
          ))}
        </ul>
      )}

      <div className="flex flex-col items-center justify-between gap-2 border-t border-line px-5 py-3 text-xs text-ink-3 sm:flex-row">
        <span className="tabular">
          {scannedFrom !== undefined && `Scanned blocks ${scannedFrom.toString()} → latest`}
          {history.hasNextPage === false && scannedFrom !== undefined && " · complete history"}
        </span>
        {history.hasNextPage && (
          <Button variant="ghost" size="sm" disabled={history.isFetchingNextPage} onClick={() => history.fetchNextPage()}>
            {history.isFetchingNextPage ? "Loading…" : "Load older"}
          </Button>
        )}
      </div>
    </Card>
  );
}

function Party({ addr, me }: { addr: string; me?: string }) {
  if (addr === zeroAddress) return <span className="text-ink-3">Mint</span>;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span className="font-mono text-ink-2" title={addr}>{shortAddress(addr)}</span>
      {addr === me && <span className="rounded bg-accent/15 px-1.5 py-px text-[10px] font-medium text-accent">You</span>}
    </span>
  );
}

function Row({ t, info, me }: { t: TransferItem; info: TokenInfo; me?: string }) {
  const url = txExplorerUrl(t.hash);
  const direction = me && t.to === me && t.from !== me ? "in" : me && t.from === me ? "out" : undefined;
  return (
    <li className="grid grid-cols-2 gap-x-4 gap-y-2 px-5 py-3 text-[13px] md:grid-cols-[1.2fr_1.2fr_1fr_1fr] md:items-center" data-testid="activity-row">
      <div className="flex items-center gap-2 md:block">
        <span className="text-xs text-ink-3 md:hidden">From</span>
        <Party addr={t.from} me={me} />
      </div>
      <div className="flex items-center justify-end gap-2 md:block md:justify-start">
        <span className="text-xs text-ink-3 md:hidden">To</span>
        <Party addr={t.to} me={me} />
      </div>
      <div className={cx("tabular text-left md:text-right", direction === "in" ? "text-ok" : "text-ink")}>
        {direction === "in" ? "+" : direction === "out" ? "−" : ""}
        {formatTokenAmount(t.value, info.decimals, 4)} <span className="text-ink-3">{info.symbol}</span>
      </div>
      <div className="flex items-center justify-end gap-1 font-mono text-xs text-ink-3">
        {url ? (
          <a href={url} target="_blank" rel="noopener noreferrer" className="hover:text-ink hover:underline">
            {shortAddress(t.hash, 6)}
          </a>
        ) : (
          <span title={t.hash}>{shortAddress(t.hash, 6)}</span>
        )}
        <CopyButton value={t.hash} label="Copy transaction hash" />
        <span className="ml-1 hidden text-ink-3 lg:inline">#{t.blockNumber.toString()}</span>
      </div>
    </li>
  );
}

