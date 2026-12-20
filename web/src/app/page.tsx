import { Dashboard } from "@/components/Dashboard";
import { Header } from "@/components/Header";

export default function Home() {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">ASTU Students Token</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-ink-3">
            Check balances, send ASDT, manage approvals and follow on-chain activity.
          </p>
        </div>
        <Dashboard />
      </main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-6 text-xs text-ink-3 sm:flex-row sm:justify-between sm:px-6">
          <span>CSEC-ASTU Blockchain Team · Educational demonstration</span>
          <span>ASDT is a testnet token, not an official university-issued currency.</span>
        </div>
      </footer>
    </>
  );
}
