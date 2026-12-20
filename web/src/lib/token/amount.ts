import { formatUnits, parseUnits } from "viem";

/**
 * Token amounts are always bigint base units. User input is validated as a
 * decimal string and converted with viem's string-based parseUnits — no
 * JavaScript floating point is ever involved.
 */

export type AmountResult =
  | { ok: true; value: bigint }
  | { ok: false; error: string };

export function parseTokenAmount(
  input: string,
  decimals: number,
  opts: { allowZero?: boolean; max?: bigint } = {},
): AmountResult {
  const text = input.trim().replace(/,/g, "");
  if (text === "") return { ok: false, error: "Enter an amount" };
  if (!/^\d*\.?\d*$/.test(text) || text === ".") {
    return { ok: false, error: "Use digits and an optional decimal point" };
  }
  const fraction = text.split(".")[1] ?? "";
  if (fraction.length > decimals) {
    return { ok: false, error: `At most ${decimals} decimal places` };
  }
  const value = parseUnits(text, decimals);
  if (value === 0n && !opts.allowZero) {
    return { ok: false, error: "Amount must be greater than 0" };
  }
  if (opts.max !== undefined && value > opts.max) {
    return { ok: false, error: "Amount exceeds your balance" };
  }
  return { ok: true, value };
}

/** Full-precision decimal string (no rounding). */
export function toDecimalString(value: bigint, decimals: number): string {
  return formatUnits(value, decimals);
}

/**
 * Display formatting with thousands separators, truncating (never rounding up)
 * to `maxFraction` digits. Pure string manipulation on the bigint result.
 */
export function formatTokenAmount(
  value: bigint,
  decimals: number,
  maxFraction = 4,
): string {
  const negative = value < 0n;
  const [whole, frac = ""] = formatUnits(negative ? -value : value, decimals).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const trimmed = frac.slice(0, maxFraction).replace(/0+$/, "");
  const out = trimmed ? `${grouped}.${trimmed}` : grouped;
  if (!trimmed && frac.length > 0 && /[1-9]/.test(frac) && whole === "0") {
    return `${negative ? "-" : ""}<0.${"0".repeat(Math.max(maxFraction - 1, 0))}1`;
  }
  return negative ? `-${out}` : out;
}
