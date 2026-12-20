// Verifies ASDTTokenFactory on Etherscan (no constructor args). After the
// first token is created, verify one CommunityToken too, so Etherscan can
// auto-verify every later token by "similar match":
//   node scripts/verify-factory-sepolia.mjs --token <tokenAddress>
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { createPublicClient, http, parseAbi } from "viem";

const rec = JSON.parse(await readFile(new URL("../deployments/factory-11155111.json", import.meta.url), "utf8"));
const run = (args) => spawnSync("npx", ["hardhat", "verify", "--network", "sepolia", ...args], { stdio: "inherit", shell: process.platform === "win32" }).status ?? 1;

const tokenFlag = process.argv.indexOf("--token");
if (tokenFlag === -1) process.exit(run([rec.address]));

// Rebuild the CommunityToken constructor args from chain state.
const token = process.argv[tokenFlag + 1];
const rpc = process.env.SEPOLIA_RPC_URL;
if (!rpc) throw new Error("Set SEPOLIA_RPC_URL in this shell to verify a token");
const client = createPublicClient({ transport: http(rpc) });
const abi = parseAbi(["event TokenCreated(address indexed token, address indexed creator, address indexed recipient, string name, string symbol, uint8 decimals, uint256 initialSupply)"]);
const [log] = await client.getLogs({ address: rec.address, event: abi[0], args: { token }, fromBlock: BigInt(rec.blockNumber) });
if (!log) throw new Error("Token not found in factory events");
const a = log.args;
process.exit(run(["--contract", "contracts/CommunityToken.sol:CommunityToken", token, a.name, a.symbol, String(a.decimals), a.initialSupply.toString(), a.recipient, a.creator]));
