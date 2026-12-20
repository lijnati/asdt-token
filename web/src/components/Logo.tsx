import { useId } from "react";

/** ASDT mark: an "A" peak whose crossbar runs out like a ledger line, with a token dot. */
export function LogoMark({ className = "size-7" }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#86efc0" />
          <stop offset="1" stopColor="#0f9f68" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${id})`} />
      <path d="M8.5 23.5 16 8.5l7.5 15" fill="none" stroke="#03140c" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12.2 18.2h11.3" stroke="#03140c" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="25.2" cy="8.8" r="2.1" fill="#03140c" />
    </svg>
  );
}

export function Wordmark({ suffix }: { suffix?: string }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="text-[15px] font-semibold tracking-tight">ASDT</span>
      {suffix && <span className="hidden text-sm text-ink-3 sm:inline">{suffix}</span>}
    </span>
  );
}
