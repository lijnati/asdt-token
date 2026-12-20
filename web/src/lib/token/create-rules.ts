import { parseUnits } from "viem";

/**
 * Client-side mirror of ASDTTokenFactory's on-chain rules, so users get
 * instant feedback. The contract enforces the same limits again.
 */
export const RULES = {
  maxNameBytes: 32,
  minSymbol: 2,
  maxSymbol: 11,
  maxDecimals: 18,
  maxWholeSupply: 1_000_000_000n,
} as const;

const enc = new TextEncoder();

export function validateName(name: string): string | undefined {
  if (name.length === 0) return "Enter a name";
  if (name !== name.trim()) return "Remove leading or trailing spaces";
  if (enc.encode(name).length > RULES.maxNameBytes) return `At most ${RULES.maxNameBytes} bytes`;
  if (/[\u0000-\u001f\u007f]/.test(name)) return "Control characters are not allowed";
  return undefined;
}

export function validateSymbol(symbol: string): string | undefined {
  if (symbol.length === 0) return "Enter a symbol";
  if (!/^[A-Z0-9]+$/.test(symbol)) return "Use A–Z and 0–9 only";
  if (symbol.length < RULES.minSymbol || symbol.length > RULES.maxSymbol) {
    return `${RULES.minSymbol}–${RULES.maxSymbol} characters`;
  }
  return undefined;
}

export function maxSupplyBaseUnits(decimals: number): bigint {
  return parseUnits(RULES.maxWholeSupply.toString(), decimals);
}

/** Symbols that could be mistaken for well-known tokens. */
const RESERVED = new Set(["ASDT", "ETH", "WETH", "BTC", "WBTC", "USDC", "USDT", "DAI", "BNB", "SOL", "MATIC", "POL", "LINK", "UNI", "ARB", "OP"]);

export function symbolWarning(symbol: string): string | undefined {
  return RESERVED.has(symbol) ? `${symbol} is a well-known token symbol. Consider something unique to avoid confusion.` : undefined;
}
