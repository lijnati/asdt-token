"use client";

import Link from "next/link";
import { useState } from "react";
import { formatUnits, isAddress, parseUnits, type Address } from "viem";
import { useWatchAsset } from "wagmi";

import { useCreateToken } from "@/hooks/useCreateToken";
import { useWalletState } from "@/hooks/useWalletState";
import { addressExplorerUrl, targetChain, txExplorerUrl } from "@/lib/config/chains";
import { factoryContract } from "@/lib/contracts/asdt";
import { maxSupplyBaseUnits, RULES, symbolWarning, validateName, validateSymbol } from "@/lib/token/create-rules";

import { WrongNetworkBanner } from "./StatusBanners";
import { TokenAvatar } from "./TokenAvatar";
import { WalletButton } from "./WalletButton";
import { Button, Card, CardHeader, CopyButton, ExternalLink, Field } from "./ui/primitives";

function parseSupply(raw: string, decimals: number): { value?: bigint; error?: string } {
  const s = raw.replace(/[,_\s]/g, "");
  if (!s) return { error: "Enter an initial supply" };
  if (!/^\d+(\.\d+)?$/.test(s)) return { error: "Enter a positive number" };
  const frac = s.split(".")[1];
  if (frac && frac.length > decimals) return { error: `At most ${decimals} decimal places` };
  const value = parseUnits(s, decimals);
  if (value === 0n) return { error: "Supply must be greater than 0" };
  if (value > maxSupplyBaseUnits(decimals)) return { error: "At most 1,000,000,000 tokens" };
  return { value };
}

export function CreateTokenForm() {
  const wallet = useWalletState();
  const { status, create, reset, busy } = useCreateToken();
  const watch = useWatchAsset();

  const [name, setName] = useState("");
  const [symbol, setSymbol] = useState("");
  const [decimals, setDecimals] = useState("18");
  const [supply, setSupply] = useState("");
  const [recipient, setRecipient] = useState("");
  const [touched, setTouched] = useState(false);
  const [reviewing, setReviewing] = useState(false);

  const dec = Number(decimals);
  const decError = /^\d+$/.test(decimals) && dec <= RULES.maxDecimals ? undefined : "0–18";
  const nameError = validateName(name);
  const symbolError = validateSymbol(symbol);
  const supplyParsed = decError ? { error: undefined } : parseSupply(supply, dec);
  const to = (recipient.trim() || wallet.address || "") as string;
  const recipientError = recipient.trim() && !isAddress(recipient.trim()) ? "Not a valid address" : undefined;
  const valid = !nameError && !symbolError && !decError && supplyParsed.value !== undefined && !recipientError && isAddress(to);

  if (!factoryContract) {
    return (
      <Card className="p-6">
        <p className="text-sm font-medium">Token factory not configured</p>
        <p className="mt-1.5 text-sm text-ink-3">
          The factory contract hasn&apos;t been deployed on {targetChain.name} yet. Set NEXT_PUBLIC_FACTORY_ADDRESS once it is.
        </p>
      </Card>
    );
  }

  if (status.kind === "success") {
    const tokenUrl = addressExplorerUrl(status.token);
    return (
      <Card className="p-6 sm:p-8" >
        <div data-testid="create-success" className="flex flex-col items-start gap-5">
          <div className="flex items-center gap-4">
            <TokenAvatar symbol={symbol} seed={status.token} className="size-14 text-xl" />
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-accent">Token created</p>
              <h2 className="mt-1 text-xl font-semibold">{name} <span className="text-ink-3">({symbol})</span></h2>
            </div>
          </div>
          <div className="flex w-full min-w-0 items-center gap-2 rounded-xl border border-line bg-surface-2 px-3 py-2.5">
            <code data-testid="created-address" className="min-w-0 flex-1 truncate font-mono text-sm">{status.token}</code>
            <CopyButton value={status.token} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/token/${status.token}`} className="inline-flex h-11 items-center rounded-xl bg-ink px-4 text-sm font-medium text-canvas hover:bg-white">
              Open token page
            </Link>
            <Button
              variant="secondary"
              onClick={() => watch.mutate({ type: "ERC20", options: { address: status.token, symbol, decimals: dec } })}
              disabled={!wallet.connected}
            >
              {watch.isSuccess ? "Added to wallet" : "Add to MetaMask"}
            </Button>
            <Button variant="ghost" onClick={() => { reset(); setReviewing(false); setName(""); setSymbol(""); setSupply(""); setTouched(false); }}>
              Create another
            </Button>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-3">
            {tokenUrl && <ExternalLink href={tokenUrl}>Token on explorer</ExternalLink>}
            {txExplorerUrl(status.hash) && <ExternalLink href={txExplorerUrl(status.hash)!}>Creation transaction</ExternalLink>}
          </div>
        </div>
      </Card>
    );
  }

  const show = (e?: string) => (touched ? e : undefined);
  const supplyLabel = supplyParsed.value !== undefined ? Number(formatUnits(supplyParsed.value, dec)).toLocaleString("en-US", { maximumFractionDigits: 6 }) : "—";

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <Card>
        <CardHeader title={reviewing ? "Review & create" : "Token details"} description="Fixed supply — minted once, no one can mint more later." />
        <div className="flex flex-col gap-5 p-5 sm:p-6">
          {wallet.wrongNetwork && <WrongNetworkBanner />}
          {!reviewing ? (
            <form
              className="flex flex-col gap-5"
              noValidate
              onSubmit={(e) => { e.preventDefault(); setTouched(true); if (valid) setReviewing(true); }}
            >
              <Field label="Name" name="name" placeholder="Robotics Club Token" value={name} maxLength={64}
                onChange={(e) => setName(e.target.value)} error={show(nameError)} hint={`Up to ${RULES.maxNameBytes} bytes`} />
              <div className="grid gap-5 sm:grid-cols-[1fr_120px]">
                <Field label="Symbol" name="symbol" placeholder="ROBO" value={symbol} maxLength={RULES.maxSymbol}
                  onChange={(e) => setSymbol(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
                  error={show(symbolError)} hint={symbolWarning(symbol) ?? "2–11 characters, A–Z and 0–9"} />
                <Field label="Decimals" name="decimals" inputMode="numeric" value={decimals}
                  onChange={(e) => setDecimals(e.target.value.replace(/\D/g, "").slice(0, 2))} error={show(decError)} />
              </div>
              <Field label="Initial supply" name="supply" inputMode="decimal" placeholder="1000000" value={supply}
                onChange={(e) => setSupply(e.target.value)} error={show(supplyParsed.error)} hint="Whole tokens, up to 1,000,000,000" />
              <Field label="Recipient (optional)" name="recipient" placeholder={wallet.address ?? "0x… defaults to your wallet"} value={recipient}
                onChange={(e) => setRecipient(e.target.value)} error={show(recipientError)} hint="Receives the entire supply. Defaults to your connected wallet." />
              {wallet.connected ? (
                <Button type="submit" disabled={wallet.wrongNetwork}>Review</Button>
              ) : (
                <div className="flex items-center gap-3 text-sm text-ink-3"><WalletButton /> Connect a wallet to continue</div>
              )}
            </form>
          ) : (
            <div className="flex flex-col gap-5">
              <dl className="divide-y divide-line rounded-xl border border-line text-sm">
                {[
                  ["Name", name], ["Symbol", symbol], ["Decimals", String(dec)], ["Supply", `${supplyLabel} ${symbol}`],
                  ["Recipient", to], ["Network", targetChain.name],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 px-4 py-3">
                    <dt className="text-ink-3">{k}</dt>
                    <dd className="min-w-0 truncate text-right font-medium" title={v}>{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="text-xs text-ink-3">
                Creating a token is free apart from network gas. It is permanent: name, symbol and supply can&apos;t be changed afterwards.
              </p>
              {status.kind === "failed" && (
                <p role="alert" data-testid="create-error" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{status.message}</p>
              )}
              {status.kind === "pending" && (
                <p data-testid="create-pending" className="text-sm text-ink-2">
                  Waiting for confirmation…{" "}
                  {txExplorerUrl(status.hash) && <ExternalLink href={txExplorerUrl(status.hash)!}>View transaction</ExternalLink>}
                </p>
              )}
              <div className="flex gap-2">
                <Button variant="secondary" disabled={busy} onClick={() => { reset(); setReviewing(false); }}>Back</Button>
                <Button className="flex-1" disabled={busy || wallet.wrongNetwork || !wallet.connected}
                  onClick={() => create({ name, symbol, decimals: dec, supply: supplyParsed.value!, recipient: to as Address })}>
                  {status.kind === "signing" ? "Confirm in wallet…" : status.kind === "pending" ? "Creating…" : "Create token"}
                </Button>
              </div>
            </div>
          )}
        </div>
      </Card>

      <aside className="flex flex-col gap-4">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-ink-3">Preview</p>
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <TokenAvatar symbol={symbol || name || "?"} seed={`${symbol}:${name}`} />
            <div className="min-w-0">
              <p className="truncate font-semibold" data-testid="preview-name">{name || "Token name"}</p>
              <p className="text-sm text-ink-3">{symbol || "SYMBOL"}</p>
            </div>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-ink-3">Supply</dt><dd className="mt-0.5 font-medium">{supplyLabel}</dd></div>
            <div><dt className="text-ink-3">Decimals</dt><dd className="mt-0.5 font-medium">{decError ? "—" : dec}</dd></div>
            <div><dt className="text-ink-3">Minting</dt><dd className="mt-0.5 font-medium">Disabled</dd></div>
            <div><dt className="text-ink-3">Standard</dt><dd className="mt-0.5 font-medium">ERC-20</dd></div>
          </dl>
        </Card>
        <p className="text-xs leading-relaxed text-ink-3">
          Community tokens are for learning and testing on {targetChain.name}. They have no monetary value and aren&apos;t endorsed by ASDT.
        </p>
      </aside>
    </div>
  );
}
