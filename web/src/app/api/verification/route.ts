import { isAddress } from "viem";

import { env } from "@/lib/config/env";

/**
 * GET /api/verification?address=0x…
 * Server-side proxy to Etherscan's getsourcecode, so ETHERSCAN_API_KEY never
 * reaches the browser. Returns { verified: true|false|null, contractName?, reason? }.
 */
export async function GET(request: Request) {
  const address = new URL(request.url).searchParams.get("address") ?? "";
  if (!isAddress(address)) return Response.json({ verified: null, reason: "Invalid address" }, { status: 400 });
  if (env.chain !== "sepolia") return Response.json({ verified: null, reason: "Etherscan check runs on Sepolia only" });

  const key = process.env.ETHERSCAN_API_KEY;
  if (!key) return Response.json({ verified: null, reason: "Etherscan check not configured on this deployment" });

  const url = new URL("https://api.etherscan.io/v2/api");
  url.search = new URLSearchParams({ chainid: "11155111", module: "contract", action: "getsourcecode", address, apikey: key }).toString();
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    const body = (await res.json()) as { status: string; result?: { SourceCode?: string; ContractName?: string }[] | string };
    if (body.status !== "1" || !Array.isArray(body.result)) {
      return Response.json({ verified: null, reason: "Etherscan didn't answer — try again in a minute" });
    }
    const [r] = body.result;
    const verified = Boolean(r?.SourceCode);
    return Response.json(
      { verified, contractName: verified ? r.ContractName : undefined },
      { headers: { "cache-control": verified ? "public, max-age=3600" : "no-store" } },
    );
  } catch {
    return Response.json({ verified: null, reason: "Couldn't reach Etherscan" });
  }
}
