"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { getAddress, isAddress, type Address } from "viem";
import { useReadContract } from "wagmi";

import { env } from "@/lib/config/env";
import { useBuildReport } from "@/hooks/useBuildReport";
import { buildRegistryContract, factoryContract } from "@/lib/contracts/asdt";
import { communityTokenAbi } from "@/lib/contracts/community-token-abi";
import { targetChain } from "@/lib/config/chains";
import { TokenProvider } from "@/lib/contracts/token-context";

import { Dashboard } from "./Dashboard";
import { ReportCard } from "./ReportCard";
import { Page, Stage, StageTitle } from "./Stage";
import { ButtonLink, Notice, Tag } from "./ui/primitives";

const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

export function CommunityTokenView() {
  const params = useParams<{ address: string }>();
  const raw = params.address ?? "";
  if (!isAddress(raw)) {
    return (
      <>
        <Stage>
          <StageTitle label="Token" title="Invalid token address">A token address is 0x followed by 40 letters and numbers. Check the link, or find the token in the gallery.</StageTitle>
          <ButtonLink href="/tokens" className="mt-8">Browse tokens</ButtonLink>
        </Stage>
        <Page>{null}</Page>
      </>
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
    <TokenProvider address={address} deployBlock={env.factoryDeployBlock}>
      <Dashboard label={`Live from ${targetChain.name}`}>
        {official ? (
          <Notice tone="info">This is the official ASDT token. <Link href="/dashboard" className="underline underline-offset-4">Open the ASDT dashboard</Link></Notice>
        ) : isFactory.data === true ? (
          <Notice tone="info" data-testid="community-badge" className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Tag>Community token</Tag>
            <span className="text-ink-2">Created through the ASDT factory{creator.data ? <> by <span className="font-mono text-sm">{short(creator.data)}</span></> : null}. Test token — no monetary value.</span>
          </Notice>
        ) : isBuilt ? (
          <BuiltBanner address={address} submitter={built.data!.submitter} />
        ) : isFactory.data === false && (built.isSuccess || !buildRegistryContract) ? (
          <Notice tone="warn" role="alert" data-testid="not-factory-warning">
            This contract was not created by the ASDT token factory. Treat it with caution.
          </Notice>
        ) : null}
      </Dashboard>
    </TokenProvider>
  );
}

function BuiltBanner({ address, submitter }: { address: Address; submitter: Address }) {
  const report = useBuildReport(address);
  return (
    <details data-testid="built-badge" className="group rounded-tile bg-surface text-[15px]">
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-2 rounded-tile px-5 py-4 focus-visible:outline-2 focus-visible:outline-ink">
        <Tag>Built with AI</Tag>
        <span className="text-ink-2">
          Written by a team member with an AI agent, submitted by <span className="font-mono text-sm">{short(submitter)}</span>.
        </span>
        <span className="ml-auto text-ink-2">
          {report.data ? (report.data.eligible ? "All checks pass" : "Some checks fail") : "Checking…"} · <span className="underline underline-offset-4"><span className="group-open:hidden">Show</span><span className="hidden group-open:inline">Hide</span> report</span>
        </span>
      </summary>
      {report.data && <div className="px-2 pb-2"><ReportCard items={report.data.items} /></div>}
    </details>
  );
}
