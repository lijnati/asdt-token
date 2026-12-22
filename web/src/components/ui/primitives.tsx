"use client";

import Link from "next/link";
import { useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

/** Pale tile on the page, white panel on the sky. */
export function Card({ tone = "tile", className, children }: { tone?: "tile" | "paper" | "dark"; className?: string; children: ReactNode }) {
  return (
    <section className={cx("min-w-0 rounded-tile", tone === "tile" && "bg-surface", tone === "paper" && "on-paper bg-canvas", tone === "dark" && "bg-[#06120d] text-white", className)}>
      {children}
    </section>
  );
}

export function CardHeader({ title, description, right }: { title: string; description?: string; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 px-5 pt-5 sm:px-6 sm:pt-6">
      <div className="min-w-0">
        <h2 className="display text-2xl leading-tight">{title}</h2>
        {description && <p className="mt-1.5 text-[15px] opacity-80">{description}</p>}
      </div>
      {right}
    </div>
  );
}

type Look = { variant?: "primary" | "dark" | "secondary" | "ghost"; size?: "sm" | "md"; arrow?: boolean };

function buttonClass({ variant = "primary", size = "md", arrow }: Look, className?: string) {
  return cx(
    "group/b label-mono inline-flex shrink-0 items-center gap-3 rounded-full transition-[background-color,border-color,scale] active:scale-[0.98]",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
    "disabled:cursor-not-allowed disabled:active:scale-100",
    arrow ? "justify-between text-left disabled:justify-center" : "justify-center whitespace-nowrap",
    size === "md" ? "min-h-[50px] text-[13px]" : "min-h-11",
    size === "md" ? (arrow ? "pr-[5px] pl-[22px] disabled:px-[22px]" : "px-[22px]") : "px-4",
    variant === "primary" && "bg-accent text-accent-ink hover:bg-[#5be5ab] disabled:bg-surface-2 disabled:text-ink-3",
    variant === "dark" && "bg-[#06120d] text-white hover:bg-[#16271f] disabled:opacity-50",
    variant === "secondary" && "border border-line-strong text-ink hover:border-ink disabled:opacity-50",
    variant === "ghost" && "text-ink-2 hover:bg-surface-2 hover:text-ink disabled:opacity-50",
    className,
  );
}

function Disc({ variant }: Look) {
  return (
    <span aria-hidden className={cx("grid size-10 shrink-0 place-items-center rounded-full group-disabled/b:hidden", variant === "dark" ? "bg-accent text-accent-ink" : "bg-[#06120d] text-white")}>
      <svg viewBox="0 0 16 16" className="size-[15px] transition-transform duration-300 group-hover/b:translate-x-0.5 group-hover/b:-translate-y-0.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 12.5 12.5 3.5M5.5 3.5h7v7" /></svg>
    </span>
  );
}

export function Button({ variant, size, arrow, className, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & Look) {
  return (
    <button {...props} className={buttonClass({ variant, size, arrow }, className)}>
      {children}
      {arrow && <Disc variant={variant} />}
    </button>
  );
}

export function ButtonLink({ href, variant, size, arrow = true, className, children }: Look & { href: string; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className={buttonClass({ variant, size, arrow }, className)}>
      {children}
      {arrow && <Disc variant={variant} />}
    </Link>
  );
}

/** Two or more choices sharing one track. The caller sets the ARIA on each. */
export const segments = "inline-flex w-fit rounded-full bg-surface-2 p-1";
export const segment = (on: boolean) =>
  cx(
    "inline-flex min-h-10 items-center justify-center rounded-full px-4 text-sm whitespace-nowrap transition-colors disabled:opacity-40",
    "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink",
    on ? "bg-canvas text-[#06120d]" : "text-ink-2 hover:text-ink",
  );

/** Small standing of a thing: "Community token", "Not eligible". */
export function Tag({ tone = "ok", children, ...props }: { tone?: "ok" | "bad"; children: ReactNode; "data-testid"?: string }) {
  return <span {...props} className={cx("inline-flex shrink-0 rounded-full px-3 py-1 text-[13px]", tone === "ok" ? "bg-accent text-accent-ink" : "bg-bad text-white")}>{children}</span>;
}

/** Something the visitor should read before going on. */
export function Notice({ tone, className, children, ...props }: { tone: "warn" | "bad" | "info"; className?: string; children: ReactNode; role?: "alert" | "status"; "data-testid"?: string }) {
  return (
    <div {...props} className={cx("on-paper rounded-cell px-5 py-4 text-[15px]", tone === "warn" ? "bg-[#ffe9c2]" : tone === "bad" ? "bg-[#fde0dd]" : "bg-surface", className)}>
      {children}
    </div>
  );
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hint?: ReactNode;
  trailing?: ReactNode;
};

export function Field({ label, error, hint, trailing, id, className, ...props }: FieldProps) {
  const inputId = id ?? props.name;
  return (
    <div className={className}>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3">
        <label htmlFor={inputId} className="text-[15px] text-ink">
          {label}
        </label>
        {hint && <div className="text-[13px] text-ink-3">{hint}</div>}
      </div>
      <div
        className={cx(
          "flex h-[52px] items-center rounded-cell border bg-canvas transition-shadow focus-within:border-ink focus-within:ring-1 focus-within:ring-ink",
          error ? "border-bad" : "border-line-strong",
        )}
      >
        <input
          id={inputId}
          {...props}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className={cx(
            "h-full min-w-0 flex-1 rounded-cell bg-transparent px-4 text-base text-ink outline-none placeholder:text-ink-3",
            props.placeholder?.startsWith("0x") && "font-mono text-[15px]",
          )}
          autoComplete="off"
          spellCheck={false}
        />
        {trailing && <div className="pr-1.5">{trailing}</div>}
      </div>
      {error && (
        <p id={`${inputId}-error`} role="alert" className="mt-2 text-sm text-bad">
          {error}
        </p>
      )}
    </div>
  );
}

export function Dot({ tone }: { tone: "ok" | "warn" | "bad" | "idle" }) {
  return (
    <span
      aria-hidden
      className={cx(
        "inline-block size-2 shrink-0 rounded-full",
        tone === "ok" && "bg-ok",
        tone === "warn" && "bg-warn",
        tone === "bad" && "bg-bad",
        tone === "idle" && "bg-ink-3",
      )}
    />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <span className={cx("inline-block animate-pulse rounded-cell bg-surface-2", className)} />;
}

export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={label}
      title={copied ? "Copied" : label}
      onClick={() => {
        void navigator.clipboard?.writeText(value).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1200);
        });
      }}
      className="relative inline-flex size-8 shrink-0 before:absolute before:-inset-1.5 items-center justify-center rounded-full text-ink-3 hover:bg-surface-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
    >
      {copied ? (
        <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 8.5 6.5 12 13 4.5" /></svg>
      ) : (
        <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="5" y="5" width="8.5" height="8.5" rx="1.5" /><path d="M10.5 5V3.5A1.5 1.5 0 0 0 9 2H3.5A1.5 1.5 0 0 0 2 3.5V9a1.5 1.5 0 0 0 1.5 1.5H5" /></svg>
      )}
    </button>
  );
}

export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink hover:decoration-ink"
    >
      {children}
      <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M6 3h7v7M13 3 4 12" /></svg>
    </a>
  );
}
