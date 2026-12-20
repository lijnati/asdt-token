import Link from "next/link";

import { LogoMark } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-xs text-ink-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-2.5">
          <LogoMark className="size-5" />
          <span>CSEC-ASTU Blockchain Team · Educational demonstration</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <Link href="/" className="hover:text-ink">Home</Link>
          <Link href="/dashboard" className="hover:text-ink">Dashboard</Link>
          <span>Testnet token — not an official university currency.</span>
        </div>
      </div>
    </footer>
  );
}
