"use client";

import { useState } from "react";

import { useTokenInfo } from "@/hooks/useTokenInfo";
import { describeError } from "@/lib/errors";

import { Activity } from "./Activity";
import { AllowanceInspector, ApproveForm } from "./ApproveForm";
import { Overview } from "./Overview";
import { SendForm } from "./SendForm";
import { ConfigBanner, WrongNetworkBanner } from "./StatusBanners";
import { Card, CardHeader, cx } from "./ui/primitives";

const TABS = ["Send", "Approve"] as const;

/** Works for any ERC-20 provided by <TokenProvider>. `asdt` enables ASDT-specific setup banners. */
export function Dashboard({ asdt = false }: { asdt?: boolean }) {
  const token = useTokenInfo();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Send");
  const info = token.info;

  return (
    <div className="space-y-4">
      <WrongNetworkBanner />
      {asdt ? (
        <ConfigBanner notDeployed={token.notDeployed} />
      ) : (
        token.notDeployed && (
          <div role="alert" className="rounded-2xl border border-bad/30 bg-bad/[0.06] px-4 py-3.5 text-[13px] text-ink-2">
            <p className="font-medium text-ink">No contract at this address</p>
            Nothing is deployed here on this network. Check the address.
          </div>
        )
      )}
      {token.error && !token.notDeployed && (
        <div role="alert" className="rounded-xl border border-bad/30 bg-bad/[0.06] px-4 py-3 text-[13px] text-ink-2">
          Couldn&apos;t reach the network: {describeError(token.error)}
        </div>
      )}

      <Overview info={info} />

      {info && (
        <>
          <div className="grid gap-4 lg:grid-cols-5">
            <Card className="lg:col-span-3">
              <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
                <h2 className="text-sm font-medium">Move tokens</h2>
                <div className="flex rounded-xl border border-line bg-canvas/70 p-1" role="tablist">
                {TABS.map((t) => (
                  <button
                    key={t}
                    role="tab"
                    type="button"
                    aria-selected={tab === t}
                    onClick={() => setTab(t)}
                    className={cx(
                      "rounded-lg px-3.5 py-1.5 text-[13px] font-medium transition-colors",
                      tab === t ? "bg-surface-2 text-ink shadow-sm" : "text-ink-3 hover:text-ink-2",
                    )}
                  >
                    {t}
                  </button>
                ))}
                </div>
              </div>
              <div className="p-5">{tab === "Send" ? <SendForm info={info} /> : <ApproveForm info={info} />}</div>
            </Card>
            <Card className="lg:col-span-2">
              <CardHeader title="Inspect allowance" description="How much a spender may move on an owner's behalf" />
              <div className="p-5">
                <AllowanceInspector info={info} />
              </div>
            </Card>
          </div>
          <Activity info={info} />
        </>
      )}
    </div>
  );
}
