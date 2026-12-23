import { RULES, validateName, validateSymbol } from "@/lib/token/create-rules";

export type AgentId = "claude-code" | "cursor" | "antigravity" | "opencode";

export const AGENTS: { id: AgentId; label: string; file: string; launch: string }[] = [
  { id: "claude-code", label: "Claude Code", file: "CLAUDE.md", launch: "claude" },
  // Cursor was renamed Grok Build on 30 Nov 2026. It still reads .cursor/rules; the id stays so kits made before the rename keep working.
  { id: "cursor", label: "Grok Build", file: ".cursor/rules/asdt-token.mdc", launch: "Open the folder in Grok Build" },
  { id: "antigravity", label: "Antigravity", file: "AGENTS.md", launch: "Open the folder in Antigravity" },
  { id: "opencode", label: "OpenCode", file: "AGENTS.md", launch: "opencode" },
];

/**
 * Feature set offered on /build. Deliberately excludes patterns commonly used
 * in scam tokens (transfer fees/taxes, blacklists, upgradeable proxies,
 * uncapped minting) — the submit checks flag those if they show up anyway.
 */
export type Features = {
  burnable: boolean;
  pausable: boolean;
  permit: boolean;
  votes: boolean;
  /** Owner may mint more, up to `cap` whole tokens. */
  mintable: boolean;
};

export type BuildSpec = {
  name: string;
  symbol: string;
  decimals: number;
  /** Whole tokens minted to the deployer. */
  initialSupply: string;
  /** Whole tokens; only used when mintable. */
  cap: string;
  features: Features;
  /** Explain-as-you-go (learning) vs. just build. */
  mode: "learn" | "build";
  agent: AgentId;
};

export const DEFAULT_SPEC: BuildSpec = {
  name: "",
  symbol: "",
  decimals: 18,
  initialSupply: "1000000",
  cap: "10000000",
  features: { burnable: true, pausable: false, permit: true, votes: false, mintable: false },
  mode: "learn",
  agent: "claude-code",
};

export const FEATURE_INFO: { key: keyof Features; label: string; detail: string }[] = [
  { key: "burnable", label: "Burnable", detail: "Holders can destroy their own tokens, reducing total supply." },
  { key: "permit", label: "Permit (EIP-2612)", detail: "Gasless approvals via signatures — used by modern DeFi apps." },
  { key: "mintable", label: "Capped minting", detail: "The owner can mint more later, but never beyond a hard cap." },
  { key: "pausable", label: "Pausable", detail: "The owner can freeze all transfers in an emergency." },
  { key: "votes", label: "Governance votes", detail: "Delegation and vote checkpoints (ERC20Votes) for DAOs." },
];

export const needsOwner = (f: Features) => f.mintable || f.pausable;

const WHOLE = /^[1-9]\d{0,9}$/;

export type SpecErrors = Partial<Record<"name" | "symbol" | "decimals" | "initialSupply" | "cap", string>>;

export function validateSpec(s: BuildSpec): SpecErrors {
  const e: SpecErrors = {};
  const n = validateName(s.name);
  if (n) e.name = n;
  const sym = validateSymbol(s.symbol);
  if (sym) e.symbol = sym;
  if (!Number.isInteger(s.decimals) || s.decimals < 0 || s.decimals > RULES.maxDecimals) e.decimals = "0–18";
  if (!WHOLE.test(s.initialSupply) || BigInt(s.initialSupply) > RULES.maxWholeSupply) e.initialSupply = "1 – 1,000,000,000 whole tokens";
  if (s.features.mintable) {
    if (!WHOLE.test(s.cap) || BigInt(s.cap) > RULES.maxWholeSupply * 10n) e.cap = "1 – 10,000,000,000 whole tokens";
    else if (!e.initialSupply && BigInt(s.cap) < BigInt(s.initialSupply)) e.cap = "Cap must be ≥ initial supply";
  }
  return e;
}

/** Solidity contract name derived from the token name, e.g. "Robotics Club Token" → "RoboticsClubToken". */
export function contractName(name: string): string {
  const pascal = name
    .normalize("NFKD")
    .replace(/[^A-Za-z0-9 ]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join("");
  return /^[A-Za-z]/.test(pascal) ? pascal.slice(0, 40) : `Token${pascal}`.slice(0, 40) || "MyToken";
}

export function slug(symbol: string) {
  return `${symbol.toLowerCase() || "token"}-token`;
}

/** Machine-readable spec shipped in the kit (asdt-build.json) and used to match submissions. */
export function specJson(s: BuildSpec) {
  return {
    $schema: "asdt-build/v1",
    contractName: contractName(s.name),
    name: s.name,
    symbol: s.symbol,
    decimals: s.decimals,
    initialSupply: s.initialSupply,
    cap: s.features.mintable ? s.cap : null,
    features: s.features,
    owner: needsOwner(s.features) ? "Ownable (deployer)" : "none",
    network: "sepolia",
  };
}
