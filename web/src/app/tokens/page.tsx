import type { Metadata } from "next";
import { Suspense } from "react";

import { Pic } from "@/components/landing/bits";
import { SiteFooter } from "@/components/SiteFooter";
import { Page, Stage, StageTitle } from "@/components/Stage";
import { TokenGallery } from "@/components/TokenGallery";
import { ButtonLink } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Community tokens · ASDT" };

/** A few of the first ones, thrown in the air. The list below is the live one. */
const LOOSE = [
  ["ynwa", "right-[4%] -bottom-10 size-40 -rotate-8 sm:size-56"],
  ["lc", "right-[27%] bottom-24 hidden size-28 rotate-14 lg:block"],
  ["wawi", "right-[36%] -bottom-14 hidden size-36 -rotate-14 lg:block"],
  ["csec", "right-[8%] top-28 hidden size-20 rotate-12 blur-[1.5px] md:block"],
];

export default function TokensPage() {
  return (
    <>
      <Stage active="/tokens" sky="dusk" className="min-h-[430px] max-md:pb-44">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-[5]">
          {LOOSE.map(([name, place]) => (
            <span key={name} className={`absolute drop-shadow-[0_16px_18px_rgb(24_22_90/0.35)] ${place}`}><Pic name={name} /></span>
          ))}
        </div>
        <div className="max-w-[560px]">
          <StageTitle label="Community" title="Tokens made by the team" />
          <ButtonLink href="/create" className="mt-8">Create a token</ButtonLink>
        </div>
      </Stage>
      <Page>
        <Suspense>
          <TokenGallery />
        </Suspense>
      </Page>
      <SiteFooter />
    </>
  );
}
