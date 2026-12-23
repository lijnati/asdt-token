"use client";

import { useMemo, useState } from "react";
import { strToU8, zipSync } from "fflate";

import { generateKit, kitRoot } from "@/lib/build/kit";
import { AGENTS, contractName, DEFAULT_SPEC, FEATURE_INFO, needsOwner, validateSpec, type BuildSpec } from "@/lib/build/spec";

import { AgentLogo } from "../AgentLogo";
import { Page, Stage, StageTitle } from "../Stage";
import { TokenCoin } from "../TokenCoin";
import { Button, ButtonLink, Card, CardHeader, cx, Field, segment, segments } from "../ui/primitives";

export function BuildWizard() {
  const [spec, setSpec] = useState<BuildSpec>(DEFAULT_SPEC);
  const [touched, setTouched] = useState(false);
  const [tab, setTab] = useState(0);
  const errors = validateSpec(spec);
  const valid = Object.keys(errors).length === 0;
  const show = (k: keyof typeof errors) => (touched ? errors[k] : undefined);
  const set = (p: Partial<BuildSpec>) => setSpec((s) => ({ ...s, ...p }));

  // Preview with placeholders so the files are readable before the form is complete.
  const preview = useMemo(
    () => generateKit({ ...spec, name: spec.name || "My Token", symbol: spec.symbol || "MYT" }),
    [spec],
  );
  const agent = AGENTS.find((a) => a.id === spec.agent)!;
  const C = contractName(spec.name || "My Token");
  const tabs = [
    { label: agent.file.split("/").pop()!, path: agent.file },
    { label: "SPEC.md", path: "SPEC.md" },
    { label: "Acceptance test", path: `test/${C}.acceptance.ts` },
    { label: "PROMPTS.md", path: "PROMPTS.md" },
  ];

  function download() {
    setTouched(true);
    if (!valid) return;
    const root = kitRoot(spec);
    const files = generateKit(spec);
    const zip = zipSync(Object.fromEntries(Object.entries(files).map(([p, c]) => [`${root}/${p}`, strToU8(c)])));
    const url = URL.createObjectURL(new Blob([zip as BlobPart], { type: "application/zip" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `${root}.zip` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <>
      <Stage active="/build">
        <div key={spec.symbol} aria-hidden className="coin-land absolute top-28 right-[6%] -z-[5] hidden lg:block">
          <TokenCoin symbol={spec.symbol || "?"} seed={spec.symbol || "asdt"} pixels={660} className="size-[230px] rotate-8 drop-shadow-[0_24px_30px_rgb(12_32_104/0.4)]" />
        </div>
        <div className="lg:max-w-[70%]">
          <StageTitle label="Build with AI" title={<>Write your own <span className="whitespace-nowrap">ERC-20</span> with an AI coding agent</>}>
            Design a token, download a starter kit made for Claude Code, Grok Build (formerly Cursor), Antigravity or OpenCode, and build it yourself — with tests, a security review and a Sepolia deployment. Then submit it to earn a “Built with AI” badge.
          </StageTitle>
        </div>
        <div className="mt-10 grid gap-3.5 lg:grid-cols-[1fr_1.1fr]">
          <Card tone="paper">
            <CardHeader title="1 · Design your token" description="Everything here goes into the spec your AI agent builds against." />
            <div className="flex flex-col gap-6 p-5 sm:p-6">
              <fieldset>
                <legend className="mb-2.5 text-[15px] text-ink">AI agent</legend>
                <div className="grid gap-2 min-[375px]:grid-cols-2 md:max-lg:grid-cols-4" role="radiogroup">
                  {AGENTS.map((a) => (
                    <button key={a.id} type="button" role="radio" aria-checked={spec.agent === a.id} onClick={() => set({ agent: a.id })}
                      className={cx("flex min-h-12 items-center gap-2 rounded-cell px-2 text-left text-sm whitespace-nowrap sm:gap-2.5 sm:px-3 sm:text-[15px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                        spec.agent === a.id ? "bg-[#06120d] text-white" : "bg-surface text-ink-2 hover:bg-surface-2 hover:text-ink")}>
                      <AgentLogo id={a.id} />{a.label}
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Name" name="name" placeholder="Robotics Club Token" value={spec.name} maxLength={64}
                  onChange={(e) => set({ name: e.target.value })} error={show("name")} />
                <Field label="Symbol" name="symbol" placeholder="ROBO" value={spec.symbol} maxLength={11}
                  onChange={(e) => set({ symbol: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") })} error={show("symbol")} />
                <Field label="Initial supply" name="initialSupply" inputMode="numeric" value={spec.initialSupply}
                  onChange={(e) => set({ initialSupply: e.target.value.replace(/\D/g, "") })} error={show("initialSupply")} hint="Whole tokens" />
                <Field label="Decimals" name="decimals" inputMode="numeric" value={String(spec.decimals)}
                  onChange={(e) => set({ decimals: Number(e.target.value.replace(/\D/g, "").slice(0, 2) || 0) })} error={show("decimals")} />
              </div>

              <fieldset>
                <legend className="mb-2.5 text-[15px] text-ink">Features</legend>
                <div className="flex flex-col gap-2">
                  {FEATURE_INFO.map((f) => {
                    const on = spec.features[f.key];
                    return (
                      <label key={f.key} className={cx("flex cursor-pointer items-start gap-3.5 rounded-cell px-4 py-3.5 transition-colors",
                        on ? "bg-[#d6f7e8]" : "bg-surface hover:bg-surface-2")}>
                        <input type="checkbox" name={`feature-${f.key}`} className="mt-0.5 size-5 shrink-0 accent-[#0b7048]" checked={on}
                          onChange={(e) => set({ features: { ...spec.features, [f.key]: e.target.checked } })} />
                        <span>
                          <span className="text-base">{f.label}</span>
                          <span className="block text-sm text-ink-3">{f.detail}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
                {spec.features.mintable && (
                  <Field className="mt-3" label="Supply cap" name="cap" inputMode="numeric" value={spec.cap}
                    onChange={(e) => set({ cap: e.target.value.replace(/\D/g, "") })} error={show("cap")} hint="Whole tokens — minting can never exceed this" />
                )}
                <p className="mt-3 text-sm text-ink-3">
                  {needsOwner(spec.features)
                    ? "Owner: your deployer wallet (needed for minting/pausing)."
                    : "No owner — nobody has special powers after deployment."}{" "}
                  Fees, blacklists and upgradeable proxies aren&apos;t offered: they&apos;re common scam patterns and fail the submit checks.
                </p>
              </fieldset>

              <fieldset>
                <legend className="mb-2.5 text-[15px] text-ink">How should the agent work?</legend>
                <div className={segments}>
                  {([["learn", "Teach me as we go"], ["build", "Just build it"]] as const).map(([m, l]) => (
                    <button key={m} type="button" aria-pressed={spec.mode === m} onClick={() => set({ mode: m })}
                      className={segment(spec.mode === m)}>{l}</button>
                  ))}
                </div>
              </fieldset>

              <Button arrow onClick={download} data-testid="download-kit">Download starter kit (.zip)</Button>
              {touched && !valid && <p role="alert" className="-mt-3 text-[15px] text-bad">Fix the highlighted fields first.</p>}
            </div>
          </Card>

          <Card tone="dark" className="flex flex-col">
            <CardHeader title="2 · What your agent receives" description={`${Object.keys(preview).length} files · Hardhat 3 + OpenZeppelin 5`} />
            <div className="mt-4 flex gap-1 overflow-x-auto px-3 pb-3 sm:px-4">
              {tabs.map((t, i) => (
                <button key={t.path} type="button" aria-pressed={tab === i} onClick={() => setTab(i)}
                  className={cx("min-h-10 shrink-0 rounded-full px-4 font-mono text-[13px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white", tab === i ? "bg-white text-[#06120d]" : "text-white/85 hover:bg-white/10")}>{t.label}</button>
              ))}
            </div>
            {/* as tall as the form beside it, and scrolls */}
            <div className="relative min-h-[420px] flex-1 border-t border-white/15">
              <pre data-testid="kit-preview" tabIndex={0} aria-label={tabs[tab].path} className="absolute inset-0 overflow-auto p-5 font-mono text-[13px] leading-relaxed break-words whitespace-pre-wrap text-white/90 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent sm:p-6">
                {preview[tabs[tab].path]}
              </pre>
            </div>
          </Card>
        </div>
      </Stage>

      <Page>
        <section className="pt-16">
          <h2 className="display px-3 text-[clamp(30px,3.6vw,48px)] leading-tight sm:px-0">3 · Build it with {agent.label}</h2>
          <ol className="mt-8 grid gap-2 rounded-tile bg-surface p-2 sm:grid-cols-2 lg:grid-cols-5">
            {[
              ["Unzip & install", "npm install"],
              ["Start your agent", agent.launch],
              ["Follow PROMPTS.md", "Scaffold → test → review"],
              ["Deploy (you run it)", "npm run deploy:sepolia"],
              ["Verify", "npm run verify:sepolia"],
            ].map(([t, cmd], i) => (
              <li key={t} className="flex min-w-0 flex-col rounded-cell bg-canvas p-4 sm:min-h-[168px] sm:last:col-span-2 lg:last:col-span-1">
                <p className="display text-[32px] leading-none text-ink-3">{i + 1}</p>
                <p className="mt-6 text-[17px] sm:mt-auto">{t}</p>
                <code className="mt-1 block font-mono text-[13px] break-words text-ink-3">{cmd}</code>
              </li>
            ))}
          </ol>
          <div className="mt-3.5 flex flex-col items-start gap-6 rounded-tile bg-accent p-6 text-accent-ink sm:p-8 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="display text-[clamp(26px,3vw,38px)] leading-tight">4 · Submit your token</h2>
              <p className="mt-2 max-w-[36em] text-base">We check it on-chain, show a report card, and list it in the gallery with a “Built with AI” badge.</p>
            </div>
            <ButtonLink href="/build/submit" variant="dark">Submit a token</ButtonLink>
          </div>
          <p className="mt-6 max-w-[48em] px-3 text-[15px] sm:px-0 text-ink-3">Never paste a private key or seed phrase into an AI chat. The kit uses Hardhat&apos;s encrypted keystore, and you run the deploy command yourself.</p>
        </section>
      </Page>
    </>
  );
}
