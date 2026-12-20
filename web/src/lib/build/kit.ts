import { AGENTS, contractName, needsOwner, slug, specJson, type BuildSpec } from "./spec";

/**
 * Generates the starter kit for /build: a Hardhat 3 + OpenZeppelin 5 project
 * pre-wired like the ASDT repo, plus agent instructions, acceptance tests,
 * deploy/verify scripts and milestone prompts. Pure function → easy to test.
 */
export function generateKit(spec: BuildSpec): Record<string, string> {
  const C = contractName(spec.name);
  const agent = AGENTS.find((a) => a.id === spec.agent)!;
  const instructions = agentInstructions(spec);
  const files: Record<string, string> = {
    "package.json": packageJson(spec),
    "hardhat.config.ts": HARDHAT_CONFIG,
    "tsconfig.json": TSCONFIG,
    ".gitignore": "node_modules\nartifacts\ncache\ntypes\ncoverage\n.env\n.env.*\n!.env.example\n",
    ".env.example": ENV_EXAMPLE,
    "asdt-build.json": JSON.stringify(specJson(spec), null, 2) + "\n",
    "SPEC.md": specMd(spec),
    "PROMPTS.md": promptsMd(spec),
    "README.md": readme(spec),
    "SECURITY-CHECKLIST.md": SECURITY_CHECKLIST,
    "contracts/.gitkeep": "",
    [`test/${C}.acceptance.ts`]: acceptanceTest(spec),
    "scripts/deploy.ts": deployScript(C),
    "scripts/verify.mjs": VERIFY_SCRIPT,
  };
  // Every agent gets its native file; AGENTS.md is always present as the shared fallback.
  files["AGENTS.md"] = instructions;
  if (agent.file !== "AGENTS.md") {
    files[agent.file] =
      agent.id === "cursor"
        ? `---\ndescription: ASDT token build rules\nalwaysApply: true\n---\n\n${instructions}`
        : instructions;
  }
  return files;
}

export const kitRoot = (spec: BuildSpec) => slug(spec.symbol);

/* ------------------------------------------------------------------ */

function packageJson(spec: BuildSpec) {
  return (
    JSON.stringify(
      {
        name: slug(spec.symbol),
        version: "0.1.0",
        private: true,
        type: "module",
        scripts: {
          compile: "hardhat compile",
          test: "hardhat test",
          "deploy:local": "hardhat run scripts/deploy.ts --network hardhatMainnet",
          "deploy:sepolia": "hardhat run scripts/deploy.ts --network sepolia",
          "verify:sepolia": "node scripts/verify.mjs",
        },
        devDependencies: {
          "@nomicfoundation/hardhat-keystore": "^3.1.3",
          "@nomicfoundation/hardhat-toolbox-viem": "^5.0.7",
          "@nomicfoundation/hardhat-verify": "^3.1.6",
          "@types/node": "^22",
          hardhat: "^3.25.0",
          typescript: "~5.9",
          viem: "^2.58.14",
        },
        dependencies: { "@openzeppelin/contracts": "^5.6.1" },
      },
      null,
      2,
    ) + "\n"
  );
}

const HARDHAT_CONFIG = `import hardhatToolboxViemPlugin from "@nomicfoundation/hardhat-toolbox-viem";
import { configVariable, defineConfig } from "hardhat/config";

export default defineConfig({
  plugins: [hardhatToolboxViemPlugin],
  solidity: { version: "0.8.28" },
  networks: {
    hardhatMainnet: { type: "edr-simulated", chainType: "l1" },
    // Secrets come from the encrypted keystore (npx hardhat keystore set ...) or env vars.
    sepolia: {
      type: "http",
      chainType: "l1",
      url: configVariable("SEPOLIA_RPC_URL"),
      accounts: [configVariable("SEPOLIA_PRIVATE_KEY")],
    },
  },
  verify: { etherscan: { apiKey: configVariable("ETHERSCAN_API_KEY") } },
});
`;

const TSCONFIG = `{
  "compilerOptions": {
    "lib": ["es2023"],
    "module": "node16",
    "target": "es2022",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "moduleResolution": "node16",
    "outDir": "dist"
  }
}
`;

const ENV_EXAMPLE = `# Prefer the encrypted keystore over this file:
#   npx hardhat keystore set SEPOLIA_RPC_URL
#   npx hardhat keystore set SEPOLIA_PRIVATE_KEY
#   npx hardhat keystore set ETHERSCAN_API_KEY
# Never commit a real .env, and never paste a private key into an AI chat.
SEPOLIA_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
`;

/* ------------------------------------------------------------------ */

function featureLines(spec: BuildSpec): string[] {
  const f = spec.features;
  const lines = [
    `- Standard ERC-20 (OpenZeppelin \`ERC20\`): name **${spec.name}**, symbol **${spec.symbol}**, **${spec.decimals}** decimals.`,
    `- The constructor takes **no arguments** and mints **${spec.initialSupply}** whole tokens (\`${spec.initialSupply} * 10 ** ${spec.decimals}\` base units) to \`msg.sender\`.`,
  ];
  if (spec.decimals !== 18) lines.push(`- Override \`decimals()\` to return ${spec.decimals}.`);
  if (f.burnable) lines.push("- Burnable: inherit `ERC20Burnable` (`burn(uint256)`, `burnFrom(address,uint256)`).");
  if (f.permit) lines.push("- Permit: inherit `ERC20Permit` with the token name as the EIP-712 domain name.");
  if (f.mintable)
    lines.push(
      `- Capped minting: inherit \`ERC20Capped\` with cap **${spec.cap}** whole tokens and expose \`mint(address to, uint256 amount)\` restricted with \`onlyOwner\`.`,
    );
  if (f.pausable) lines.push("- Pausable: inherit `ERC20Pausable` and expose `pause()` / `unpause()` restricted with `onlyOwner`.");
  if (f.votes) lines.push("- Votes: inherit `ERC20Votes` (requires `ERC20Permit`/`Nonces`; use the default block-number clock).");
  if (needsOwner(f)) lines.push("- Ownership: inherit `Ownable` and pass `msg.sender` as the initial owner.");
  else lines.push("- No owner or admin role at all — nobody has special powers after deployment.");
  return lines;
}

function specMd(spec: BuildSpec) {
  const C = contractName(spec.name);
  return `# ${spec.name} (${spec.symbol}) — specification

Contract: \`contracts/${C}.sol\`, contract name \`${C}\`, Solidity \`^0.8.28\`, OpenZeppelin Contracts 5.x.

## Requirements
${featureLines(spec).join("\n")}

## Must NOT have
- No transfer fees, taxes, or rewards on transfer.
- No blacklist / whitelist / blocking of addresses.
- No proxy or upgradeability (no \`delegatecall\`, no UUPS / Transparent proxy).
- No hidden or extra privileged functions beyond the ones listed above.
- No \`selfdestruct\`, no ETH handling (no \`receive\` / \`payable\`).
- No hand-written ERC-20 logic: compose OpenZeppelin contracts only.

## Done when
1. \`npm test\` passes — including the provided \`test/${C}.acceptance.ts\` (do not weaken it).
2. Every feature above has its own extra tests (happy path + failure path).
3. SECURITY-CHECKLIST.md is answered in \`REVIEW.md\`.
4. Deployed to **Sepolia** with \`npm run deploy:sepolia\` and verified with \`npm run verify:sepolia\`.
5. Submitted at the ASDT platform's /build/submit page.
`;
}

function agentInstructions(spec: BuildSpec) {
  const C = contractName(spec.name);
  const teach =
    spec.mode === "learn"
      ? `## How to work with me
I'm a member of the ASTU blockchain team and I'm **learning**. Before each step, explain in 2–4 sentences what you're about to do and why (Solidity concepts, OpenZeppelin building blocks, what a test proves). After each milestone, stop and summarise what I should understand before we continue.`
      : `## How to work with me
Work efficiently: short explanations, but stop after each milestone and summarise what changed.`;
  return `# Project: ${spec.name} (${spec.symbol}) — ERC-20 on Sepolia

You are helping build a custom ERC-20 token. The full specification is in **SPEC.md** and the machine-readable version in **asdt-build.json**. Follow them exactly.

${teach}

## Rules (non-negotiable)
- Write the token in \`contracts/${C}.sol\` as contract \`${C}\`, composing **OpenZeppelin Contracts 5.x** (already in package.json). Never re-implement ERC-20 logic by hand.
- The constructor takes **no arguments** (the deploy and verify scripts rely on this).
- Implement exactly the features in SPEC.md — nothing more. No fees, blacklists, proxies, extra admin functions, or ETH handling.
- \`test/${C}.acceptance.ts\` is the acceptance test from the ASDT platform. Make it pass; **never edit or weaken it**. Add your own tests in separate files under \`test/\`.
- Tests use Hardhat 3 with \`node:test\` + viem (\`const { viem } = await network.create()\`). Follow the style of the acceptance test.
- **Secrets:** never ask for, print, write or commit private keys, mnemonics or API keys. Deployment secrets live in the Hardhat keystore (\`npx hardhat keystore set SEPOLIA_PRIVATE_KEY\`); the human runs that command themselves.
- Only deploy to **Sepolia** (testnet). Never mainnet.
- Don't change \`scripts/deploy.ts\`, \`scripts/verify.mjs\` or \`hardhat.config.ts\` unless I ask.

## Milestones (stop after each one)
1. **Scaffold** — write \`contracts/${C}.sol\`, run \`npm run compile\`.
2. **Test** — run \`npm test\`, make the acceptance test pass, then add feature tests (success + failure cases).
3. **Review** — go through SECURITY-CHECKLIST.md and write the answers to \`REVIEW.md\`.
4. **Deploy** — tell me to run \`npm run deploy:sepolia\` myself (it prompts for the keystore password).
5. **Verify & submit** — tell me to run \`npm run verify:sepolia\`, then submit the address on the ASDT /build/submit page.
`;
}

function promptsMd(spec: BuildSpec) {
  const C = contractName(spec.name);
  const agent = AGENTS.find((a) => a.id === spec.agent)!;
  return `# Prompts for ${agent.label}

Open this folder, run \`npm install\`, then start ${agent.label} (\`${agent.launch}\`). Paste these one at a time.

## 1 · Scaffold
> Read SPEC.md, asdt-build.json and ${agent.file === "AGENTS.md" ? "AGENTS.md" : agent.file}. Then write \`contracts/${C}.sol\` that meets the spec using OpenZeppelin 5, and run \`npm run compile\`.

## 2 · Test
> Run \`npm test\`. Make \`test/${C}.acceptance.ts\` pass without modifying it. Then add a new test file covering every feature in SPEC.md, including failure cases (e.g. non-owner calls, exceeding the cap, transfers while paused).

## 3 · Review
> Review the contract against SECURITY-CHECKLIST.md and write your findings to REVIEW.md. Fix anything that fails and re-run the tests.

## 4 · Deploy (you run this)
\`\`\`bash
npx hardhat keystore set SEPOLIA_RPC_URL
npx hardhat keystore set SEPOLIA_PRIVATE_KEY
npx hardhat keystore set ETHERSCAN_API_KEY
npm run deploy:sepolia
\`\`\`

## 5 · Verify & submit
\`\`\`bash
npm run verify:sepolia
\`\`\`
Then open the ASDT platform → **Build → Submit**, paste the address from \`deployments/sepolia.json\`, and upload \`asdt-build.json\` to match it against your spec.
`;
}

function readme(spec: BuildSpec) {
  return `# ${spec.name} (${spec.symbol})

Generated by the ASDT platform's **/build** page. You'll build this ERC-20 with an AI coding agent.

1. \`npm install\`
2. Open **PROMPTS.md** and follow the milestones with your agent.
3. Deploy to Sepolia, verify, and submit at /build/submit.

Files: SPEC.md (what to build) · AGENTS.md / agent rules (how the agent must behave) · test/*.acceptance.ts (platform acceptance test — don't edit) · SECURITY-CHECKLIST.md · scripts/deploy.ts · scripts/verify.mjs

Never paste a private key into an AI chat. Use \`npx hardhat keystore set\`.
`;
}

const SECURITY_CHECKLIST = `# Security checklist

Answer each item in REVIEW.md (✅ / ❌ + one sentence).

1. Only OpenZeppelin building blocks are used; no custom transfer/approve/balance logic.
2. Constructor mints exactly the specified initial supply to the deployer, nothing else.
3. Every privileged function (mint, pause, unpause) is \`onlyOwner\`, and there are no others.
4. Minting can never exceed the cap (if mintable).
5. No fees, taxes, blacklists, or address-specific restrictions on transfers.
6. No proxy, \`delegatecall\`, \`selfdestruct\`, or upgrade mechanism.
7. No \`payable\` functions; the contract can't receive or hold ETH.
8. Pragma is \`^0.8.28\` and the code compiles without warnings.
9. Tests cover both success and failure paths for every feature.
10. No secrets (keys, mnemonics, API keys) appear anywhere in the repo or its history.
`;

function deployScript(C: string) {
  return `/**
 * Deploys ${C} (no constructor arguments) and records the result in
 * deployments/<network>.json. Run: npm run deploy:sepolia
 */
import { mkdir, writeFile } from "node:fs/promises";

import { network } from "hardhat";

const { viem, networkName } = await network.create();
const publicClient = await viem.getPublicClient();
const [deployer] = await viem.getWalletClients();
console.log("Network: ", networkName, "(chainId", await publicClient.getChainId() + ")");
console.log("Deployer:", deployer.account.address);

const { contract, deploymentTransaction } = await viem.sendDeploymentTransaction("${C}");
const receipt = await publicClient.waitForTransactionReceipt({ hash: deploymentTransaction.hash });
if (receipt.status !== "success") throw new Error("Deployment reverted");

const balance = await contract.read.balanceOf([deployer.account.address]);
const supply = await contract.read.totalSupply();
console.log("Total supply:", supply.toString(), "· deployer balance:", balance.toString());

const record = {
  contract: "${C}",
  network: networkName,
  address: contract.address,
  deployer: deployer.account.address,
  txHash: receipt.transactionHash,
  blockNumber: Number(receipt.blockNumber),
};
await mkdir("deployments", { recursive: true });
await writeFile("deployments/" + networkName + ".json", JSON.stringify(record, null, 2) + "\\n");
console.log("\\nDeployed ${C} at", contract.address);
if (networkName === "sepolia") {
  console.log("Explorer: https://sepolia.etherscan.io/address/" + contract.address);
  console.log("Next: npm run verify:sepolia, then submit the address on the ASDT /build/submit page.");
}
`;
}

const VERIFY_SCRIPT = `// Verifies the deployed token on Etherscan (no constructor args).
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";

const rec = JSON.parse(await readFile(new URL("../deployments/sepolia.json", import.meta.url), "utf8"));
const r = spawnSync("npx", ["hardhat", "verify", "--network", "sepolia", rec.address], {
  stdio: "inherit",
  shell: process.platform === "win32",
});
process.exit(r.status ?? 1);
`;

/* ------------------------------------------------------------------ */

function acceptanceTest(spec: BuildSpec) {
  const C = contractName(spec.name);
  const f = spec.features;
  const d = spec.decimals;
  const t: string[] = [];
  t.push(`  it("has the specified metadata", async () => {
    const { token } = await deploy();
    assert.equal(await token.read.name(), ${JSON.stringify(spec.name)});
    assert.equal(await token.read.symbol(), ${JSON.stringify(spec.symbol)});
    assert.equal(await token.read.decimals(), ${d});
  });

  it("mints the initial supply to the deployer", async () => {
    const { token } = await deploy();
    assert.equal(await token.read.totalSupply(), SUPPLY);
    assert.equal(await token.read.balanceOf([owner.account.address]), SUPPLY);
  });

  it("transfers tokens", async () => {
    const { token } = await deploy();
    await token.write.transfer([alice.account.address, ONE]);
    assert.equal(await token.read.balanceOf([alice.account.address]), ONE);
  });

  it("does not accept ETH", async () => {
    const { token } = await deploy();
    await assert.rejects(owner.sendTransaction({ to: token.address, value: 1n }));
  });`);
  if (f.burnable)
    t.push(`
  it("lets holders burn their tokens", async () => {
    const { token } = await deploy();
    await token.write.burn([ONE]);
    assert.equal(await token.read.totalSupply(), SUPPLY - ONE);
  });`);
  if (f.permit)
    t.push(`
  it("supports EIP-2612 permit", async () => {
    const { token } = await deploy();
    assert.equal(await token.read.nonces([owner.account.address]), 0n);
    assert.match(await token.read.DOMAIN_SEPARATOR(), /^0x[0-9a-f]{64}$/);
  });`);
  if (f.mintable)
    t.push(`
  it("lets only the owner mint, up to the cap", async () => {
    const { token, asAlice } = await deploy();
    assert.equal(await token.read.cap(), CAP);
    await token.write.mint([alice.account.address, ONE]);
    assert.equal(await token.read.balanceOf([alice.account.address]), ONE);
    await assert.rejects(asAlice.write.mint([alice.account.address, ONE]));
    const room = CAP - (await token.read.totalSupply());
    await assert.rejects(token.write.mint([alice.account.address, room + 1n]));
  });`);
  if (f.pausable)
    t.push(`
  it("lets only the owner pause transfers", async () => {
    const { token, asAlice } = await deploy();
    await assert.rejects(asAlice.write.pause());
    await token.write.pause();
    await assert.rejects(token.write.transfer([alice.account.address, ONE]));
    await token.write.unpause();
    await token.write.transfer([alice.account.address, ONE]);
  });`);
  if (f.votes)
    t.push(`
  it("tracks voting power after delegation", async () => {
    const { token } = await deploy();
    await token.write.delegate([owner.account.address]);
    assert.equal(await token.read.getVotes([owner.account.address]), SUPPLY);
  });`);
  if (needsOwner(f))
    t.push(`
  it("is owned by the deployer", async () => {
    const { token } = await deploy();
    assert.equal((await token.read.owner()).toLowerCase(), owner.account.address.toLowerCase());
  });`);

  return `// ASDT platform acceptance test — generated from your /build spec.
// Do NOT edit this file. Add your own tests in other files under test/.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { network } from "hardhat";
import { parseUnits } from "viem";

describe("${C} — acceptance", async () => {
  const { viem } = await network.create();
  const [owner, alice] = await viem.getWalletClients();
  const SUPPLY = parseUnits("${spec.initialSupply}", ${d});
  const ONE = parseUnits("1", ${d});
${f.mintable ? `  const CAP = parseUnits("${spec.cap}", ${d});\n` : ""}
  async function deploy() {
    const token = await viem.deployContract("${C}");
    const asAlice = await viem.getContractAt("${C}", token.address, { client: { wallet: alice } });
    return { token, asAlice };
  }

${t.join("\n")}
});
`;
}
