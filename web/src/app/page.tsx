import type { Metadata, Viewport } from "next";
import Link from "next/link";

import { AgentKit } from "@/components/landing/AgentKit";
import { AllowanceDemo } from "@/components/landing/AllowanceDemo";
import { LandingNav } from "@/components/landing/LandingNav";
import { NameYours } from "@/components/landing/NameYours";
import { ScamLab } from "@/components/landing/ScamLab";
import { SendDemo } from "@/components/landing/SendDemo";
import { SupplyDots } from "@/components/landing/SupplyDots";
import { TokenArc } from "@/components/landing/TokenArc";
import { Pic, Pill, World } from "@/components/landing/bits";
import { LogoMark } from "@/components/Logo";
import { CopyButton } from "@/components/ui/primitives";
import { generateKit } from "@/lib/build/kit";
import { AGENTS, DEFAULT_SPEC } from "@/lib/build/spec";
import { addressExplorerUrl } from "@/lib/config/chains";
import { env } from "@/lib/config/env";
import { FIRST_TOKENS } from "@/lib/landing/first-tokens";
import { shortAddress } from "@/lib/token/address";
import { RULES } from "@/lib/token/create-rules";

import "@/components/landing/landing.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://asdt-token-web.vercel.app"),
  title: "ASDT: make a token of your own",
  description: "Make a real ERC-20 token on a test network in one transaction. A learning project by the CSEC-ASTU Blockchain Team.",
  openGraph: {
    title: "Stop reading about tokens. Make one.",
    description: "A real ERC-20 on a test network, in one transaction. By the CSEC-ASTU Blockchain Team.",
    url: "/",
    type: "website",
    images: [{ url: "/landing/og.jpg", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#1a55c9", colorScheme: "light" };

const FACTS = ["ERC-20 standard", "Sepolia test network", "OpenZeppelin 5", "No platform fee", "No owner", "No mint button", "Works with MetaMask", "Open to anyone"];
const STRIP_COPIES = 4; // the strip slides by half its width, so it needs an even number, wider than the screen

const FIELDS = [
  ["Name", `up to ${RULES.maxNameBytes} characters`],
  ["Symbol", `${RULES.minSymbol} to ${RULES.maxSymbol}, A–Z and 0–9`],
  ["Supply", `up to ${RULES.maxWholeSupply.toLocaleString("en-US")}`],
  ["Decimals", `0 to ${RULES.maxDecimals}`],
];

const KITS = AGENTS.map(({ id, label, file }) => ({ id, label, file, count: Object.keys(generateKit({ ...DEFAULT_SPEC, agent: id })).length }));

const FRIENDS = [
  { name: "wawi", style: { width: 170, left: "9%", bottom: "17%", rotate: "-14deg" }, blur: 0 },
  { name: "lc", style: { width: 120, left: "80%", bottom: "39%", rotate: "16deg" }, blur: 1 },
  { name: "ynwa", style: { width: 210, left: "76%", bottom: "3%", rotate: "-8deg" }, blur: 0 },
  { name: "csec", style: { width: 96, left: "21%", bottom: "47%", rotate: "12deg" }, blur: 2 },
  { name: "asdt", style: { width: 230, left: "-5%", bottom: "-9%", rotate: "18deg" }, blur: 3 },
];

export default function Landing() {
  const explorer = env.tokenAddress ? addressExplorerUrl(env.tokenAddress) : undefined;
  return (
    <div className="landing">
      <header className="stage hero">
        <World name="world" eager />
        <LandingNav />
        <div className="say">
          <h1>Stop reading about tokens. <span className="soft line">Make one</span></h1>
          <p className="lede">Name it, choose how many exist, sign once. It lives on Ethereum’s Sepolia test network, so nothing here costs real money.</p>
          <div className="acts">
            <a className="pill quiet mono" href="#practice">Practice first</a>
            <Pill href="/create">Create a token</Pill>
          </div>
        </div>
        <TokenArc tokens={FIRST_TOKENS} />
      </header>

      <main>
        <div className="strip">
          <ul aria-label="Facts">
            {Array.from({ length: STRIP_COPIES }, (_, c) => FACTS.map((f) => <li key={`${c}-${f}`} aria-hidden={c > 0 || undefined}>{f}</li>))}
          </ul>
        </div>

        <section className="band center state" id="practice">
          <div className="wrap">
            <p className="label mono">Learn by doing</p>
            <h2>
              Practice on <Pic name="asdt" size={1100} className="token-chip" /> ASDT, our student token.{" "}
              <span className="soft">Then make <Pic name="lc" className="token-chip" /><Pic name="csec" className="token-chip" /> one with your own name on it</span>
            </h2>
            <p className="lede">Wallets, transfers and approvals make sense once you have done them yourself. Every number in the dashboard is read straight from the chain.</p>
            <div className="tiles">
              <SupplyDots />
              <SendDemo />
              <AllowanceDemo />
              <div className="pair fees">
                <article className="tile loud fee"><span className="num">0</span><p className="push">Our fee for making a token. You only pay network gas, in test ETH.</p></article>
                <article className="tile dark"><p>Owner of ASDT</p><span className="num">Nobody</span></article>
              </div>
            </div>
          </div>
        </section>

        <section className="band checks" id="checks"><div className="lab"><ScamLab /></div></section>

        <section className="wrap" id="ways">
          <div className="center">
            <p className="label mono">Two ways to make one</p>
            <h2>Fill in a form tonight, <span className="soft">or write the contract yourself</span></h2>
          </div>
          <ul className="tray ways">
            <li>
              <h3>In the browser</h3>
              <p>No code. One transaction puts your token on the network and the whole supply in your wallet.</p>
              <dl className="fields">{FIELDS.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
              <div className="push"><Pill href="/create" dark>Create a token</Pill></div>
            </li>
            <li>
              <h3>With an AI coding agent</h3>
              <p>Design a token, pick your agent, and download a project it already understands, with tests it has to pass.</p>
              <AgentKit agents={KITS} />
              <div className="push"><Pill href="/build" dark>Build with AI</Pill></div>
            </li>
          </ul>
        </section>

        <section className="band">
          <div className="wrap need">
            <div>
              <p className="label mono">Before you start</p>
              <h2>It is worth nothing. <span className="soft">That is why you can afford to get it wrong</span></h2>
              <p className="lede">ASDT and every token made here are for learning. They have no monetary value, and ASDT is not an official university currency.</p>
            </div>
            <ol>
              <li><h3>A wallet</h3><p>Install <a href="https://metamask.io">MetaMask</a> in your browser. It is free.</p></li>
              <li><h3>The test network</h3><p>Connect, and the app offers to switch you to Sepolia in one click.</p></li>
              <li><h3>A little test ETH</h3><p>It pays the gas. Sepolia faucets hand it out for free.</p></li>
              <li><h3>Some ASDT, to practice</h3><p>Ask the CSEC-ASTU team for a few.</p></li>
            </ol>
          </div>
        </section>

        <section className="stage last">
          <World name="dusk" />
          <h2>The first nine are out there. <span className="soft line">What will you call yours?</span></h2>
          <NameYours />
          <div className="friends" aria-hidden>
            {FRIENDS.map(({ name, style, blur }) => (
              <span key={name} style={{ ...style, filter: `blur(${blur}px) drop-shadow(0 16px 18px rgb(24 22 90/.35))` }}><Pic name={name} lazy /></span>
            ))}
          </div>
        </section>
      </main>

      <footer className="wrap">
        <div>
          <Link className="brand" href="/"><LogoMark className="" /> ASDT</Link>
          <p>Made by the CSEC-ASTU Blockchain Team for learning. A testnet token with no monetary value, not an official university currency.</p>
          {env.tokenAddress && (
            <p className="contract">
              Contract {explorer ? <a href={explorer} target="_blank" rel="noreferrer">{shortAddress(env.tokenAddress, 6)}</a> : shortAddress(env.tokenAddress, 6)}
              <CopyButton value={env.tokenAddress} label="Copy contract address" />
            </p>
          )}
        </div>
        <nav aria-label="Footer">
          <Link href="/dashboard">Dashboard</Link>
          <Link href="/tokens">Gallery</Link>
          <Link href="/build/submit">Check a token</Link>
        </nav>
      </footer>
    </div>
  );
}
