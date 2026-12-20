"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { strToU8, zipSync } from "fflate";

import { generateKit, kitRoot } from "@/lib/build/kit";
import { AGENTS, contractName, DEFAULT_SPEC, FEATURE_INFO, needsOwner, validateSpec, type BuildSpec } from "@/lib/build/spec";

import { Button, Card, CardHeader, cx, Field } from "../ui/primitives";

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
    <div className="flex flex-col gap-10">
      <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <Card>
          <CardHeader title="1 · Design your token" description="Everything here goes into the spec your AI agent builds against." />
          <div className="flex flex-col gap-6 p-5 sm:p-6">
            <fieldset>
              <legend className="mb-2 text-[13px] font-medium text-ink-2">AI agent</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup">
                {AGENTS.map((a) => (
                  <button key={a.id} type="button" role="radio" aria-checked={spec.agent === a.id} onClick={() => set({ agent: a.id })}
                    className={cx("rounded-xl border px-3 py-2.5 text-sm transition-colors",
                      spec.agent === a.id ? "border-accent/60 bg-accent/10 text-ink" : "border-line-strong text-ink-3 hover:text-ink")}>
                    {a.label}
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
              <legend className="mb-2 text-[13px] font-medium text-ink-2">Features</legend>
              <div className="flex flex-col gap-2">
                {FEATURE_INFO.map((f) => {
                  const on = spec.features[f.key];
                  return (
                    <label key={f.key} className={cx("flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 transition-colors",
                      on ? "border-accent/40 bg-accent/5" : "border-line hover:border-line-strong")}>
                      <input type="checkbox" name={`feature-${f.key}`} className="mt-1 size-4 accent-[#3ddc97]" checked={on}
                        onChange={(e) => set({ features: { ...spec.features, [f.key]: e.target.checked } })} />
                      <span>
                        <span className="text-sm font-medium">{f.label}</span>
                        <span className="block text-xs text-ink-3">{f.detail}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
              {spec.features.mintable && (
                <Field className="mt-3" label="Supply cap" name="cap" inputMode="numeric" value={spec.cap}
                  onChange={(e) => set({ cap: e.target.value.replace(/\D/g, "") })} error={show("cap")} hint="Whole tokens — minting can never exceed this" />
              )}
              <p className="mt-3 text-xs text-ink-3">
                {needsOwner(spec.features)
                  ? "Owner: your deployer wallet (needed for minting/pausing)."
                  : "No owner — nobody has special powers after deployment."}{" "}
                Fees, blacklists and upgradeable proxies aren&apos;t offered: they&apos;re common scam patterns and fail the submit checks.
              </p>
            </fieldset>

            <fieldset>
              <legend className="mb-2 text-[13px] font-medium text-ink-2">How should the agent work?</legend>
              <div className="inline-flex rounded-xl border border-line bg-surface p-1 text-sm">
                {([["learn", "Teach me as we go"], ["build", "Just build it"]] as const).map(([m, l]) => (
                  <button key={m} type="button" aria-pressed={spec.mode === m} onClick={() => set({ mode: m })}
                    className={cx("rounded-lg px-3 py-1.5", spec.mode === m ? "bg-surface-2 text-ink" : "text-ink-3 hover:text-ink")}>{l}</button>
                ))}
              </div>
            </fieldset>

            <Button onClick={download} data-testid="download-kit">Download starter kit (.zip)</Button>
            {touched && !valid && <p role="alert" className="-mt-3 text-sm text-red-300">Fix the highlighted fields first.</p>}
          </div>
        </Card>

        <Card className="flex min-w-0 flex-col">
          <CardHeader title="2 · What your agent receives" description={`${Object.keys(preview).length} files · Hardhat 3 + OpenZeppelin 5`} />
          <div className="flex gap-1 overflow-x-auto border-b border-line px-3 pt-2 text-[13px]">
            {tabs.map((t, i) => (
              <button key={t.path} onClick={() => setTab(i)}
                className={cx("shrink-0 rounded-t-lg px-3 py-2", tab === i ? "bg-surface-2 text-ink" : "text-ink-3 hover:text-ink")}>{t.label}</button>
            ))}
          </div>
          <pre data-testid="kit-preview" className="max-h-[560px] min-h-[320px] flex-1 overflow-auto whitespace-pre-wrap break-words p-5 font-mono text-[12px] leading-relaxed text-ink-2">
            {preview[tabs[tab].path]}
          </pre>
        </Card>
      </div>

      <section>
        <h2 className="text-lg font-semibold tracking-tight">3 · Build it with {agent.label}</h2>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            ["Unzip & install", "npm install"],
            ["Start your agent", agent.launch],
            ["Follow PROMPTS.md", "Scaffold → test → review"],
            ["Deploy (you run it)", "npm run deploy:sepolia"],
            ["Verify", "npm run verify:sepolia"],
          ].map(([t, cmd], i) => (
            <li key={t} className="rounded-2xl border border-line bg-surface p-4">
              <p className="text-xs text-accent">Step {i + 1}</p>
              <p className="mt-1 text-sm font-medium">{t}</p>
              <code className="mt-2 block truncate font-mono text-xs text-ink-3" title={cmd}>{cmd}</code>
            </li>
          ))}
        </ol>
        <div className="mt-6 flex flex-col items-start gap-3 rounded-2xl border border-accent/30 bg-accent/5 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-medium">4 · Submit your token</p>
            <p className="text-sm text-ink-3">We check it on-chain, show a report card, and list it in the gallery with a “Built with AI” badge.</p>
          </div>
          <Link href="/build/submit" className="inline-flex h-11 shrink-0 items-center rounded-xl bg-ink px-5 text-sm font-medium text-canvas hover:bg-white">Submit a token</Link>
        </div>
        <p className="mt-4 text-xs text-ink-3">Never paste a private key or seed phrase into an AI chat. The kit uses Hardhat&apos;s encrypted keystore, and you run the deploy command yourself.</p>
      </section>
    </div>
  );
}
