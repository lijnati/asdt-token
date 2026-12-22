"use client";

import { useState, type ReactNode } from "react";

import { useTokenInfo } from "@/hooks/useTokenInfo";
import { useTokenContract } from "@/lib/contracts/token-context";
import { describeError } from "@/lib/errors";
import { shortAddress } from "@/lib/token/address";

import { Activity } from "./Activity";
import { AllowanceInspector, ApproveForm } from "./ApproveForm";
import type { Section } from "./Header";
import { BalanceHero, TokenFacts } from "./Overview";
import { SendForm } from "./SendForm";
import { Page, Stage } from "./Stage";
import { ConfigBanner, WrongNetworkBanner } from "./StatusBanners";
import { Card, CardHeader, Notice, segment, segments } from "./ui/primitives";

const TABS = ["Send", "Approve"] as const;

type Props = {
  /** ASDT itself: its name is known before the chain answers, and setup problems get their own banners. */
  asdt?: boolean;
  active?: Section;
  label: ReactNode;
  /** Shown first, under the sky. */
  children?: ReactNode;
};

/** The whole page for any ERC-20 provided by <TokenProvider>. */
export function Dashboard({ asdt = false, active, label, children }: Props) {
  const token = useTokenInfo();
  const contract = useTokenContract();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Send");
  const info = token.info;
  const title = info?.name ?? (asdt ? "ASTU Students Token" : contract ? `Token ${shortAddress(contract.address)}` : "Token");

  return (
    <>
      <Stage active={active}>
        <BalanceHero info={info} label={label} title={title} />
      </Stage>
      <Page>
        <div className="flex flex-col gap-3.5">
          <WrongNetworkBanner />
          {asdt ? (
            <ConfigBanner notDeployed={token.notDeployed} />
          ) : (
            token.notDeployed && (
              <Notice tone="bad" role="alert">
                <p className="text-lg">No contract at this address</p>
                Nothing is deployed here on this network. Check the address.
              </Notice>
            )
          )}
          {token.error && !token.notDeployed && (
            <Notice tone="bad" role="alert">Couldn&apos;t reach the network: {describeError(token.error)}</Notice>
          )}
          {children}

          {!token.notDeployed && <TokenFacts info={info} />}

          {info && (
            <>
              <div className="grid gap-3.5 lg:grid-cols-[1.4fr_1fr]">
                <Card>
                  <CardHeader
                    title="Move tokens"
                    right={
                      <div className={segments} role="tablist" aria-label="Move tokens">
                        {TABS.map((t) => (
                          <button key={t} role="tab" type="button" aria-selected={tab === t} onClick={() => setTab(t)} className={segment(tab === t)}>{t}</button>
                        ))}
                      </div>
                    }
                  />
                  <div className="p-5 sm:p-6">{tab === "Send" ? <SendForm info={info} /> : <ApproveForm info={info} />}</div>
                </Card>
                <Card className="flex flex-col">
                  <CardHeader title="Inspect allowance" description="How much a spender may move on an owner's behalf" />
                  <AllowanceInspector info={info} />
                </Card>
              </div>
              <Activity info={info} />
            </>
          )}
        </div>
      </Page>
    </>
  );
}
