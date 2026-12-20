"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { formatUnits } from "viem";

import { useFactoryTokens } from "@/hooks/useFactoryTokens";
import { useRegistryTokens } from "@/hooks/useRegistryTokens";
import { useWalletState } from "@/hooks/useWalletState";
import { buildRegistryContract, factoryContract } from "@/lib/contracts/asdt";

import { TokenAvatar } from "./TokenAvatar";
import { Button, Card, cx, Skeleton } from "./ui/primitives";

const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

export function TokenGallery() {
  const params = useSearchParams();
  const [tab, setTab] = useState<"created" | "built">(params.get("tab") === "built" ? "built" : "created");
  return (
    <div className="flex flex-col gap-6">
      <div role="tablist" className="flex gap-6 border-b border-line text-sm">
        {([["created", "Created in one click"], ["built", "Built with AI"]] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={cx("-mb-px border-b-2 pb-3", tab === k ? "border-accent text-ink" : "border-transparent text-ink-3 hover:text-ink")}>{l}</button>
        ))}
      </div>
      {tab === "created" ? <CreatedTokens /> : <BuiltTokens />}
    </div>
  );
}

function BuiltTokens() {
  const wallet = useWalletState();
  const [mine, setMine] = useState(false);
  const q = useRegistryTokens();
  if (!buildRegistryContract) return <Card className="p-6 text-sm text-ink-3">The build registry isn&apos;t deployed on this network yet.</Card>;
  const all = q.data ?? [];
  const items = mine && wallet.address ? all.filter((t) => t.submitter.toLowerCase() === wallet.address!.toLowerCase()) : all;
  return (
    <div className="flex flex-col gap-5">
      <MineToggle mine={mine} setMine={setMine} disabled={!wallet.connected} />
      {q.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-32" />)}</div>
      ) : q.isError ? (
        <Card className="p-6 text-sm text-red-300">Couldn&apos;t load tokens. <button className="underline" onClick={() => q.refetch()}>Retry</button></Card>
      ) : items.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="font-medium">No AI-built tokens yet</p>
          <Link href="/build" className="mt-3 inline-block text-sm text-accent hover:underline">Build the first one →</Link>
        </Card>
      ) : (
        <ul data-testid="built-list" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((t) => (
            <li key={t.token}>
              <TokenTile href={`/token/${t.token}`} symbol={t.symbol} name={t.name} seed={t.token} badge="Built with AI"
                supply={Number(formatUnits(t.totalSupply, t.decimals))} by={t.submitter} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function MineToggle({ mine, setMine, disabled }: { mine: boolean; setMine: (v: boolean) => void; disabled: boolean }) {
  return (
    <div className="inline-flex w-fit rounded-xl border border-line bg-surface p-1 text-sm">
      {(["All", "Mine"] as const).map((l) => (
        <button key={l} onClick={() => setMine(l === "Mine")} disabled={l === "Mine" && disabled}
          className={cx("rounded-lg px-3 py-1.5 disabled:opacity-40", (l === "Mine") === mine ? "bg-surface-2 text-ink" : "text-ink-3 hover:text-ink")}>
          {l}
        </button>
      ))}
    </div>
  );
}

function TokenTile({ href, symbol, name, seed, supply, by, badge }: { href: string; symbol: string; name: string; seed: string; supply: number; by: string; badge?: string }) {
  return (
    <Link href={href} className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-accent">
      <Card className="p-5 transition-colors hover:border-line-strong">
        <div className="flex items-center gap-3">
          <TokenAvatar symbol={symbol} seed={seed} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{name}</p>
            <p className="text-sm text-ink-3">{symbol}</p>
          </div>
          {badge && <span className="shrink-0 rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-medium text-accent">{badge}</span>}
        </div>
        <div className="mt-4 flex justify-between text-xs text-ink-3">
          <span>{supply.toLocaleString("en-US", { notation: "compact" })} supply</span>
          <span className="font-mono">by {short(by)}</span>
        </div>
      </Card>
    </Link>
  );
}

function CreatedTokens() {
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
      <MineToggle mine={mine} setMine={setMine} disabled={!wallet.connected} />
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
              <TokenTile href={`/token/${t.token}`} symbol={t.symbol} name={t.name} seed={t.token}
                supply={Number(formatUnits(t.initialSupply, t.decimals))} by={t.creator} />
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
