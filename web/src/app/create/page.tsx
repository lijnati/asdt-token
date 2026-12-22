import type { Metadata } from "next";

import { CreateTokenForm } from "@/components/CreateTokenForm";
import { SiteFooter } from "@/components/SiteFooter";
import { Page, Stage, StageTitle } from "@/components/Stage";
import { targetChain } from "@/lib/config/chains";

export const metadata: Metadata = { title: "Create a token · ASDT" };

export default function CreatePage() {
  return (
    <>
      <Stage active="/create">
        <StageTitle label="Token studio" title={<>Create your own <span className="whitespace-nowrap">ERC-20</span></>}>
          Pick a name, symbol and supply. One transaction deploys an audited OpenZeppelin token with a fixed supply — no code required.
        </StageTitle>
        <CreateTokenForm />
      </Stage>
      <Page>
        <p className="mx-auto max-w-[40em] px-3 pt-10 text-center text-[15px] text-ink-3">
          Community tokens are for learning and testing on {targetChain.name}. They have no monetary value and aren&apos;t endorsed by ASDT.
        </p>
      </Page>
      <SiteFooter />
    </>
  );
}
