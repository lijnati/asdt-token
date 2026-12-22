"use client";

import { useState } from "react";
import { formatUnits, isAddress, parseUnits, type Address } from "viem";
import { useWatchAsset } from "wagmi";

import { useCreateToken } from "@/hooks/useCreateToken";
import { useWalletState } from "@/hooks/useWalletState";
import { addressExplorerUrl, targetChain, txExplorerUrl } from "@/lib/config/chains";
import { factoryContract } from "@/lib/contracts/asdt";
import { maxSupplyBaseUnits, RULES, symbolWarning, validateName, validateSymbol } from "@/lib/token/create-rules";

import { WrongNetworkBanner } from "./StatusBanners";
import { TokenCoin } from "./TokenCoin";
import { WalletButton } from "./WalletButton";
import { Button, ButtonLink, Card, CardHeader, CopyButton, ExternalLink, Field, Notice } from "./ui/primitives";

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
      <Card tone="paper" className="mt-10 max-w-xl p-6">
        <p className="text-xl">Token factory not configured</p>
        <p className="mt-1.5 text-base text-ink-3">
          The factory contract hasn&apos;t been deployed on {targetChain.name} yet. Set NEXT_PUBLIC_FACTORY_ADDRESS once it is.
        </p>
      </Card>
    );
  }

  const show = (e?: string) => (touched ? e : undefined);
  const supplyLabel = supplyParsed.value !== undefined ? Number(formatUnits(supplyParsed.value, dec)).toLocaleString("en-US", { maximumFractionDigits: 6 }) : "—";

  const created = status.kind === "success" ? status : undefined;

  return (
    <div className="mt-8 grid items-start gap-x-16 gap-y-6 lg:mt-10 lg:grid-cols-[1.25fr_1fr]">
      {created ? (
        <Card tone="paper" className="p-5 sm:p-8">
          <div data-testid="create-success" className="flex flex-col items-start gap-6">
            <div>
              <p className="label-mono text-accent-deep">Token created</p>
              <h2 className="display mt-3 text-[clamp(30px,3.4vw,44px)] leading-tight break-words">{name} is yours</h2>
              <p className="mt-2 text-base text-ink-3">All {supplyLabel} {symbol} went to {to.toLowerCase() === wallet.address?.toLowerCase() ? "your wallet" : "the recipient you chose"}. Its color comes from its address.</p>
            </div>
            <div className="flex w-full min-w-0 items-center gap-2 rounded-cell bg-surface py-2 pr-2 pl-4">
              <code data-testid="created-address" className="min-w-0 flex-1 truncate font-mono text-[15px]">{created.token}</code>
              <CopyButton value={created.token} />
            </div>
            <div className="flex flex-wrap gap-2">
              <ButtonLink href={`/token/${created.token}`}>Open token page</ButtonLink>
              <Button
                variant="secondary"
                onClick={() => watch.mutate({ type: "ERC20", options: { address: created.token, symbol, decimals: dec } })}
                disabled={!wallet.connected}
              >
                {watch.isSuccess ? "Added to wallet" : "Add to MetaMask"}
              </Button>
              <Button variant="ghost" onClick={() => { reset(); setReviewing(false); setName(""); setSymbol(""); setSupply(""); setTouched(false); }}>
                Create another
              </Button>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-1 text-[15px] empty:hidden">
              {addressExplorerUrl(created.token) && <ExternalLink href={addressExplorerUrl(created.token)!}>Token on explorer</ExternalLink>}
              {txExplorerUrl(created.hash) && <ExternalLink href={txExplorerUrl(created.hash)!}>Creation transaction</ExternalLink>}
            </div>
          </div>
        </Card>
      ) : (
        <Card tone="paper">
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
                  <Button type="submit" arrow disabled={wallet.wrongNetwork}>Review</Button>
                ) : (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-base text-ink-3"><WalletButton /> Connect a wallet to continue</div>
                )}
              </form>
            ) : (
              <div className="flex flex-col gap-5">
                <dl className="divide-y divide-line rounded-cell bg-surface text-base">
                  {[
                    ["Name", name], ["Symbol", symbol], ["Decimals", String(dec)], ["Supply", `${supplyLabel} ${symbol}`],
                    ["Recipient", to], ["Network", targetChain.name],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-4 px-4 py-3">
                      <dt className="text-ink-3">{k}</dt>
                      <dd className="min-w-0 truncate text-right" title={v}>{v}</dd>
                    </div>
                  ))}
                </dl>
                <p className="text-[15px] text-ink-3">
                  Creating a token is free apart from network gas. It is permanent: name, symbol and supply can&apos;t be changed afterwards.
                </p>
                {status.kind === "failed" && (
                  <Notice tone="bad" role="alert" data-testid="create-error">{status.message}</Notice>
                )}
                {status.kind === "pending" && (
                  <p data-testid="create-pending" className="text-base text-ink-2">
                    Waiting for confirmation…{" "}
                    {txExplorerUrl(status.hash) && <ExternalLink href={txExplorerUrl(status.hash)!}>View transaction</ExternalLink>}
                  </p>
                )}
                <div className="flex gap-2">
                  <Button variant="secondary" disabled={busy} onClick={() => { reset(); setReviewing(false); }}>Back</Button>
                  <Button arrow className="flex-1" disabled={busy || wallet.wrongNetwork || !wallet.connected}
                    onClick={() => create({ name, symbol, decimals: dec, supply: supplyParsed.value!, recipient: to as Address })}>
                    {status.kind === "signing" ? "Confirm in wallet…" : status.kind === "pending" ? "Creating…" : "Create token"}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* what is being made: struck again with every change, in its final color once it has an address */}
      <aside aria-label="Preview" className="order-first flex items-center gap-5 lg:sticky lg:top-28 lg:order-none lg:flex-col lg:gap-7">
        <div key={`${symbol}${created?.token ?? ""}`} className="coin-land relative shrink-0">
          <TokenCoin symbol={symbol || name || "?"} seed={created?.token ?? (symbol || "asdt")} pixels={660} className="size-28 drop-shadow-[0_24px_30px_rgb(12_32_104/0.4)] sm:size-40 lg:size-[320px]" />
          <span className="on-paper label-mono absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/4 rounded-full bg-canvas px-3 py-1.5 text-[11px] lg:bottom-5 lg:translate-y-0 lg:px-4 lg:py-2 lg:text-[15px]">{symbol || "SYMBOL"}</span>
        </div>
        <div className="min-w-0 flex-1 lg:w-full lg:max-w-[380px] lg:flex-none lg:rounded-tile lg:bg-surface-2 lg:p-6">
          <p className="display truncate text-2xl leading-tight lg:text-[30px]" data-testid="preview-name">{name || "Token name"}</p>
          <dl className="mt-1 grid gap-x-6 gap-y-2 text-[15px] lg:mt-4 lg:grid-cols-2 lg:gap-y-4">
            {[["Supply", supplyLabel], ["Decimals", decError ? "—" : String(dec)], ["Minting", "Disabled"], ["Standard", "ERC-20"]].map(([k, v], i) => (
              <div key={k} className={i > 0 ? "hidden lg:block" : "flex min-w-0 gap-2 lg:block"}>
                <dt className="text-ink-3">{k}</dt>
                <dd className="tabular min-w-0 truncate lg:mt-0.5 lg:text-lg">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </aside>
    </div>
  );
}
