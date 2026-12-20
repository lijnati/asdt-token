import type { Metadata } from "next";

import { Dashboard } from "@/components/Dashboard";
import { Header } from "@/components/Header";
import { TokenProvider } from "@/lib/contracts/token-context";
import { env } from "@/lib/config/env";
import { SiteFooter } from "@/components/SiteFooter";
import { targetChain } from "@/lib/config/chains";

export const metadata: Metadata = { title: "Dashboard · ASDT" };

export default function DashboardPage() {
  return (
    <>
      <Header active="/dashboard" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-accent">ASTU Students Token</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-[30px]">Dashboard</h1>
            <p className="mt-1.5 max-w-xl text-sm text-ink-3">
              Your balance, transfers, approvals and on-chain activity — all read live from {targetChain.name}.
            </p>
          </div>
        </div>
        <TokenProvider address={env.tokenAddress} deployBlock={env.deployBlock}>
          <Dashboard asdt />
        </TokenProvider>
      </main>
      <SiteFooter />
    </>
  );
}
