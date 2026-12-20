"use client";

import Link from "next/link";
import { useState } from "react";
import { formatUnits } from "viem";

import { useFactoryTokens } from "@/hooks/useFactoryTokens";
import { useWalletState } from "@/hooks/useWalletState";
import { factoryContract } from "@/lib/contracts/asdt";

import { TokenAvatar } from "./TokenAvatar";
import { Button, Card, cx, Skeleton } from "./ui/primitives";

const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

export function TokenGallery() {
  const wallet = useWalletState();
  const [mine, setMine] = useState(false);
  const q = useFactoryTokens();

  if (!factoryContract) {
    return <Card className="p-6 text-sm text-ink-3">The token factory isn&apos;t configured on this network yet.</Card>;
  }

  const all = q.data?.pages.flatMap((p) => p.items) ?? [];
  const items = mine && wallet.address ? all.filter((t) => t.creator.toLowerCase() === wallet.address!.toLowerCase()) : all;

  return (
    <div className="flex flex-col gap-5">
      <div className="inline-flex w-fit rounded-xl border border-line bg-surface p-1 text-sm">
        {(["All", "Mine"] as const).map((l) => (
          <button key={l} onClick={() => setMine(l === "Mine")} disabled={l === "Mine" && !wallet.connected}
            className={cx("rounded-lg px-3 py-1.5 disabled:opacity-40", (l === "Mine") === mine ? "bg-surface-2 text-ink" : "text-ink-3 hover:text-ink")}>
            {l}
          </button>
        ))}
      </div>
      {q.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-32" />)}</div>
      ) : q.isError ? (
        <Card className="p-6 text-sm text-red-300">Couldn&apos;t load tokens. <button className="underline" onClick={() => q.refetch()}>Retry</button></Card>
      ) : items.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="font-medium">{mine ? "You haven't created any tokens yet" : "No tokens yet"}</p>
          <Link href="/create" className="mt-3 inline-block text-sm text-accent hover:underline">Create the first one →</Link>
        </Card>
      ) : (
        <ul data-testid="token-list" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((t) => (
            <li key={t.token}>
              <Link href={`/token/${t.token}`} className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-accent">
                <Card className="p-5 transition-colors hover:border-line-strong">
                  <div className="flex items-center gap-3">
                    <TokenAvatar symbol={t.symbol} seed={t.token} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{t.name}</p>
                      <p className="text-sm text-ink-3">{t.symbol}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex justify-between text-xs text-ink-3">
                    <span>{Number(formatUnits(t.initialSupply, t.decimals)).toLocaleString("en-US", { notation: "compact" })} supply</span>
                    <span className="font-mono">by {short(t.creator)}</span>
                  </div>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {q.hasNextPage && (
        <Button variant="secondary" className="self-center" disabled={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>
          {q.isFetchingNextPage ? "Loading…" : "Load older"}
        </Button>
      )}
    </div>
  );
}
