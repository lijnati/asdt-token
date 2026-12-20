import { getAddress, isAddress, type Address } from "viem";

/**
 * Centralised, validated public configuration.
 *
 * Next.js only inlines NEXT_PUBLIC_* variables when they are referenced
 * literally (process.env.NEXT_PUBLIC_X), so every variable is read explicitly
 * below. Nothing here is secret: these values are shipped to the browser.
 */

export type TargetChain = "localhost" | "sepolia";

function parseChain(value: string | undefined): TargetChain {
  return value === "sepolia" ? "sepolia" : "localhost";
}

function parseAddress(value: string | undefined): Address | undefined {
  if (!value) return undefined;
  return isAddress(value, { strict: false }) ? getAddress(value) : undefined;
}

function parseBlock(value: string | undefined): bigint {
  if (!value || !/^\d+$/.test(value)) return 0n;
  return BigInt(value);
}

function parsePositiveInt(value: string | undefined, fallback: bigint): bigint {
  if (!value || !/^[1-9]\d*$/.test(value)) return fallback;
  return BigInt(value);
}

const rawAddress = process.env.NEXT_PUBLIC_ASDT_ADDRESS;

export const env = {
  chain: parseChain(process.env.NEXT_PUBLIC_CHAIN),
  localRpcUrl: process.env.NEXT_PUBLIC_LOCAL_RPC_URL || "http://127.0.0.1:8545",
  /** Optional; falls back to viem's default public Sepolia RPC. */
  sepoliaRpcUrl: process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL || undefined,
  tokenAddress: parseAddress(rawAddress),
  /** Set when an address was provided but is not a valid address. */
  tokenAddressInvalid: Boolean(rawAddress) && !parseAddress(rawAddress),
  /** First block to scan for Transfer logs (the deployment block). */
  deployBlock: parseBlock(process.env.NEXT_PUBLIC_ASDT_DEPLOY_BLOCK),
  factoryAddress: parseAddress(process.env.NEXT_PUBLIC_FACTORY_ADDRESS),
  factoryDeployBlock: parseBlock(process.env.NEXT_PUBLIC_FACTORY_DEPLOY_BLOCK),
  buildRegistryAddress: parseAddress(process.env.NEXT_PUBLIC_BUILD_REGISTRY_ADDRESS),
  buildRegistryDeployBlock: parseBlock(process.env.NEXT_PUBLIC_BUILD_REGISTRY_DEPLOY_BLOCK),
  /** Max block span per eth_getLogs request (public RPCs often cap this). */
  logBlockRange: parsePositiveInt(process.env.NEXT_PUBLIC_LOG_BLOCK_RANGE, 2_000n),
} as const;
