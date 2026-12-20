import type { Metadata } from "next";

import { BuildWizard } from "@/components/build/BuildWizard";
import { Header } from "@/components/Header";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = { title: "Build with AI · ASDT" };

export default function BuildPage() {
  return (
    <>
      <Header active="/build" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-8">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-accent">Build with AI</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-[30px]">Write your own ERC-20 with an AI coding agent</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-ink-3">
            Design a token, download a starter kit made for Claude Code, Cursor, Antigravity or OpenCode, and build it yourself — with tests, a security review and a Sepolia deployment. Then submit it to earn a “Built with AI” badge.
          </p>
        </div>
        <BuildWizard />
      </main>
      <SiteFooter />
    </>
  );
}
