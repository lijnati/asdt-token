// Read-only check of a live ASDT deployment. Needs no private key.
//   SEPOLIA_RPC_URL=https://... node scripts/check-deployment.mjs [chainId]
import { readFile } from "node:fs/promises";
import { createPublicClient, formatUnits, http, parseAbi } from "viem";

const chainId = Number(process.argv[2] ?? 11155111);
const rec = JSON.parse(await readFile(new URL(`../deployments/${chainId}.json`, import.meta.url), "utf8"));
const url = chainId === 31337 ? "http://127.0.0.1:8545" : process.env.SEPOLIA_RPC_URL;
if (!url) throw new Error("Set SEPOLIA_RPC_URL");
const client = createPublicClient({ transport: http(url) });
const abi = parseAbi([
  "function name() view returns (string)", "function symbol() view returns (string)",
  "function decimals() view returns (uint8)", "function totalSupply() view returns (uint256)",
  "function balanceOf(address) view returns (uint256)",
]);
const c = { address: rec.address, abi };
const [actualChain, receipt, tx, name, symbol, decimals, supply, bal] = await Promise.all([
  client.getChainId(),
  client.getTransactionReceipt({ hash: rec.txHash }),
  client.getTransaction({ hash: rec.txHash }),
  client.readContract({ ...c, functionName: "name" }),
  client.readContract({ ...c, functionName: "symbol" }),
  client.readContract({ ...c, functionName: "decimals" }),
  client.readContract({ ...c, functionName: "totalSupply" }),
  client.readContract({ ...c, functionName: "balanceOf", args: [rec.deployer] }),
]);
const S = 100_000n * 10n ** 18n;
const checks = [
  ["chain id", actualChain === chainId, actualChain],
  ["deploy tx succeeded", receipt.status === "success", receipt.status],
  ["tx created recorded address", receipt.contractAddress?.toLowerCase() === rec.address.toLowerCase(), receipt.contractAddress],
  ["tx sender is recorded deployer", tx.from.toLowerCase() === rec.deployer.toLowerCase(), tx.from],
  ["deploy block", Number(receipt.blockNumber) === rec.blockNumber, receipt.blockNumber],
  ["name", name === "ASTU Students Token", name],
  ["symbol", symbol === "ASDT", symbol],
  ["decimals", decimals === 18, decimals],
  ["total supply = 100,000", supply === S, formatUnits(supply, 18)],
  ["deployer balance (now)", true, formatUnits(bal, 18)],
];
let ok = true;
for (const [k, pass, v] of checks) { ok &&= pass; console.log(`${pass ? "✔" : "✘"} ${k}: ${v}`); }
process.exit(ok ? 0 : 1);
