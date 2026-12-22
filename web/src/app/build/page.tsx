import type { Metadata } from "next";

import { BuildWizard } from "@/components/build/BuildWizard";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = { title: "Build with AI · ASDT" };

export default function BuildPage() {
  return (
    <>
      <BuildWizard />
      <SiteFooter />
    </>
  );
}
