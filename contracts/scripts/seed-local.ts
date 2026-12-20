/**
 * Local-only demo data: distributes some ASDT from the deployer to the
 * default Hardhat accounts so the dashboard's Activity feed has content.
 *
 *   npx hardhat run scripts/seed-local.ts --network localhost
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { network } from "hardhat";
import { getAddress, parseUnits } from "viem";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { viem } = await network.create();
const publicClient = await viem.getPublicClient();
const chainId = await publicClient.getChainId();
if (chainId !== 31337) throw new Error("seed-local only runs against the local chain");

const { address } = JSON.parse(
  await readFile(path.join(root, "deployments", "31337.json"), "utf8"),
) as { address: `0x${string}` };

const token = await viem.getContractAt("ASTUStudentsToken", getAddress(address));
const [, a1, a2, a3] = await viem.getWalletClients();

const plan: [`0x${string}`, string][] = [
  [a1.account.address, "1500"],
  [a2.account.address, "820.25"],
  [a3.account.address, "42"],
];
for (const [to, amount] of plan) {
  const hash = await token.write.transfer([to, parseUnits(amount, 18)]);
  await publicClient.waitForTransactionReceipt({ hash });
  console.log(`sent ${amount} ASDT -> ${to}`);
}
