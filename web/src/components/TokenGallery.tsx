"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { formatUnits } from "viem";

import { useFactoryTokens } from "@/hooks/useFactoryTokens";
import { useRegistryTokens } from "@/hooks/useRegistryTokens";
import { useWalletState } from "@/hooks/useWalletState";
import { buildRegistryContract, factoryContract } from "@/lib/contracts/asdt";

import { TokenCoin } from "./TokenCoin";
import { Button, ButtonLink, Card, Notice, segment, segments, Skeleton, Tag } from "./ui/primitives";

const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

export function TokenGallery() {
  const params = useSearchParams();
  const wallet = useWalletState();
  const [mine, setMine] = useState(false);
  const [tab, setTab] = useState<"created" | "built">(params.get("tab") === "built" ? "built" : "created");
  return (
    <div className="flex flex-col gap-3.5 pt-8">
      <div className="flex flex-wrap justify-between gap-2">
        <div role="tablist" aria-label="Kind of token" className={segments}>
          {([["created", "Created in one click"], ["built", "Built with AI"]] as const).map(([k, l]) => (
            <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => setTab(k)} className={segment(tab === k)}>{l}</button>
          ))}
        </div>
        <MineToggle mine={mine} setMine={setMine} disabled={!wallet.connected} />
      </div>
      {tab === "created" ? <CreatedTokens mine={mine} /> : <BuiltTokens mine={mine} />}
    </div>
  );
}

const grid = "grid grid-cols-2 gap-2 sm:gap-3.5 md:grid-cols-3 lg:grid-cols-4";

function Loading() {
  return <div className={grid}>{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-72" />)}</div>;
}

function Failed({ retry }: { retry: () => void }) {
  return <Notice tone="bad" role="alert">Couldn&apos;t load tokens. <button type="button" className="min-h-10 underline underline-offset-4" onClick={retry}>Retry</button></Notice>;
}

function Empty({ children, href, action }: { children: ReactNode; href: string; action: string }) {
  return (
    <Card className="flex flex-col items-center gap-6 px-6 py-20 text-center">
      <p className="display text-3xl">{children}</p>
      <ButtonLink href={href} variant="dark">{action}</ButtonLink>
    </Card>
  );
}

function BuiltTokens({ mine }: { mine: boolean }) {
  const wallet = useWalletState();
  const q = useRegistryTokens();
  if (!buildRegistryContract) return <Card className="p-6 text-base text-ink-3">The build registry isn&apos;t deployed on this network yet.</Card>;
  const all = q.data ?? [];
  const items = mine && wallet.address ? all.filter((t) => t.submitter.toLowerCase() === wallet.address!.toLowerCase()) : all;
  return (
    <div className="flex flex-col gap-3.5">
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <Failed retry={() => q.refetch()} />
      ) : items.length === 0 ? (
        <Empty href="/build" action="Build the first one">No AI-built tokens yet</Empty>
      ) : (
        <ul data-testid="built-list" className={grid}>
          {items.map((t) => (
            <li key={t.token} className="min-w-0">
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
    <div className={segments}>
      {(["All", "Mine"] as const).map((l) => (
        <button key={l} type="button" aria-pressed={(l === "Mine") === mine} onClick={() => setMine(l === "Mine")} disabled={l === "Mine" && disabled} title={l === "Mine" && disabled ? "Connect a wallet first" : undefined} className={segment((l === "Mine") === mine)}>
          {l}
        </button>
      ))}
    </div>
  );
}

function TokenTile({ href, symbol, name, seed, supply, by, badge }: { href: string; symbol: string; name: string; seed: string; supply: number; by: string; badge?: string }) {
  return (
    <Link href={href} className="group relative flex h-full flex-col rounded-tile bg-surface p-4 transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:p-5">
      {badge && <span className="absolute top-3 left-3 z-10"><Tag>{badge}</Tag></span>}
      <TokenCoin symbol={symbol} seed={seed} className="mx-auto my-4 size-24 drop-shadow-[0_14px_16px_rgb(6_18_13/0.22)] transition-transform duration-300 group-hover:-translate-y-1.5 group-hover:-rotate-6 sm:my-6 sm:size-36" />
      <p className="display truncate text-xl sm:text-2xl">{name}</p>
      <p className="truncate font-mono text-sm text-ink-2">{symbol}</p>
      <p className="mt-3 flex flex-wrap justify-between gap-x-3 text-sm text-ink-3 sm:mt-4">
        <span>{supply.toLocaleString("en-US", { notation: "compact" })} supply</span>
        <span className="font-mono text-[13px]">by {short(by)}</span>
      </p>
    </Link>
  );
}

function CreatedTokens({ mine }: { mine: boolean }) {
  const wallet = useWalletState();
  const q = useFactoryTokens();

  if (!factoryContract) {
    return <Card className="p-6 text-base text-ink-3">The token factory isn&apos;t configured on this network yet.</Card>;
  }

  const all = q.data?.pages.flatMap((p) => p.items) ?? [];
  const items = mine && wallet.address ? all.filter((t) => t.creator.toLowerCase() === wallet.address!.toLowerCase()) : all;

  return (
    <div className="flex flex-col gap-3.5">
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <Failed retry={() => q.refetch()} />
      ) : items.length === 0 ? (
        <Empty href="/create" action={mine ? "Create one" : "Create the first one"}>{mine ? "You haven't created any tokens yet" : "No tokens yet"}</Empty>
      ) : (
        <ul data-testid="token-list" className={grid}>
          {items.map((t) => (
            <li key={t.token} className="min-w-0">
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
