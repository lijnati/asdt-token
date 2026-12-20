// Verifies BuildRegistry on Etherscan (no constructor args).
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";

const rec = JSON.parse(await readFile(new URL("../deployments/registry-11155111.json", import.meta.url), "utf8"));
const r = spawnSync("npx", ["hardhat", "verify", "--network", "sepolia", rec.address], { stdio: "inherit", shell: process.platform === "win32" });
process.exit(r.status ?? 1);
