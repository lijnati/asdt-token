"use client";

import type { TxStatus } from "@/hooks/useTokenTransaction";
import { txExplorerUrl } from "@/lib/config/chains";
import { shortAddress } from "@/lib/token/address";

import { CopyButton, ExternalLink, cx } from "./ui/primitives";

export function TxStatusView({ status, successText, onDismiss }: { status: TxStatus; successText: string; onDismiss: () => void }) {
  if (status.kind === "idle") return null;
  const hash = "hash" in status ? status.hash : undefined;
  const url = hash ? txExplorerUrl(hash) : undefined;

  const tone =
    status.kind === "success" ? "border-ok/25 bg-ok/[0.05]" : status.kind === "failed" ? "border-bad/25 bg-bad/[0.05]" : "border-line-strong bg-surface-2";

  return (
    <div role="status" aria-live="polite" data-testid="tx-status" data-state={status.kind} className={cx("rounded-lg border px-3.5 py-3 text-[13px]", tone)}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <StatusIcon kind={status.kind} />
          <div>
            <p className="font-medium text-ink">
              {status.kind === "signing" && "Confirm in your wallet"}
              {status.kind === "pending" && "Transaction submitted — waiting for confirmation"}
              {status.kind === "success" && successText}
              {status.kind === "failed" && "Transaction failed"}
            </p>
            {status.kind === "failed" && <p className="mt-0.5 text-ink-2">{status.message}</p>}
            {status.kind === "success" && <p className="mt-0.5 text-ink-3">Confirmed in block {status.blockNumber.toString()}</p>}
            {hash && (
              <p className="mt-1 flex items-center gap-1 font-mono text-xs text-ink-3">
                {url ? <ExternalLink href={url}>{shortAddress(hash, 8)}</ExternalLink> : <span>{shortAddress(hash, 8)}</span>}
                <CopyButton value={hash} label="Copy transaction hash" />
              </p>
            )}
          </div>
        </div>
        {(status.kind === "success" || status.kind === "failed") && (
          <button type="button" onClick={onDismiss} className="text-xs text-ink-3 hover:text-ink">
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}

function StatusIcon({ kind }: { kind: TxStatus["kind"] }) {
  if (kind === "signing" || kind === "pending") {
    return <span aria-hidden className="mt-0.5 size-3.5 shrink-0 animate-spin rounded-full border-[1.5px] border-ink-3 border-t-ink" />;
  }
  if (kind === "success") {
    return (
      <svg aria-hidden viewBox="0 0 16 16" className="mt-0.5 size-3.5 shrink-0 text-ok" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 8.5 6.5 12 13 4.5" /></svg>
    );
  }
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="mt-0.5 size-3.5 shrink-0 text-bad" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4l8 8M12 4l-8 8" /></svg>
  );
}
