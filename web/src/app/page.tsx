import Link from "next/link";

import { LogoMark, Wordmark } from "@/components/Logo";
import { SiteFooter } from "@/components/SiteFooter";
import { CopyButton } from "@/components/ui/primitives";
import { addressExplorerUrl, targetChain } from "@/lib/config/chains";
import { env } from "@/lib/config/env";
import { shortAddress } from "@/lib/token/address";

const FACTS = [
  { label: "Total supply", value: "100,000", note: "Fixed forever" },
  { label: "Standard", value: "ERC-20", note: "OpenZeppelin 5" },
  { label: "Decimals", value: "18", note: "Full precision" },
  { label: "Network", value: targetChain.name, note: `Chain ${targetChain.id}` },
];

const FEATURES = [
  { title: "Send", body: "Transfer ASDT to any address. Inputs are validated (including EIP-55 checksums) before your wallet ever prompts.", icon: "M4 12h13m0 0-5-5m5 5-5 5" },
  { title: "Approve", body: "Grant or revoke spending allowances, and inspect the allowance of any owner and spender pair.", icon: "M5 12.5 9.5 17 19 7.5" },
  { title: "Activity", body: "Every Transfer event, read straight from chain logs, with Etherscan links for each transaction.", icon: "M4 17l5-5 4 4 7-8" },
  { title: "Fixed supply", body: "100,000 ASDT minted once at deployment. No owner, no admin and no mint function, guaranteed by the contract code.", icon: "M12 4l7 3v5c0 4-3 7-7 8-4-1-7-4-7-8V7l7-3Z" },
];

const STEPS = [
  { n: "01", title: "Install MetaMask", body: "Add the MetaMask extension to your browser and create a wallet." },
  { n: "02", title: `Switch to ${targetChain.name}`, body: "The dashboard detects your network and offers a one-click switch." },
  { n: "03", title: "Use ASDT", body: "Ask the CSEC-ASTU team for test ASDT, then send, approve and explore." },
];

export default function Landing() {
  const explorer = env.tokenAddress ? addressExplorerUrl(env.tokenAddress) : undefined;
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line/60 bg-canvas/70 backdrop-blur-md">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="ASDT home"><Wordmark /></Link>
          <div className="flex items-center gap-1 sm:gap-2">
            <a href="#features" className="hidden rounded-lg px-3 py-2 text-sm text-ink-2 hover:text-ink sm:block">Features</a>
            <a href="#token" className="hidden rounded-lg px-3 py-2 text-sm text-ink-2 hover:text-ink sm:block">Token</a>
            <a href="#create" className="hidden rounded-lg px-3 py-2 text-sm text-ink-2 hover:text-ink sm:block">Create</a>
            <Link href="/dashboard" className="ml-2 inline-flex h-9 items-center rounded-xl bg-ink px-4 text-[13px] font-medium text-canvas hover:bg-white">
              Launch app
            </Link>
          </div>
        </nav>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.035)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
          <div aria-hidden className="pointer-events-none absolute left-1/2 top-[-180px] h-[420px] w-[820px] -translate-x-1/2 rounded-full bg-accent/20 blur-[120px]" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-16 sm:px-6 sm:pt-24 lg:grid-cols-[1.1fr_1fr] lg:pb-28">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-surface/80 px-3 py-1 text-xs text-ink-2">
                <span className="size-1.5 rounded-full bg-ok shadow-[0_0_8px] shadow-ok/70" />
                Live on {targetChain.name}
              </span>
              <h1 className="mt-6 text-[40px] font-semibold leading-[1.05] tracking-[-0.035em] sm:text-6xl">
                The student token
                <br />
                <span className="bg-gradient-to-r from-white via-[#b8f5d8] to-accent bg-clip-text text-transparent">for ASTU builders.</span>
              </h1>
              <p className="mt-6 max-w-lg text-[15px] leading-relaxed text-ink-2 sm:text-base">
                ASDT is an educational ERC-20 by the CSEC-ASTU Blockchain Team. It&apos;s a hands-on way to learn how wallets, transfers, approvals and on-chain events actually work.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <Link href="/dashboard" className="inline-flex h-12 items-center gap-2 rounded-xl bg-ink px-6 text-sm font-medium text-canvas transition hover:bg-white">
                  Open dashboard
                  <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 8h10m0 0L9 4m4 4-4 4" /></svg>
                </Link>
                {explorer && (
                  <a href={explorer} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center rounded-xl border border-line-strong bg-surface/60 px-6 text-sm font-medium text-ink hover:border-ink-3">
                    View on Etherscan
                  </a>
                )}
              </div>
            </div>
            <HeroPreview />
          </div>
        </section>

        {/* Facts */}
        <section id="token" className="border-y border-line bg-surface/40">
          <div className="mx-auto grid max-w-6xl grid-cols-2 px-4 sm:px-6 lg:grid-cols-4">
            {FACTS.map((f, i) => (
              <div key={f.label} className={`px-2 py-8 sm:px-6 ${i % 2 ? "border-l border-line" : ""} ${i === 2 ? "border-line lg:border-l" : ""}`}>
                <p className="text-xs uppercase tracking-[0.12em] text-ink-3">{f.label}</p>
                <p className="tabular mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{f.value}</p>
                <p className="mt-1 text-xs text-ink-3">{f.note}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
          <div className="max-w-xl">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-accent">Dashboard</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Everything an ERC-20 does, made visible.</h2>
            <p className="mt-4 text-ink-2">Every number comes straight from the chain. No backend, no database: just your wallet and the contract.</p>
          </div>
          <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2">
            {FEATURES.map((f) => (
              <div key={f.title} className="group bg-surface p-7 transition-colors hover:bg-surface-2/70">
                <div className="flex size-10 items-center justify-center rounded-xl border border-line-strong bg-canvas text-accent">
                  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={f.icon} /></svg>
                </div>
                <h3 className="mt-5 font-medium">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-3">{f.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Get started */}
        <section id="create" className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
          <div className="grid items-center gap-8 rounded-3xl border border-line bg-surface p-8 sm:p-12 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-accent">Token studio</p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">Create your own token</h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-3">
                Launch a fixed-supply ERC-20 in one transaction — no code, no fee beyond gas. Or go further: design a token, get a starter kit for Claude Code, Cursor, Antigravity or OpenCode, and build it yourself with an AI agent.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/create" className="inline-flex h-11 items-center rounded-xl bg-ink px-5 text-sm font-medium text-canvas hover:bg-white">Create a token</Link>
                <Link href="/build" className="inline-flex h-11 items-center rounded-xl border border-line-strong px-5 text-sm font-medium hover:border-ink-3">Build with AI</Link>
                <Link href="/tokens" className="inline-flex h-11 items-center rounded-xl px-3 text-sm font-medium text-ink-3 hover:text-ink">Browse tokens →</Link>
              </div>
            </div>
            <ul className="grid gap-3 text-sm text-ink-2">
              {["Name, symbol, decimals & supply", "Whole supply minted to you — no mint function", "Shows up in the community gallery", "Full dashboard for every token"].map((t) => (
                <li key={t} className="flex items-center gap-3 rounded-xl border border-line bg-surface-2 px-4 py-3"><span className="size-1.5 rounded-full bg-accent" />{t}</li>
              ))}
            </ul>
          </div>
        </section>

        <section id="start" className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
          <div className="grid gap-4 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.n} className="rounded-2xl border border-line bg-surface/60 p-6">
                <span className="font-mono text-xs text-accent">{s.n}</span>
                <h3 className="mt-3 font-medium">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-3">{s.body}</p>
              </div>
            ))}
          </div>

          {/* Contract + CTA */}
          <div className="relative mt-4 overflow-hidden rounded-2xl border border-line bg-surface p-8 sm:p-10">
            <div aria-hidden className="pointer-events-none absolute -bottom-32 -right-20 size-80 rounded-full bg-accent/15 blur-3xl" />
            <div className="relative flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
              <div className="flex min-w-0 items-start gap-4">
                <LogoMark className="size-12 shrink-0" />
                <div className="min-w-0">
                  <h2 className="text-xl font-semibold tracking-tight">ASTU Students Token</h2>
                  {env.tokenAddress && (
                    <p className="mt-1.5 flex items-center gap-1 font-mono text-[13px] text-ink-3">
                      <span className="hidden sm:inline">{env.tokenAddress}</span>
                      <span className="sm:hidden">{shortAddress(env.tokenAddress, 6)}</span>
                      <CopyButton value={env.tokenAddress} label="Copy contract address" />
                    </p>
                  )}
                </div>
              </div>
              <Link href="/dashboard" className="inline-flex h-12 shrink-0 items-center justify-center rounded-xl bg-ink px-6 text-sm font-medium text-canvas hover:bg-white">
                Launch app
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

/** Static, decorative preview of the dashboard (not live data). */
function HeroPreview() {
  const rows = [
    ["0x7099…79C8", "+1,500"],
    ["0x3C44…93BC", "−820.25"],
    ["0x90F7…b906", "+42"],
  ];
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-md lg:max-w-none">
      <div className="absolute -inset-6 rounded-[32px] bg-gradient-to-br from-accent/25 via-transparent to-transparent blur-2xl" />
      <div className="relative rounded-3xl border border-line-strong bg-surface/90 p-2 shadow-2xl shadow-black/60 backdrop-blur">
        <div className="rounded-[20px] border border-line bg-canvas p-6">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-xs text-ink-3"><LogoMark className="size-5" /> Balance</span>
            <span className="rounded-full border border-line px-2 py-0.5 text-[10px] text-ink-3">{targetChain.name}</span>
          </div>
          <p className="tabular mt-4 text-4xl font-semibold tracking-tight">
            2,481.75 <span className="text-lg font-medium text-ink-3">ASDT</span>
          </p>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-surface-2">
            <div className="h-full w-[24%] rounded-full bg-gradient-to-r from-accent to-[#0f9f68]" />
          </div>
          <div className="mt-6 grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-ink py-2.5 text-center text-xs font-medium text-canvas">Send</div>
            <div className="rounded-xl border border-line-strong py-2.5 text-center text-xs font-medium text-ink">Approve</div>
          </div>
        </div>
        <div className="mt-2 divide-y divide-line rounded-[20px] border border-line bg-canvas px-5">
          {rows.map(([a, v]) => (
            <div key={a} className="flex items-center justify-between py-3 text-xs">
              <span className="font-mono text-ink-3">{a}</span>
              <span className={`tabular font-medium ${v.startsWith("+") ? "text-ok" : "text-ink-2"}`}>{v} ASDT</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
