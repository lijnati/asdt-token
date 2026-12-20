"use client";

import { useCallback, useState, type FormEvent } from "react";

import type { TokenInfo } from "@/hooks/useTokenInfo";
import { useAllowance } from "@/hooks/useTokenReads";
import { useTokenTransaction } from "@/hooks/useTokenTransaction";
import { useWalletState } from "@/hooks/useWalletState";
import { formatTokenAmount, parseTokenAmount } from "@/lib/token/amount";
import { parseAddressInput } from "@/lib/token/address";

import { TxStatusView } from "./TxStatusView";
import { Button, Field, Skeleton } from "./ui/primitives";

export function ApproveForm({ info }: { info: TokenInfo }) {
  const { address, ready } = useWalletState();
  const [spender, setSpender] = useState("");
  const [amount, setAmount] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const [lastApproved, setLastApproved] = useState("");

  const clearAmount = useCallback(() => {
    setAmount("");
    setShowErrors(false);
  }, []);
  const tx = useTokenTransaction(clearAmount);

  const sp = parseAddressInput(spender);
  const spError = !sp.ok ? sp.error : sp.value === address ? "You can't approve your own address" : undefined;
  // Approvals may exceed the current balance (standard ERC-20 behaviour), and 0 revokes.
  const value = parseTokenAmount(amount, info.decimals, { allowZero: true });
  const current = useAllowance(ready ? address : undefined, sp.ok && !spError ? sp.value : undefined);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setShowErrors(true);
    if (!ready || spError || !sp.ok || !value.ok) return;
    setLastApproved(value.value === 0n ? "Allowance revoked" : `Approved ${formatTokenAmount(value.value, info.decimals, 6)} ${info.symbol}`);
    tx.submit({ functionName: "approve", args: [sp.value, value.value] });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4" data-testid="approve-form">
      <Field
        label="Spender"
        name="spender"
        placeholder="0x…"
        value={spender}
        onChange={(e) => setSpender(e.target.value)}
        onBlur={() => spender && setShowErrors(true)}
        error={showErrors ? spError : undefined}
        disabled={tx.busy}
        hint={
          sp.ok && !spError && ready ? (
            <span className="tabular" data-testid="current-allowance">
              Current{" "}
              {current.data === undefined ? <Skeleton className="h-3 w-10 align-middle" /> : formatTokenAmount(current.data, info.decimals, 4)}
            </span>
          ) : undefined
        }
      />
      <Field
        label="Allowance"
        name="approve-amount"
        inputMode="decimal"
        placeholder="0.0"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        error={showErrors && !value.ok ? value.error : undefined}
        disabled={tx.busy}
        hint="Replaces the current allowance · 0 revokes"
      />
      <Button type="submit" className="w-full" disabled={!ready || tx.busy}>
        {!ready ? "Connect wallet to approve" : tx.status.kind === "signing" ? "Confirm in wallet…" : tx.status.kind === "pending" ? "Approving…" : "Approve"}
      </Button>
      <TxStatusView status={tx.status} successText={lastApproved} onDismiss={tx.reset} />
    </form>
  );
}

/** Read-only: look up allowance(owner, spender) for any pair. */
export function AllowanceInspector({ info }: { info: TokenInfo }) {
  const { address } = useWalletState();
  const [owner, setOwner] = useState("");
  const [spender, setSpender] = useState("");

  const ownerInput = owner.trim() === "" && address ? address : owner;
  const o = parseAddressInput(ownerInput);
  const s = parseAddressInput(spender);
  const allowance = useAllowance(o.ok ? o.value : undefined, s.ok ? s.value : undefined);

  return (
    <div className="space-y-4" data-testid="allowance-inspector">
      <Field
        label="Owner"
        name="inspect-owner"
        placeholder={address ?? "0x…"}
        value={owner}
        onChange={(e) => setOwner(e.target.value)}
        error={owner !== "" && !o.ok ? o.error : undefined}
        hint={address && owner === "" ? "Defaults to your wallet" : undefined}
      />
      <Field
        label="Spender"
        name="inspect-spender"
        placeholder="0x…"
        value={spender}
        onChange={(e) => setSpender(e.target.value)}
        error={spender !== "" && !s.ok ? s.error : undefined}
      />
      <div className="flex items-center justify-between rounded-lg border border-line bg-canvas px-3.5 py-3">
        <span className="text-[13px] text-ink-3">Allowance</span>
        <span className="tabular font-mono text-sm text-ink" data-testid="inspected-allowance">
          {!o.ok || !s.ok
            ? "—"
            : allowance.isError
              ? "Error"
              : allowance.data === undefined
                ? <Skeleton className="h-4 w-16" />
                : `${formatTokenAmount(allowance.data, info.decimals, 6)} ${info.symbol}`}
        </span>
      </div>
    </div>
  );
}
