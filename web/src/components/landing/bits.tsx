import Link from "next/link";
import type { ReactNode } from "react";

const Arrow = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M3.5 12.5 12.5 3.5M5.5 3.5h7v7" />
  </svg>
);

/** The loud button: a pill with an arrow disc. */
export function Pill({ href, dark, children }: { href: string; dark?: boolean; children: ReactNode }) {
  return (
    <Link href={href} className={dark ? "pill mono dark" : "pill mono"}>
      {children}
      <span className="disc"><Arrow /><Arrow /></span>
    </Link>
  );
}

/** Pre-sized .webp from public/landing, so it skips the image optimizer. */
export function Pic({ name, size = 520, className, lazy, alt = "" }: { name: string; size?: number; className?: string; lazy?: boolean; alt?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/landing/${name.toLowerCase()}.webp`} width={size} height={size} alt={alt} className={className} loading={lazy ? "lazy" : undefined} />;
}

/** Full-bleed sky behind a stage, with a tall crop for phones. */
export function World({ name, eager }: { name: "world" | "dusk"; eager?: boolean }) {
  return (
    <div className="world">
      <picture>
        <source media="(max-width:760px)" srcSet={`/landing/${name}-tall.webp`} />
        <img src={`/landing/${name}.webp`} alt="" width={2400} height={1500} fetchPriority={eager ? "high" : undefined} loading={eager ? undefined : "lazy"} />
      </picture>
    </div>
  );
}
