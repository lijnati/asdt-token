"use client";

import { useState } from "react";

import type { CheckItem, Level } from "@/lib/build/checks";

import { Pic } from "./bits";

type Key = "cap" | "pause" | "fee" | "blacklist" | "proxy" | "endless" | "hidden";
type Switches = Record<Key, boolean>;

const NORMAL: [Key, string, string][] = [
  ["cap", "Owner can mint, up to a cap", "mint() cap()"],
  ["pause", "Owner can pause transfers", "pause()"],
];
const SCAM: [Key, string, string][] = [
  ["fee", "Take a cut of every transfer", "setFee()"],
  ["blacklist", "Block people from selling", "blacklist()"],
  ["proxy", "Swap the code later", "proxy"],
  ["endless", "Mint without a limit", "mint()"],
  ["hidden", "Keep the source hidden", "unverified"],
];
const MARK: Record<Level, string> = { pass: "✓", info: "i", warn: "!", fail: "✕" };

/** What runChecks() in lib/build/checks.ts says about such a token. Keep rules and wording in step with it. */
function report(on: Switches): CheckItem[] {
  const items: CheckItem[] = [{ id: "erc20", label: "Standard ERC-20 interface", level: "pass", detail: "Robotics Club Token (ROBO), 18 decimals" }];
  items.push(
    on.proxy
      ? { id: "proxy", label: "Not upgradeable", level: "fail", detail: "Looks like a proxy — the code can be swapped after submission." }
      : { id: "proxy", label: "Not upgradeable", level: "pass" },
  );
  const risky = [on.blacklist && "blacklist", on.fee && "transfer fee"].filter(Boolean);
  items.push({
    id: "risky",
    label: "No fees, blacklists or transfer limits",
    level: risky.length ? "fail" : "pass",
    detail: risky.length ? `Found: ${risky.join(", ")}.` : undefined,
  });
  items.push(
    on.endless
      ? { id: "mint", label: "Minting is capped", level: "warn", detail: "mint() exists but no cap() — supply can grow without limit." }
      : on.cap
        ? { id: "mint", label: "Minting is capped", level: "pass", detail: "Cap 10,000,000 ROBO" }
        : { id: "mint", label: "Fixed supply", level: "pass", detail: "No mint function." },
  );
  if (on.pause) items.push({ id: "pause", label: "Pausable", level: "info", detail: "An admin can freeze all transfers." });
  if (on.cap || on.pause || on.fee || on.blacklist || on.endless) items.push({ id: "owner", label: "Admin", level: "info", detail: "Your wallet" });
  items.push(
    on.hidden
      ? { id: "verified", label: "Source verified on Etherscan", level: "fail", detail: "Run npm run verify:sepolia first." }
      : { id: "verified", label: "Source verified on Etherscan", level: "pass", detail: "RoboticsClubToken" },
  );
  return items;
}

export function ScamLab() {
  const [on, setOn] = useState<Switches>({ cap: true, pause: false, fee: true, blacklist: false, proxy: false, endless: false, hidden: false });
  const items = report(on);
  const fails = items.some((i) => i.level === "fail");
  const warns = items.some((i) => i.level === "warn");

  const flip = (k: Key) =>
    setOn((s) => {
      const next = { ...s, [k]: !s[k] };
      if (next[k] && k === "cap") next.endless = false; // a mint is either capped or endless
      if (next[k] && k === "endless") next.cap = false;
      return next;
    });
  const group = (title: string, rows: [Key, string, string][], bad = false) => (
    <fieldset className={bad ? "powers bad" : "powers"}>
      <legend className="mono">{title}</legend>
      {rows.map(([k, label, code]) => (
        <button key={k} type="button" role="switch" className="sw" data-k={k} aria-checked={on[k]} onClick={() => flip(k)}>
          <i /><span>{label}</span><code>{code}</code>
        </button>
      ))}
    </fieldset>
  );

  return (
    <div className="wrap">
      <div>
        <p className="label mono">The checks</p>
        <h2>Go on, build a scam. <span className="soft">See what our checks say</span></h2>
        <p className="intro">Bring a token you coded yourself and we read its contract before it can join the gallery. Flip some switches on this one.</p>
        {group("Normal powers", NORMAL)}
        {group("Scam favorites", SCAM, true)}
      </div>
      <div className={fails ? "report fails" : "report"} data-testid="scam-report">
        <Pic name="rct" lazy />
        <h3>Robotics Club Token</h3>
        <p>ROBO, an example</p>
        <p className="verdict" role="status">{fails ? "Not eligible" : warns ? "Eligible, with a warning" : "Eligible for listing"}</p>
        <ul className="items">
          {items.map((i) => (
            <li key={`${i.label}-${i.level}`} className={i.level}>
              <span className="mark" aria-hidden>{MARK[i.level]}</span>
              <div><span className="sr-only">{i.level}: </span>{i.label}{i.detail && <p>{i.detail}</p>}</div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
