import type { Metadata } from "next";
import { Suspense } from "react";

import { CommunityTokenView } from "@/components/CommunityTokenView";
import { Header } from "@/components/Header";
import { SiteFooter } from "@/components/SiteFooter";
import { Skeleton } from "@/components/ui/primitives";

export const metadata: Metadata = { title: "Token · ASDT" };

export default function TokenPage() {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <Suspense fallback={<Skeleton className="h-64" />}>
          <CommunityTokenView />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
