"use client";

import Link from "next/link";
import { useState } from "react";
import { erc20Abi, getAddress, isAddress, type Address } from "viem";
import { useReadContract, useWaitForTransactionReceipt, useWriteContract } from "wagmi";

import { useBuildReport } from "@/hooks/useBuildReport";
import { useWalletState } from "@/hooks/useWalletState";
import { matchSpec } from "@/lib/build/checks";
import { targetChain, txExplorerUrl } from "@/lib/config/chains";
import { buildRegistryContract } from "@/lib/contracts/asdt";
import { describeError } from "@/lib/errors";

import { ReportCard } from "../ReportCard";
import { WrongNetworkBanner } from "../StatusBanners";
import { WalletButton } from "../WalletButton";
import { Button, Card, CardHeader, ExternalLink, Field, Skeleton } from "../ui/primitives";

export function SubmitBuild() {
  const [input, setInput] = useState("");
  const [address, setAddress] = useState<Address>();
  const [specFile, setSpecFile] = useState<unknown>();

  if (!buildRegistryContract) {
    return <Card className="p-6 text-sm text-ink-3">The build registry isn&apos;t deployed on {targetChain.name} yet, so submissions are closed.</Card>;
  }

  const inputError = input && !isAddress(input.trim()) ? "Not a valid address" : undefined;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <Card>
        <CardHeader title="Check your token" description={`Paste the contract address you deployed on ${targetChain.name}.`} />
        <div className="flex flex-col gap-5 p-5 sm:p-6">
          <form className="flex flex-col gap-3 sm:flex-row sm:items-start" onSubmit={(e) => {
            e.preventDefault();
            if (isAddress(input.trim())) { setAddress(getAddress(input.trim())); }
          }}>
            <Field className="flex-1" label="Token address" name="token" placeholder="0x…" value={input}
              onChange={(e) => setInput(e.target.value)} error={inputError} />
            <Button type="submit" className="sm:mt-[26px]" disabled={!input || Boolean(inputError)}>Run checks</Button>
          </form>
          {address && <Result key={address} address={address} specFile={specFile} />}
        </div>
      </Card>

      <aside className="flex flex-col gap-4">
        <Card className="p-5">
          <p className="text-sm font-medium">Optional: match your spec</p>
          <p className="mt-1 text-xs text-ink-3">Upload <code className="font-mono">asdt-build.json</code> from your starter kit to compare the deployed token with what you designed.</p>
          <input data-testid="spec-upload" type="file" accept="application/json,.json" className="mt-3 block w-full text-xs text-ink-3 file:mr-3 file:rounded-lg file:border-0 file:bg-surface-2 file:px-3 file:py-1.5 file:text-ink"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try { setSpecFile(JSON.parse(await f.text())); } catch { setSpecFile({}); }
            }} />
        </Card>
        <Card className="p-5 text-xs leading-relaxed text-ink-3">
          <p className="mb-2 text-sm font-medium text-ink">To be listed, a token must</p>
          <ul className="list-disc space-y-1 pl-4">
            <li>behave like a standard ERC-20</li>
            <li>not be an upgradeable proxy</li>
            <li>have no fee, blacklist or transfer-limit functions</li>
            <li>have its source verified on Etherscan</li>
          </ul>
          <p className="mt-3">You also need to hold some of the token to submit it. Checks re-run live on every token page.</p>
        </Card>
      </aside>
    </div>
  );
}

function Result({ address, specFile }: { address: Address; specFile: unknown }) {
  const wallet = useWalletState();
  const report = useBuildReport(address);
  const reg = buildRegistryContract!;
  const registered = useReadContract({ ...reg, functionName: "isRegistered", args: [address] });
  const balance = useReadContract({ address, abi: erc20Abi, functionName: "balanceOf", args: wallet.address ? [wallet.address] : undefined, chainId: reg.chainId, query: { enabled: Boolean(wallet.address) } });
  const write = useWriteContract();
  const receipt = useWaitForTransactionReceipt({ hash: write.data, chainId: reg.chainId });

  if (report.isPending) return <Skeleton className="h-64" />;
  if (report.isError) return <p className="text-sm text-red-300">Couldn&apos;t run checks: {describeError(report.error)}</p>;
  const r = report.data;
  const items = specFile && r.facts ? [...r.items, ...matchSpec(r.facts, specFile)] : r.items;

  const done = registered.data === true || receipt.data?.status === "success";
  const holder = (balance.data ?? 0n) > 0n;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium">{r.facts ? `${r.facts.name} (${r.facts.symbol})` : "Report card"}</p>
        <span data-testid="eligibility" className={r.eligible ? "rounded-full bg-accent/15 px-2.5 py-1 text-xs font-medium text-accent" : "rounded-full bg-red-500/15 px-2.5 py-1 text-xs font-medium text-red-300"}>
          {r.eligible ? "Eligible for listing" : "Not eligible"}
        </span>
      </div>
      <ReportCard items={items} />

      {done ? (
        <div data-testid="submit-success" className="flex flex-col items-start gap-2 rounded-xl border border-accent/30 bg-accent/10 p-4 text-sm">
          <p className="font-medium">Listed in the gallery 🎉</p>
          <div className="flex gap-4">
            <Link href={`/token/${address}`} className="text-accent hover:underline">Open token page →</Link>
            <Link href="/tokens?tab=built" className="text-accent hover:underline">See gallery →</Link>
          </div>
          {write.data && txExplorerUrl(write.data) && <ExternalLink href={txExplorerUrl(write.data)!}>Registration transaction</ExternalLink>}
        </div>
      ) : r.eligible ? (
        !wallet.connected ? (
          <div className="flex items-center gap-3 text-sm text-ink-3"><WalletButton /> Connect the wallet that holds this token</div>
        ) : wallet.wrongNetwork ? (
          <WrongNetworkBanner />
        ) : !holder && balance.isSuccess ? (
          <p className="text-sm text-amber-200">Your connected wallet holds none of this token. Connect the deployer wallet (or any holder) to submit.</p>
        ) : (
          <>
            {write.isError && <p role="alert" className="text-sm text-red-300">{describeError(write.error)}</p>}
            <Button data-testid="register" disabled={write.isPending || receipt.isLoading}
              onClick={() => write.mutate({ ...reg, functionName: "register", args: [address] })}>
              {write.isPending ? "Confirm in wallet…" : receipt.isLoading ? "Registering…" : "Submit to gallery"}
            </Button>
          </>
        )
      ) : (
        <p className="text-sm text-ink-3">Fix the failing checks, redeploy if needed, then run the checks again.</p>
      )}
    </div>
  );
}
