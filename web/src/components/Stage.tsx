import type { ReactNode } from "react";

import { Header, type Section } from "./Header";

/** Top of every app page: the landing page's sky, with the header and the page's main thing inside it. */
export function Stage({ active, sky = "world", className, children }: { active?: Section; sky?: "world" | "dusk"; className?: string; children: ReactNode }) {
  return (
    <>
      <Header active={active} />
      <div className="on-sky relative isolate m-2 overflow-clip rounded-[32px] bg-linear-to-b from-[#1a55c9] to-[#5fbcf8]">
        {/* never shorter than 1000px, which keeps the clouds below the text on short, narrow stages */}
        <picture>
          <source media="(max-width:760px)" srcSet={`/landing/${sky}-tall.webp`} />
          <img src={`/landing/${sky}.webp`} alt="" width={2400} height={1500} fetchPriority="high" className="absolute inset-x-0 top-0 -z-10 h-[max(100%,1000px)] w-full max-w-none object-cover object-top" />
        </picture>
        <div className={`mx-auto w-full max-w-[1200px] px-5 pt-[104px] pb-8 sm:px-6 md:pt-[116px] ${className ?? ""}`}>{children}</div>
      </div>
    </>
  );
}

export function StageTitle({ label, title, children }: { label: ReactNode; title: ReactNode; children?: ReactNode }) {
  return (
    <div>
      <div className="label-mono">{label}</div>
      <h1 className="display mt-4 text-[clamp(36px,4.6vw,64px)] leading-[1.08]">{title}</h1>
      {children && <p className="mt-4 max-w-[34em] text-[17px] leading-normal text-pretty">{children}</p>}
    </div>
  );
}

export function Page({ children }: { children: ReactNode }) {
  return <main className="mx-auto w-full max-w-[1200px] flex-1 px-2 pt-1.5 pb-20 sm:px-6">{children}</main>;
}
