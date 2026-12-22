import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import "./globals.css";
import { Providers } from "./providers";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://asdt-token-web.vercel.app"),
  title: { default: "ASDT — ASTU Students Token", template: "%s" },
  description: "ASTU Students Token (ASDT) — an educational ERC-20 by the CSEC-ASTU Blockchain Team.",
  // The share image is opengraph-image.jpg in this folder. A page that sets its own openGraph loses it.
  openGraph: { type: "website", siteName: "ASDT" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#1a55c9", colorScheme: "light" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
