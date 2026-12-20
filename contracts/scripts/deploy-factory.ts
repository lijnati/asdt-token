/**
 * Deploys ASDTTokenFactory (no constructor arguments).
 *
 *   npx hardhat run scripts/deploy-factory.ts --network localhost
 *   npx hardhat run scripts/deploy-factory.ts --network sepolia
 *
 * Writes deployments/factory-<chainId>.json. On the local chain it also
 * updates ../web/.env.local. Refuses to redeploy on public networks unless
 * FORCE_REDEPLOY=1.
 */
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { network } from "hardhat";

import { upsertEnv } from "./lib/env-file.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { viem, networkName } = await network.create();
const publicClient = await viem.getPublicClient();
const [deployer] = await viem.getWalletClients();
const chainId = await publicClient.getChainId();
const recordPath = path.join(root, "deployments", `factory-${chainId}.json`);

console.log(`Network:  ${networkName} (chainId ${chainId})`);
console.log(`Deployer: ${deployer.account.address}`);

if (chainId !== 31337 && process.env.FORCE_REDEPLOY !== "1") {
  if (await access(recordPath).then(() => true, () => false)) {
    const prev = JSON.parse(await readFile(recordPath, "utf8")) as { address: string };
    console.error(`ASDTTokenFactory is already deployed on chain ${chainId} at ${prev.address}.`);
    console.error("Refusing to redeploy. Set FORCE_REDEPLOY=1 to deploy a new instance.");
    process.exit(1);
  }
}

const { contract: factory, deploymentTransaction } = await viem.sendDeploymentTransaction("ASDTTokenFactory");
const receipt = await publicClient.waitForTransactionReceipt({
  hash: deploymentTransaction.hash,
  confirmations: chainId === 31337 ? 1 : 2,
});
if (receipt.status !== "success") throw new Error("Deployment transaction reverted");

const count = await factory.read.tokenCount();
const maxSymbol = await factory.read.MAX_SYMBOL_LENGTH();
console.log(`${count === 0n ? "✔" : "✘"} empty registry`);
console.log(`${maxSymbol === 11n ? "✔" : "✘"} limits readable`);
if (count !== 0n || maxSymbol !== 11n) throw new Error("Post-deployment checks failed");

const record = {
  contract: "ASDTTokenFactory",
  network: networkName,
  chainId,
  address: factory.address,
  deployer: deployer.account.address,
  txHash: receipt.transactionHash,
  blockNumber: Number(receipt.blockNumber),
  deployedAt: new Date().toISOString(),
};
await mkdir(path.join(root, "deployments"), { recursive: true });
await writeFile(recordPath, JSON.stringify(record, null, 2) + "\n");

console.log(`\nASDTTokenFactory deployed at ${factory.address} (block ${record.blockNumber})`);
if (chainId === 31337) {
  await upsertEnv(path.resolve(root, "../web/.env.local"), {
    NEXT_PUBLIC_FACTORY_ADDRESS: factory.address,
    NEXT_PUBLIC_FACTORY_DEPLOY_BLOCK: String(record.blockNumber),
  });
  console.log("Updated web/.env.local — restart the web server to pick it up.");
} else {
  console.log(`Tx:       ${receipt.transactionHash}`);
  console.log(`Explorer: https://sepolia.etherscan.io/address/${factory.address}`);
  console.log("\nNext: npm run verify:factory:sepolia");
  console.log("Then set in web/.env.production (and Vercel):");
  console.log(`  NEXT_PUBLIC_FACTORY_ADDRESS=${factory.address}`);
  console.log(`  NEXT_PUBLIC_FACTORY_DEPLOY_BLOCK=${record.blockNumber}`);
}
