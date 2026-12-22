import type { Metadata } from "next";

import { Dashboard } from "@/components/Dashboard";
import { SiteFooter } from "@/components/SiteFooter";
import { targetChain } from "@/lib/config/chains";
import { env } from "@/lib/config/env";
import { TokenProvider } from "@/lib/contracts/token-context";

export const metadata: Metadata = { title: "Dashboard · ASDT" };

export default function DashboardPage() {
  return (
    <>
      <TokenProvider address={env.tokenAddress} deployBlock={env.deployBlock}>
        <Dashboard asdt active="/dashboard" label={`Live from ${targetChain.name}`} />
      </TokenProvider>
      <SiteFooter />
    </>
  );
}
