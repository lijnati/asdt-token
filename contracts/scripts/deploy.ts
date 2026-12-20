/**
 * Deploys ASTUStudentsToken to the selected network and records the result.
 *
 *   npx hardhat run scripts/deploy.ts --network localhost
 *   npx hardhat run scripts/deploy.ts --network sepolia
 *
 * Writes deployments/<chainId>.json and, for the local chain (31337), updates
 * ../web/.env.local so the dashboard picks up the new address automatically.
 * Only public data (address, block, tx hash) is written — never keys.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { network } from "hardhat";
import { formatUnits } from "viem";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");

const { viem, networkName } = await network.create();
const publicClient = await viem.getPublicClient();
const [deployer] = await viem.getWalletClients();
const chainId = await publicClient.getChainId();

console.log(`Network:  ${networkName} (chainId ${chainId})`);
console.log(`Deployer: ${deployer.account.address}`);

const { contract: token, deploymentTransaction } = await viem.sendDeploymentTransaction(
  "ASTUStudentsToken",
);
const receipt = await publicClient.waitForTransactionReceipt({
  hash: deploymentTransaction.hash,
  confirmations: chainId === 31337 ? 1 : 2,
});
if (receipt.status !== "success") throw new Error("Deployment transaction reverted");

const [name, symbol, decimals, supply] = await Promise.all([
  token.read.name(),
  token.read.symbol(),
  token.read.decimals(),
  token.read.totalSupply(),
]);

const record = {
  contract: "ASTUStudentsToken",
  network: networkName,
  chainId,
  address: token.address,
  deployer: deployer.account.address,
  txHash: receipt.transactionHash,
  blockNumber: Number(receipt.blockNumber),
  deployedAt: new Date().toISOString(),
};

await mkdir(path.join(root, "deployments"), { recursive: true });
await writeFile(
  path.join(root, "deployments", `${chainId}.json`),
  JSON.stringify(record, null, 2) + "\n",
);

console.log(`\n${name} (${symbol}) deployed at ${token.address}`);
console.log(`Block ${record.blockNumber}, supply ${formatUnits(supply, decimals)} ${symbol}`);

if (chainId === 31337) {
  await upsertEnv(path.resolve(root, "../web/.env.local"), {
    NEXT_PUBLIC_CHAIN: "localhost",
    NEXT_PUBLIC_LOCAL_RPC_URL: "http://127.0.0.1:8545",
    NEXT_PUBLIC_ASDT_ADDRESS: token.address,
    NEXT_PUBLIC_ASDT_DEPLOY_BLOCK: String(record.blockNumber),
  });
  console.log("Updated web/.env.local — restart `npm run dev` in web/ to pick it up.");
} else {
  console.log("\nSet these in web/.env.local:");
  console.log(`  NEXT_PUBLIC_ASDT_ADDRESS=${token.address}`);
  console.log(`  NEXT_PUBLIC_ASDT_DEPLOY_BLOCK=${record.blockNumber}`);
}

async function upsertEnv(file: string, values: Record<string, string>) {
  let text = "";
  try {
    text = await readFile(file, "utf8");
  } catch {
    // file does not exist yet
  }
  const lines = text.split("\n").filter((l) => l.length > 0);
  for (const [key, value] of Object.entries(values)) {
    const idx = lines.findIndex((l) => l.startsWith(`${key}=`));
    if (idx >= 0) lines[idx] = `${key}=${value}`;
    else lines.push(`${key}=${value}`);
  }
  await writeFile(file, lines.join("\n") + "\n");
}
