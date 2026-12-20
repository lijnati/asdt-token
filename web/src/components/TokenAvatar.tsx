import { cx } from "./ui/primitives";

/** Deterministic, generated logo: the symbol's first letter on a hue derived from the address. */
export function TokenAvatar({ symbol, seed, className = "size-10 text-base" }: { symbol: string; seed: string; className?: string }) {
  let h = 0;
  for (const ch of seed.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const hue = h % 360;
  const letter = (symbol.trim()[0] ?? "?").toUpperCase();
  return (
    <span
      aria-hidden
      className={cx("inline-flex shrink-0 items-center justify-center rounded-xl font-semibold text-[#05100b]", className)}
      style={{ background: `linear-gradient(135deg, hsl(${hue} 70% 72%), hsl(${(hue + 40) % 360} 60% 48%))` }}
    >
      {letter}
    </span>
  );
}
