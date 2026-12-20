import { getAddress, isAddress, zeroAddress, type Address } from "viem";

export type AddressResult = { ok: true; value: Address } | { ok: false; error: string };

/**
 * Accepts lowercase/uppercase addresses; mixed-case input must carry a valid
 * EIP-55 checksum (a typo in a checksummed address is rejected).
 */
export function parseAddressInput(input: string): AddressResult {
  const text = input.trim();
  if (text === "") return { ok: false, error: "Enter an address" };
  if (!/^0x[0-9a-fA-F]{40}$/.test(text)) {
    return { ok: false, error: "Must be 0x followed by 40 hex characters" };
  }
  if (!isAddress(text)) return { ok: false, error: "Invalid checksum — check for typos" };
  const value = getAddress(text);
  if (value === zeroAddress) return { ok: false, error: "The zero address is not allowed" };
  return { ok: true, value };
}

export function shortAddress(address: string, chars = 4): string {
  return `${address.slice(0, 2 + chars)}…${address.slice(-chars)}`;
}
