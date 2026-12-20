"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { getAddress, isAddress, type Address } from "viem";
import { useReadContract } from "wagmi";

import { env } from "@/lib/config/env";
import { useBuildReport } from "@/hooks/useBuildReport";
import { buildRegistryContract, factoryContract } from "@/lib/contracts/asdt";
import { communityTokenAbi } from "@/lib/contracts/community-token-abi";
import { TokenProvider } from "@/lib/contracts/token-context";

import { Dashboard } from "./Dashboard";
import { ReportCard } from "./ReportCard";
import { Card } from "./ui/primitives";

const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

export function CommunityTokenView() {
  const params = useParams<{ address: string }>();
  const raw = params.address ?? "";
  if (!isAddress(raw)) {
    return (
      <Card className="p-6">
        <p className="font-medium">Invalid token address</p>
        <Link href="/tokens" className="mt-2 inline-block text-sm text-accent hover:underline">Browse tokens →</Link>
      </Card>
    );
  }
  return <Inner address={getAddress(raw)} />;
}

function Inner({ address }: { address: Address }) {
  const official = env.tokenAddress && address.toLowerCase() === env.tokenAddress.toLowerCase();
  const isFactory = useReadContract({
    ...factoryContract!,
    functionName: "isFactoryToken",
    args: [address],
    query: { enabled: Boolean(factoryContract) && !official },
  });
  const built = useReadContract({
    ...buildRegistryContract!,
    functionName: "entryOf",
    args: [address],
    query: { enabled: Boolean(buildRegistryContract) && !official },
  });
  const isBuilt = Boolean(built.data && !/^0x0{40}$/i.test(built.data.submitter));
  const creator = useReadContract({
    address, abi: communityTokenAbi, functionName: "creator", chainId: factoryContract?.chainId,
    query: { enabled: isFactory.data === true },
  });

  return (
    <div className="flex flex-col gap-6">
      {official ? (
        <div className="rounded-xl border border-accent/30 bg-accent/10 px-4 py-3 text-sm">This is the official ASDT token. <Link href="/dashboard" className="text-accent underline">Open the ASDT dashboard</Link></div>
      ) : isFactory.data === true ? (
        <div data-testid="community-badge" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-line bg-surface px-4 py-3 text-sm">
          <span className="rounded-full bg-accent/15 px-2 py-0.5 text-xs font-medium text-accent">Community token</span>
          <span className="text-ink-3">Created through the ASDT factory{creator.data ? <> by <span className="font-mono">{short(creator.data)}</span></> : null}. Test token — no monetary value.</span>
        </div>
      ) : isBuilt ? (
        <BuiltBanner address={address} submitter={built.data!.submitter} />
      ) : isFactory.data === false && (built.isSuccess || !buildRegistryContract) ? (
        <div role="alert" data-testid="not-factory-warning" className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          This contract was not created by the ASDT token factory. Treat it with caution.
        </div>
      ) : null}
      <TokenProvider address={address} deployBlock={env.factoryDeployBlock}>
        <Dashboard />
      </TokenProvider>
    </div>
  );
}

function BuiltBanner({ address, submitter }: { address: Address; submitter: Address }) {
  const report = useBuildReport(address);
  return (
    <details data-testid="built-badge" className="group rounded-xl border border-line bg-surface px-4 py-3 text-sm">
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1">
        <span className="rounded-full bg-accent/15 px-2 py-0.5 text-xs font-medium text-accent">Built with AI</span>
        <span className="text-ink-3">
          Written by a team member with an AI agent, submitted by <span className="font-mono">{short(submitter)}</span>.
        </span>
        <span className="ml-auto text-xs text-ink-3">
          {report.data ? (report.data.eligible ? "All checks pass" : "Some checks fail") : "Checking…"} · <span className="group-open:hidden">Show</span><span className="hidden group-open:inline">Hide</span> report
        </span>
      </summary>
      {report.data && <div className="mt-3"><ReportCard items={report.data.items} /></div>}
    </details>
  );
}
