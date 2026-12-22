import type { Metadata } from "next";
import { Suspense } from "react";

import { CommunityTokenView } from "@/components/CommunityTokenView";
import { SiteFooter } from "@/components/SiteFooter";
import { Stage } from "@/components/Stage";
import { Skeleton } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Token · ASDT" };

export default function TokenPage() {
  return (
    <>
      <Suspense fallback={<Stage><Skeleton className="h-[340px] w-full" /></Stage>}>
        <CommunityTokenView />
      </Suspense>
      <SiteFooter />
    </>
  );
}
