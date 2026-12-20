import type { Metadata } from "next";
import Link from "next/link";

import { SubmitBuild } from "@/components/build/SubmitBuild";
import { Header } from "@/components/Header";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = { title: "Submit a token · ASDT" };

export default function SubmitPage() {
  return (
    <>
      <Header active="/build" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-8">
          <Link href="/build" className="text-xs font-medium uppercase tracking-[0.14em] text-accent hover:underline">← Build with AI</Link>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-[30px]">Submit your token</h1>
          <p className="mt-1.5 max-w-xl text-sm text-ink-3">We read your contract on-chain, check it against the platform rules, and list it in the gallery if it passes.</p>
        </div>
        <SubmitBuild />
      </main>
      <SiteFooter />
    </>
  );
}
