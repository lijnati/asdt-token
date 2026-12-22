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
import { TokenCoin } from "../TokenCoin";
import { WalletButton } from "../WalletButton";
import { Page, Stage, StageTitle } from "../Stage";
import { Button, ButtonLink, Card, ExternalLink, Field, Notice, Skeleton, Tag } from "../ui/primitives";

export function SubmitBuild() {
  const [input, setInput] = useState("");
  const [address, setAddress] = useState<Address>();
  const [specFile, setSpecFile] = useState<unknown>();

  // the same query as the report card below: the "?" becomes the token once it is known
  const symbol = useBuildReport(address).data?.facts?.symbol;
  const inputError = input && !isAddress(input.trim()) ? "Not a valid address" : undefined;

  return (
    <>
      <Stage active="/build">
        <StageTitle label={<Link href="/build" className="-my-3.5 inline-flex min-h-11 items-center underline-offset-6 hover:underline">← Build with AI</Link>} title="Submit your token">
          We read your contract on-chain, check it against the platform rules, and list it in the gallery if it passes.
        </StageTitle>
        <div key={symbol} aria-hidden className="coin-land absolute top-32 right-[6%] -z-[5] hidden lg:block">
          <TokenCoin symbol={symbol ?? "?"} seed={(symbol && address) || "asdt"} pixels={660} className="size-[250px] rotate-8 drop-shadow-[0_24px_30px_rgb(12_32_104/0.4)]" />
        </div>
        <Card tone="paper" className="mt-8 max-w-[760px] p-5 sm:p-6">
          {buildRegistryContract ? (
            <form className="flex flex-col gap-3 sm:flex-row sm:items-start" onSubmit={(e) => {
              e.preventDefault();
              if (isAddress(input.trim())) { setAddress(getAddress(input.trim())); }
            }}>
              <Field className="min-w-0 flex-1" label="Token address" hint={`on ${targetChain.name}`} name="token" placeholder="0x…" value={input}
                onChange={(e) => setInput(e.target.value)} error={inputError} />
              <Button type="submit" arrow className="sm:mt-[31px]" disabled={!input || Boolean(inputError)}>Run checks</Button>
            </form>
          ) : (
            <p className="text-base">The build registry isn&apos;t deployed on {targetChain.name} yet, so submissions are closed.</p>
          )}
        </Card>
      </Stage>

      <Page>
        <div className="grid items-start gap-3.5 lg:grid-cols-[1.6fr_1fr]">
          <Card className="p-5 sm:p-6">
            {address ? (
              <Result key={address} address={address} specFile={specFile} />
            ) : (
              <>
                <h2 className="display text-2xl">To be listed, a token must</h2>
                <ul className="mt-5 divide-y divide-line rounded-cell bg-canvas text-[17px]">
                  {["behave like a standard ERC-20", "not be an upgradeable proxy", "have no fee, blacklist or transfer-limit functions", "have its source verified on Etherscan"].map((rule) => (
                    <li key={rule} className="px-4 py-4">{rule}</li>
                  ))}
                </ul>
              </>
            )}
          </Card>
          <aside className="flex flex-col gap-3.5">
            <Card className="p-5 sm:p-6">
              <label htmlFor="spec-file" className="display block text-2xl">Optional: match your spec</label>
              <p className="mt-2 text-[15px] text-ink-3">Upload <code className="font-mono text-sm text-ink-2">asdt-build.json</code> from your starter kit to compare the deployed token with what you designed.</p>
              <input id="spec-file" data-testid="spec-upload" type="file" accept="application/json,.json" className="mt-4 block w-full rounded-full text-sm text-ink-3 file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-full file:border-0 file:bg-[#06120d] file:px-5 file:text-white"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try { setSpecFile(JSON.parse(await f.text())); } catch { setSpecFile({}); }
                }} />
            </Card>
            <p className="px-5 text-[15px] text-ink-3 sm:px-6">You also need to hold some of the token to submit it. Checks re-run live on every token page.</p>
          </aside>
        </div>
      </Page>
    </>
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
  if (report.isError) return <Notice tone="bad" role="alert">Couldn&apos;t run checks: {describeError(report.error)}</Notice>;
  const r = report.data;
  const items = specFile && r.facts ? [...r.items, ...matchSpec(r.facts, specFile)] : r.items;

  const done = registered.data === true || receipt.data?.status === "success";
  const holder = (balance.data ?? 0n) > 0n;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="display min-w-0 text-2xl break-words">{r.facts ? `${r.facts.name} (${r.facts.symbol})` : "Report card"}</h2>
        <Tag data-testid="eligibility" tone={r.eligible ? "ok" : "bad"}>{r.eligible ? "Eligible for listing" : "Not eligible"}</Tag>
      </div>
      <ReportCard items={items} />

      {done ? (
        <div data-testid="submit-success" className="flex flex-col items-start gap-4 rounded-cell bg-accent p-5 text-accent-ink">
          <p className="display text-2xl">Listed in the gallery 🎉</p>
          <div className="flex flex-wrap gap-2">
            <ButtonLink href={`/token/${address}`} variant="dark">Open token page</ButtonLink>
            <ButtonLink href="/tokens?tab=built" arrow={false} variant="ghost">See gallery</ButtonLink>
          </div>
          {write.data && txExplorerUrl(write.data) && <ExternalLink href={txExplorerUrl(write.data)!}>Registration transaction</ExternalLink>}
        </div>
      ) : r.eligible ? (
        !wallet.connected ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-base text-ink-3"><WalletButton /> Connect the wallet that holds this token</div>
        ) : wallet.wrongNetwork ? (
          <WrongNetworkBanner />
        ) : !holder && balance.isSuccess ? (
          <Notice tone="warn">Your connected wallet holds none of this token. Connect the deployer wallet (or any holder) to submit.</Notice>
        ) : (
          <>
            {write.isError && <Notice tone="bad" role="alert">{describeError(write.error)}</Notice>}
            <Button data-testid="register" arrow disabled={write.isPending || receipt.isLoading}
              onClick={() => write.mutate({ ...reg, functionName: "register", args: [address] })}>
              {write.isPending ? "Confirm in wallet…" : receipt.isLoading ? "Registering…" : "Submit to gallery"}
            </Button>
          </>
        )
      ) : (
        <p className="text-base text-ink-3">Fix the failing checks, redeploy if needed, then run the checks again.</p>
      )}
    </div>
  );
}
