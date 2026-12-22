import type { Metadata } from "next";

import { SubmitBuild } from "@/components/build/SubmitBuild";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = { title: "Submit a token · ASDT" };

export default function SubmitPage() {
  return (
    <>
      <SubmitBuild />
      <SiteFooter />
    </>
  );
}
