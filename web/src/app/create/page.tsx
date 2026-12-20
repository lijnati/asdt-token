import type { Metadata } from "next";

import { CreateTokenForm } from "@/components/CreateTokenForm";
import { Header } from "@/components/Header";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = { title: "Create a token · ASDT" };

export default function CreatePage() {
  return (
    <>
      <Header active="/create" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-8">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-accent">Token studio</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-[30px]">Create your own ERC-20</h1>
          <p className="mt-1.5 max-w-xl text-sm text-ink-3">Pick a name, symbol and supply. One transaction deploys an audited OpenZeppelin token with a fixed supply — no code required.</p>
        </div>
        <CreateTokenForm />
      </main>
      <SiteFooter />
    </>
  );
}
