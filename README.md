# ASDT — ASTU Students Token

An educational ERC-20 token and Web3 dashboard built by the **CSEC-ASTU Blockchain Team**.

> ASDT is a **Sepolia testnet demonstration token**. It is not an official university-issued currency and has no monetary value.

| Property | Value |
| --- | --- |
| Name / Symbol | ASTU Students Token / ASDT |
| Standard | ERC-20 (OpenZeppelin Contracts 5.6) |
| Decimals | 18 |
| Supply | 100,000 ASDT, fixed — minted once to the deployer; no mint function, no owner |

## Live deployment (Sepolia)

| | |
| --- | --- |
| Live site | https://asdt-token-web.vercel.app (dashboard at `/dashboard`) |
| Network | Sepolia (chain ID 11155111) |
| Contract | [`0x150c7192f18C7c2F806593dd8Dc88bCcD6AF36a9`](https://sepolia.etherscan.io/address/0x150c7192f18C7c2F806593dd8Dc88bCcD6AF36a9) |
| Deploy tx | [`0xd2d5820b…c8dfdc`](https://sepolia.etherscan.io/tx/0xd2d5820b3c4e70abaa04ba72104b9f3bea4f19d9fa6a8992111069d49ac8dfdc) (block 12377744) |
| Deployer | `0xdB3E14879897939cCFD0B22Da16f178463aE6020` |
| Record | [`contracts/deployments/11155111.json`](contracts/deployments/11155111.json) |

The production frontend config is committed in `web/.env.production` (public values only). See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Token studio (`/create`)

Team members can create their own fixed-supply ERC-20 from the web app. No ASDT fee is charged; the only cost is gas.

- **Contracts:** `ASDTTokenFactory` deploys a `CommunityToken`, a plain OpenZeppelin ERC-20 with no mint or burn. The whole supply goes to a recipient, which defaults to the creator. The factory checks name, symbol, decimals and supply (max 1,000,000,000 whole tokens) and keeps a registry (`getTokens`, `getTokensByCreator`, `isFactoryToken`).
- **Pages:**
  - `/create`: form with live preview, a review step, and a success screen with "Add to MetaMask".
  - `/tokens`: gallery built from `TokenCreated` events, with an All/Mine filter.
  - `/token/<address>`: the full dashboard for any token. It shows a badge for factory tokens and a warning for contracts the factory didn't create.
- **Local:** `npm run deploy:factory:local` (in `contracts/`) writes the factory address into `web/.env.local`.
- **Sepolia:** see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md#token-factory). Until `NEXT_PUBLIC_FACTORY_ADDRESS` is set, `/create` shows "factory not configured".
- **E2E:** `node web/e2e/create.cjs http://localhost:3000`

## Build with AI (`/build`)

Team members write their own ERC-20 with an AI coding agent (Claude Code, Cursor, Antigravity or OpenCode), and the platform guides and checks the work.

1. **`/build`: design the token.**
   - Choose name, symbol, decimals and supply.
   - Pick features from a safe set: burnable, permit, capped minting, pausable, votes.
   - Choose a mode: "teach me" or "just build".
   - Download a **starter kit** (a zip generated in the browser). It contains:
     - a Hardhat 3 + OpenZeppelin 5 project
     - `SPEC.md` and `asdt-build.json`
     - native instructions for the chosen agent: `CLAUDE.md`, `AGENTS.md` or `.cursor/rules/*.mdc`
     - a generated **acceptance test** the agent must pass
     - milestone prompts, a security checklist, and keystore-based deploy and verify scripts
2. **Build it locally with the agent**, deploy to Sepolia, then verify.
3. **`/build/submit`: get a live report card.** The checks are:
   - the ERC-20 interface works
   - it isn't a proxy
   - it has no fee, blacklist or transfer-limit functions (checked by scanning the bytecode)
   - minting is capped
   - owner powers are listed
   - the source is verified on Etherscan, through `/api/verification`, which keeps the key on the server
   - it optionally matches the uploaded `asdt-build.json`
4. Tokens that pass and are submitted by a holder are written to **`BuildRegistry`** on-chain. They appear in `/tokens` under "Built with AI", and their token page shows the badge and report card.

E2E: `node web/e2e/build.cjs http://localhost:3000`. It needs `npm run deploy:registry:local` first.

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

Open http://localhost:3000 (landing page). The app is at http://localhost:3000/dashboard.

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

## Running against Sepolia

`npm run build && npm start` in `web/` uses `web/.env.production`, which targets the live Sepolia contract. For `npm run dev` against Sepolia, copy those values into `web/.env.local`. To deploy or verify, follow [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Troubleshooting

- **"Couldn't download compiler version list" (HHE905):** your network blocks `binaries.soliditylang.org`. Allow that host, or pre-seed Hardhat's compiler cache (`~/.cache/hardhat-nodejs/compilers-v3/`).
- **"No contract at the configured address":** the node was restarted. Redeploy, then restart the dev server.
- **Activity fails on a public RPC:** lower `NEXT_PUBLIC_LOG_BLOCK_RANGE`.

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [docs/VERIFICATION.md](docs/VERIFICATION.md)
