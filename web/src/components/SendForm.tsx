"use client";

import { useCallback, useState, type FormEvent } from "react";

import type { TokenInfo } from "@/hooks/useTokenInfo";
import { useTokenBalance } from "@/hooks/useTokenReads";
import { useTokenTransaction } from "@/hooks/useTokenTransaction";
import { useWalletState } from "@/hooks/useWalletState";
import { formatTokenAmount, parseTokenAmount, toDecimalString } from "@/lib/token/amount";
import { parseAddressInput } from "@/lib/token/address";

import { TxStatusView } from "./TxStatusView";
import { Button, Field } from "./ui/primitives";

export function SendForm({ info }: { info: TokenInfo }) {
  const { address, ready } = useWalletState();
  const balance = useTokenBalance(ready ? address : undefined);
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const [lastSent, setLastSent] = useState("");

  const clear = useCallback(() => {
    setRecipient("");
    setAmount("");
    setShowErrors(false);
  }, []);
  const tx = useTokenTransaction(clear);

  const to = parseAddressInput(recipient);
  const toError = !to.ok ? to.error : to.value === address ? "You can't send to your own address" : undefined;
  const value = parseTokenAmount(amount, info.decimals, { max: balance.data });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setShowErrors(true);
    if (!ready || toError || !to.ok || !value.ok) return;
    setLastSent(`${formatTokenAmount(value.value, info.decimals, 6)} ${info.symbol}`);
    tx.submit({ functionName: "transfer", args: [to.value, value.value] });
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5" data-testid="send-form">
      <Field
        label="Recipient"
        name="recipient"
        placeholder="0x…"
        value={recipient}
        onChange={(e) => setRecipient(e.target.value)}
        onBlur={() => recipient && setShowErrors(true)}
        error={showErrors ? toError : undefined}
        disabled={tx.busy}
      />
      <Field
        label="Amount"
        name="amount"
        inputMode="decimal"
        placeholder="0.0"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        error={showErrors && !value.ok ? value.error : undefined}
        disabled={tx.busy}
        hint={
          balance.data !== undefined && (
            <span className="tabular">Balance {formatTokenAmount(balance.data, info.decimals, 4)}</span>
          )
        }
        trailing={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-10"
            disabled={!ready || balance.data === undefined || tx.busy}
            onClick={() => balance.data !== undefined && setAmount(toDecimalString(balance.data, info.decimals))}
          >
            Max
          </Button>
        }
      />
      <Button type="submit" arrow className="w-full" disabled={!ready || tx.busy}>
        {!ready ? "Connect wallet to send" : tx.status.kind === "signing" ? "Confirm in wallet…" : tx.status.kind === "pending" ? "Sending…" : `Send ${info.symbol}`}
      </Button>
      <TxStatusView status={tx.status} successText={`Sent ${lastSent}`} onDismiss={tx.reset} />
    </form>
  );
}
