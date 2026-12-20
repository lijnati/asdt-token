# ASDT — ASTU Students Token

An educational ERC-20 token and Web3 dashboard built by the **CSEC-ASTU Blockchain Team**.

> ASDT is a **Sepolia testnet demonstration token**. It is not an official university-issued currency and has no monetary value.

| Property | Value |
| --- | --- |
| Name / Symbol | ASTU Students Token / ASDT |
| Standard | ERC-20 (OpenZeppelin Contracts 5.6) |
| Decimals | 18 |
| Supply | 100,000 ASDT, fixed — minted once to the deployer; no mint function, no owner |

## Repository layout

```
contracts/   Hardhat 3 project: Solidity contract, tests, deploy scripts
web/         Next.js 16 (App Router) dashboard: TypeScript, Tailwind 4, wagmi 3, viem 2
docs/        Architecture and verification notes
```

## Prerequisites

- Node.js 22+ and npm
- MetaMask (browser extension)

## Quick start (local chain)

Use three terminals.

**1. Start a local blockchain**

```bash
cd contracts && npm install && npm run node
```

This starts a Hardhat node at `http://127.0.0.1:8545` (chain ID 31337) and prints 20 funded dev accounts with their private keys. **Those keys are public and only for local use.**

**2. Deploy ASDT (and optionally add demo activity)**

```bash
cd contracts && npm run deploy:local
```

```bash
cd contracts && npm run seed:local
```

`deploy:local` writes `contracts/deployments/31337.json` and fills `web/.env.local` with the contract address and deployment block. `seed:local` is optional: it sends a few transfers so the Activity feed has some entries.

**3. Run the dashboard**

```bash
cd web && npm install && npm run dev
```

Open http://localhost:3000.

**4. Set up MetaMask for the local chain**

- Add a network: RPC `http://127.0.0.1:8545`, chain ID `31337`, currency `ETH`. The dashboard's "Switch to Hardhat Local" button can also add it for you.
- Import account #0 (the deployer, which holds the ASDT supply) using the private key printed by `npm run node`.
- After you restart the node, open MetaMask → Settings → Advanced → **Clear activity tab data**. Otherwise MetaMask keeps stale nonces.

> Restarting the node wipes the chain. After a restart, run `deploy:local` again and restart `npm run dev` so Next.js picks up the new `.env.local`.

## Scripts

| Where | Command | Purpose |
| --- | --- | --- |
| contracts | `npm run compile` | Compile Solidity |
| contracts | `npm test` | Run the 25 contract tests (node:test + viem) |
| contracts | `npm run node` | Start the local Hardhat chain |
| contracts | `npm run deploy:local` / `deploy:sepolia` | Deploy and record the address |
| contracts | `npm run seed:local` | Add demo transfers (local only) |
| contracts | `npm run export-abi` | Regenerate `web/src/lib/contracts/asdt-abi.ts` from artifacts |
| web | `npm run dev` / `build` / `start` | Next.js |
| web | `npm run lint` / `typecheck` | ESLint and `tsc --noEmit` |
| web | `node e2e/smoke.cjs` | Browser end-to-end smoke test (needs the local stack running) |

## Configuration

`web/.env.example` documents every variable. They are all public (`NEXT_PUBLIC_*`, shipped to the browser):

| Variable | Meaning |
| --- | --- |
| `NEXT_PUBLIC_CHAIN` | `localhost` or `sepolia` |
| `NEXT_PUBLIC_LOCAL_RPC_URL` | Local node RPC |
| `NEXT_PUBLIC_SEPOLIA_RPC_URL` | Sepolia RPC (optional) |
| `NEXT_PUBLIC_ASDT_ADDRESS` | Deployed token address (required; nothing is hardcoded) |
| `NEXT_PUBLIC_ASDT_DEPLOY_BLOCK` | Block where log scanning starts |
| `NEXT_PUBLIC_LOG_BLOCK_RANGE` | Max blocks per `eth_getLogs` request |

Deployment secrets (`SEPOLIA_RPC_URL`, `SEPOLIA_PRIVATE_KEY`, `ETHERSCAN_API_KEY`) are only read by Hardhat, never by the frontend. Store them in Hardhat's encrypted keystore (`npx hardhat keystore set SEPOLIA_PRIVATE_KEY`) or set them as environment variables. Hardhat 3 does not load `.env` files automatically. See `contracts/.env.example`. All `.env*` files except the examples are gitignored.

## Sepolia (Phase 2, not done yet)

```bash
cd contracts && npx hardhat keystore set SEPOLIA_RPC_URL && npx hardhat keystore set SEPOLIA_PRIVATE_KEY && npm run deploy:sepolia
```

Then set `NEXT_PUBLIC_CHAIN=sepolia` and the printed address and deploy block in `web/.env.local`.

## Troubleshooting

- **"Couldn't download compiler version list" (HHE905):** your network blocks `binaries.soliditylang.org`. Allow that host, or pre-seed Hardhat's compiler cache (`~/.cache/hardhat-nodejs/compilers-v3/`).
- **"No contract at the configured address":** the node was restarted. Redeploy, then restart the dev server.
- **Activity fails on a public RPC:** lower `NEXT_PUBLIC_LOG_BLOCK_RANGE`.

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [docs/VERIFICATION.md](docs/VERIFICATION.md)
