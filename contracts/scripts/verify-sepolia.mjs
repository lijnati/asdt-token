// Verifies the recorded Sepolia deployment on Etherscan using hardhat-verify.
// ASDT has no constructor arguments. Needs ETHERSCAN_API_KEY (env or keystore).
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";

const { address } = JSON.parse(await readFile(new URL("../deployments/11155111.json", import.meta.url), "utf8"));
const r = spawnSync("npx", ["hardhat", "verify", "--network", "sepolia", address], { stdio: "inherit" });
process.exit(r.status ?? 1);
