"use client";

import { useSwitchChain } from "wagmi";

import { targetChain } from "@/lib/config/chains";
import { env } from "@/lib/config/env";
import { describeError } from "@/lib/errors";
import { useWalletState } from "@/hooks/useWalletState";

import { Button } from "./ui/primitives";

function Banner({ tone, title, children, action }: { tone: "warn" | "bad" | "info"; title: string; children: React.ReactNode; action?: React.ReactNode }) {
  const color = tone === "warn" ? "border-warn/30 bg-warn/[0.06]" : tone === "bad" ? "border-bad/30 bg-bad/[0.06]" : "border-line bg-surface";
  return (
    <div role="status" className={`flex flex-col gap-3 rounded-xl border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between ${color}`}>
      <div>
        <p className="text-sm font-medium text-ink">{title}</p>
        <div className="mt-0.5 text-[13px] text-ink-2">{children}</div>
      </div>
      {action}
    </div>
  );
}

export function WrongNetworkBanner() {
  const { wrongNetwork, chainId } = useWalletState();
  const switchChain = useSwitchChain();
  if (!wrongNetwork) return null;
  return (
    <Banner
      tone="warn"
      title="Wrong network"
      action={
        <Button size="sm" variant="secondary" disabled={switchChain.isPending} onClick={() => switchChain.mutate({ chainId: targetChain.id })}>
          {switchChain.isPending ? "Switching…" : `Switch to ${targetChain.name}`}
        </Button>
      }
    >
      Your wallet is on chain {chainId}. ASDT Dashboard runs on {targetChain.name} (chain {targetChain.id}).
      {switchChain.isError && <span className="mt-1 block text-bad">{describeError(switchChain.error)}</span>}
    </Banner>
  );
}

export function ConfigBanner({ notDeployed }: { notDeployed: boolean }) {
  if (env.tokenAddressInvalid) {
    return (
      <Banner tone="bad" title="Invalid contract address">
        <code className="font-mono">NEXT_PUBLIC_ASDT_ADDRESS</code> is not a valid address. Fix it in <code className="font-mono">web/.env.local</code> and restart the dev server.
      </Banner>
    );
  }
  if (!env.tokenAddress) {
    return (
      <Banner tone="info" title="Contract not configured">
        {env.chain === "localhost" ? (
          <>
            Deploy ASDT (<code className="font-mono">npm run deploy:local</code> in <code className="font-mono">contracts/</code>) — it writes{" "}
            <code className="font-mono">NEXT_PUBLIC_ASDT_ADDRESS</code> to <code className="font-mono">web/.env.local</code>. Then restart the dev server.
          </>
        ) : (
          <>
            Set <code className="font-mono">NEXT_PUBLIC_ASDT_ADDRESS</code> and <code className="font-mono">NEXT_PUBLIC_ASDT_DEPLOY_BLOCK</code> for {targetChain.name}, then rebuild.
          </>
        )}
      </Banner>
    );
  }
  if (notDeployed) {
    return (
      <Banner tone="bad" title="No contract at the configured address">
        Nothing is deployed at {env.tokenAddress} on {targetChain.name}.
        {env.chain === "localhost" ? " If you restarted the local node, redeploy and restart the dev server." : " Check NEXT_PUBLIC_ASDT_ADDRESS and NEXT_PUBLIC_CHAIN."}
      </Banner>
    );
  }
  return null;
}
