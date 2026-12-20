import { erc20Abi, formatUnits, parseAbi, toFunctionSelector, type Address, type PublicClient } from "viem";

/**
 * Report card for a submitted token. Everything is read live from the chain
 * (plus Etherscan's verification status), so the result can't go stale.
 */
export type Level = "pass" | "info" | "warn" | "fail";
export type CheckItem = { id: string; label: string; level: Level; detail?: string };

export type TokenFacts = {
  name: string;
  symbol: string;
  decimals: number;
  totalSupply: bigint;
  owner?: Address | null; // null = renounced (zero address); undefined = no owner()
  cap?: bigint;
  features: { burnable: boolean; mintable: boolean; pausable: boolean; permit: boolean; votes: boolean };
};

export type Report = {
  facts?: TokenFacts;
  items: CheckItem[];
  /** True when the token may be listed in the gallery. */
  eligible: boolean;
};

const sel = (sig: string) => toFunctionSelector(`function ${sig}`).slice(2);

/** Functions typical of fee/tax or blacklist tokens — red flags for a student token. */
const RISKY: [string, string][] = [
  ["blacklist(address)", "blacklist"],
  ["addToBlacklist(address)", "blacklist"],
  ["setBlacklist(address,bool)", "blacklist"],
  ["blockAddress(address)", "blacklist"],
  ["setFee(uint256)", "transfer fee"],
  ["setTaxFee(uint256)", "transfer fee"],
  ["setFees(uint256,uint256)", "transfer fee"],
  ["setBuyFee(uint256)", "transfer fee"],
  ["setSellFee(uint256)", "transfer fee"],
  ["excludeFromFee(address)", "transfer fee"],
  ["setMaxTxAmount(uint256)", "transfer limit"],
  ["upgradeTo(address)", "upgradeability"],
  ["upgradeToAndCall(address,bytes)", "upgradeability"],
];

const FEATURE_SIGS = {
  burnable: "burn(uint256)",
  mintable: "mint(address,uint256)",
  pausable: "pause()",
  permit: "permit(address,address,uint256,uint256,uint8,bytes32,bytes32)",
  votes: "delegate(address)",
} as const;

/** True if the runtime bytecode contains `PUSH4 <selector>` (how solc dispatches functions). */
function hasSelector(code: string, signature: string) {
  return code.includes("63" + sel(signature));
}

const EIP1967_IMPL = "0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc";
const extraAbi = parseAbi(["function owner() view returns (address)", "function cap() view returns (uint256)"]);

export type VerifiedStatus = { verified: boolean | null; contractName?: string; reason?: string };

export async function runChecks(
  client: PublicClient,
  token: Address,
  verification: Promise<VerifiedStatus>,
): Promise<Report> {
  const items: CheckItem[] = [];
  const code = (await client.getCode({ address: token })) ?? "0x";
  if (code === "0x") {
    return { items: [{ id: "code", label: "Contract exists", level: "fail", detail: "No contract at this address on this network." }], eligible: false };
  }
  const lower = code.toLowerCase();

  // 1. ERC-20 interface
  const read = <T,>(fn: "name" | "symbol" | "decimals" | "totalSupply") =>
    client.readContract({ address: token, abi: erc20Abi, functionName: fn }) as Promise<T>;
  let facts: TokenFacts | undefined;
  try {
    const [name, symbol, decimals, totalSupply] = await Promise.all([
      read<string>("name"), read<string>("symbol"), read<number>("decimals"), read<bigint>("totalSupply"),
    ]);
    await client.readContract({ address: token, abi: erc20Abi, functionName: "balanceOf", args: [token] });
    await client.readContract({ address: token, abi: erc20Abi, functionName: "allowance", args: [token, token] });
    const features = {
      burnable: hasSelector(lower, FEATURE_SIGS.burnable),
      mintable: hasSelector(lower, FEATURE_SIGS.mintable),
      pausable: hasSelector(lower, FEATURE_SIGS.pausable),
      permit: hasSelector(lower, FEATURE_SIGS.permit),
      votes: hasSelector(lower, FEATURE_SIGS.votes),
    };
    facts = { name, symbol, decimals, totalSupply, features };
    const owner = await client.readContract({ address: token, abi: extraAbi, functionName: "owner" }).catch(() => undefined);
    if (owner !== undefined) facts.owner = /^0x0{40}$/i.test(owner) ? null : owner;
    const cap = await client.readContract({ address: token, abi: extraAbi, functionName: "cap" }).catch(() => undefined);
    if (cap !== undefined) facts.cap = cap;
    items.push({ id: "erc20", label: "Standard ERC-20 interface", level: "pass", detail: `${name} (${symbol}), ${decimals} decimals` });
  } catch {
    items.push({ id: "erc20", label: "Standard ERC-20 interface", level: "fail", detail: "name/symbol/decimals/totalSupply/balanceOf/allowance didn't all respond." });
  }

  // 2. Proxy / upgradeability
  const implSlot = await client.getStorageAt({ address: token, slot: EIP1967_IMPL }).catch(() => undefined);
  // EIP-1967 proxies keep the implementation in a fixed slot; EIP-1167 clones have a fixed prefix.
  const isProxy = Boolean(implSlot && !/^0x0*$/.test(implSlot)) || lower.startsWith("0x363d3d373d3d3d363d73");
  items.push(
    isProxy
      ? { id: "proxy", label: "Not upgradeable", level: "fail", detail: "Looks like a proxy — the code can be swapped after submission." }
      : { id: "proxy", label: "Not upgradeable", level: "pass" },
  );

  // 3. Risky functions
  const risky = [...new Set(RISKY.filter(([sig]) => hasSelector(lower, sig)).map(([, kind]) => kind))];
  items.push(
    risky.length
      ? { id: "risky", label: "No fees, blacklists or transfer limits", level: "fail", detail: `Found: ${risky.join(", ")}.` }
      : { id: "risky", label: "No fees, blacklists or transfer limits", level: "pass" },
  );

  // 4. Owner powers (informational)
  if (facts) {
    const f = facts.features;
    if (f.mintable) {
      items.push(
        facts.cap !== undefined
          ? { id: "mint", label: "Minting is capped", level: "pass", detail: `Cap ${Number(formatUnits(facts.cap, facts.decimals)).toLocaleString("en-US")} ${facts.symbol}` }
          : { id: "mint", label: "Minting is capped", level: "warn", detail: "mint() exists but no cap() — supply can grow without limit." },
      );
    } else items.push({ id: "mint", label: "Fixed supply", level: "pass", detail: "No mint function." });
    if (f.pausable) items.push({ id: "pause", label: "Pausable", level: "info", detail: "An admin can freeze all transfers." });
    if (facts.owner !== undefined)
      items.push({
        id: "owner",
        label: "Admin",
        level: "info",
        detail: facts.owner === null ? "Ownership renounced." : `Owner ${facts.owner.slice(0, 6)}…${facts.owner.slice(-4)}`,
      });
  }

  // 5. Source verified on Etherscan
  const v = await verification.catch(() => ({ verified: null, reason: "Couldn't reach Etherscan" }) as VerifiedStatus);
  items.push(
    v.verified === true
      ? { id: "verified", label: "Source verified on Etherscan", level: "pass", detail: v.contractName }
      : v.verified === false
        ? { id: "verified", label: "Source verified on Etherscan", level: "fail", detail: "Run npm run verify:sepolia first." }
        : { id: "verified", label: "Source verified on Etherscan", level: "warn", detail: v.reason ?? "Status unavailable" },
  );

  const eligible = Boolean(facts) && !items.some((i) => i.level === "fail");
  return { facts, items, eligible };
}

/** Compare a deployed token with the kit's asdt-build.json. */
export function matchSpec(facts: TokenFacts, spec: unknown): CheckItem[] {
  const s = spec as Partial<{ name: string; symbol: string; decimals: number; initialSupply: string; cap: string | null; features: Record<string, boolean> }>;
  if (!s || typeof s !== "object" || typeof s.name !== "string") {
    return [{ id: "spec", label: "Spec file", level: "fail", detail: "Not a valid asdt-build.json" }];
  }
  const out: CheckItem[] = [];
  const eq = (id: string, label: string, ok: boolean, detail: string) => out.push({ id, label, level: ok ? "pass" : "warn", detail });
  eq("spec-name", "Name matches spec", facts.name === s.name, `${facts.name} vs ${s.name}`);
  eq("spec-symbol", "Symbol matches spec", facts.symbol === s.symbol, `${facts.symbol} vs ${s.symbol}`);
  eq("spec-decimals", "Decimals match spec", facts.decimals === s.decimals, `${facts.decimals} vs ${s.decimals}`);
  if (s.initialSupply && !s.features?.mintable && !s.features?.burnable) {
    const want = BigInt(s.initialSupply) * 10n ** BigInt(facts.decimals);
    eq("spec-supply", "Supply matches spec", facts.totalSupply === want, `${formatUnits(facts.totalSupply, facts.decimals)} vs ${s.initialSupply}`);
  }
  for (const k of ["burnable", "mintable", "pausable", "permit", "votes"] as const) {
    if (!s.features) break;
    const want = Boolean(s.features[k]);
    if (want !== facts.features[k]) eq(`spec-${k}`, `Feature “${k}”`, false, want ? "Required by spec but not found" : "Found but not in spec");
  }
  if (out.every((i) => i.level === "pass")) return [{ id: "spec", label: "Matches your /build spec", level: "pass" }];
  return out;
}
