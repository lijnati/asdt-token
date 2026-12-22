"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";

import { LogoMark } from "@/components/Logo";

const LINKS = [
  ["#practice", "Practice"],
  ["#checks", "The checks"],
  ["#ways", "Two ways"],
] as const;

export function LandingNav() {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);
  // Next.js hides pages instead of unmounting them: don't come back to an open menu.
  useLayoutEffect(() => () => setOpen(false), []);
  return (
    <nav
      className={open ? "nav open" : "nav"}
      aria-label="Main"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          close();
          button.current?.focus();
        }
      }}
    >
      <Link className="brand" href="/"><LogoMark className="" /> ASDT</Link>
      <div className="links mono">
        {LINKS.map(([href, label]) => <a key={href} href={href} onClick={close}>{label}</a>)}
        <Link href="/tokens" onClick={close}>Gallery</Link>
        <Link className="phone" href="/dashboard" onClick={close}>Dashboard</Link>
      </div>
      <Link className="pill quiet mono" href="/dashboard">Dashboard</Link>
      <button ref={button} className="menu mono" type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)}>Menu</button>
    </nav>
  );
}
