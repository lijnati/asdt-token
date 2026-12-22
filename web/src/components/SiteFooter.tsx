import Link from "next/link";

import { LogoMark } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="mx-auto w-full max-w-[1200px] px-5 pb-28 text-[15px] text-ink-3 sm:px-6 md:pb-10">
      <div className="flex flex-col gap-6 border-t border-line pt-8 md:flex-row md:items-start md:justify-between">
        <div className="flex max-w-[34em] items-start gap-3">
          <LogoMark className="size-6 shrink-0" />
          <p>CSEC-ASTU Blockchain Team · Educational demonstration. Testnet token — not an official university currency.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6">
          {[["/", "Home"], ["/dashboard", "Dashboard"], ["/tokens", "Tokens"], ["/build/submit", "Check a token"]].map(([href, name]) => (
            <Link key={href} href={href} className="inline-flex min-h-11 items-center underline-offset-4 hover:text-ink hover:underline md:min-h-6">{name}</Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
