import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Header } from "@/components/Header";
import { SiteFooter } from "@/components/SiteFooter";
import { TokenGallery } from "@/components/TokenGallery";

export const metadata: Metadata = { title: "Community tokens · ASDT" };

export default function TokensPage() {
  return (
    <>
      <Header active="/tokens" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-accent">Community</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-[30px]">Tokens made by the team</h1>
          </div>
          <Link href="/create" className="inline-flex h-11 w-fit items-center rounded-xl bg-ink px-4 text-sm font-medium text-canvas hover:bg-white">Create a token</Link>
        </div>
        <Suspense>
          <TokenGallery />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
