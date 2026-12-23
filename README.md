<div align="center">

# ASDT

**Make a real ERC-20 token, use it, and learn how it works, without spending real money.**

A hands-on token platform on Ethereum's Sepolia test network.

[**Open the app**](https://asdt-token-web.vercel.app) · [Quick start](#quick-start) · [Architecture](docs/ARCHITECTURE.md) · [Deployment](docs/DEPLOYMENT.md)

<a href="https://asdt-token-web.vercel.app"><img src="docs/images/landing.webp" alt="ASDT home page: “Stop reading about tokens. Make one”, above a row of token tiles made by the team" width="100%"></a>

</div>

> [!IMPORTANT]
> ASDT is an educational project on a test network. ASDT and the tokens created here have no monetary value, and ASDT is not an official currency of the university.

## Contents

- [What you can do](#what-you-can-do)
- [How it works](#how-it-works)
- [Live contracts](#live-contracts)
- [Quick start](#quick-start)
- [Configuration](#configuration)
- [Testing](#testing)
- [Deployment](#deployment)
- [Security](#security)
- [Contributing](#contributing)
- [Troubleshooting](#troubleshooting)
- [License](#license)

## What you can do

| Page | Purpose |
| --- | --- |
| [`/dashboard`](https://asdt-token-web.vercel.app/dashboard) | Check your ASDT balance, send tokens, approve spenders and follow transfers |
| [`/create`](https://asdt-token-web.vercel.app/create) | Create a fixed-supply ERC-20 from a form, with no code |
| [`/build`](https://asdt-token-web.vercel.app/build) | Design a token and download a starter kit for an AI coding agent |
| [`/build/submit`](https://asdt-token-web.vercel.app/build/submit) | Run automated checks on a token you built, then list it |
| [`/tokens`](https://asdt-token-web.vercel.app/tokens) | Browse every token made on the platform |
| `/token/<address>` | Open the full dashboard for any ERC-20 |

### Use a token

See your balance and share of the supply, send tokens, approve a spender, and inspect any allowance. A transaction only shows as successful once it has been mined.

<img src="docs/images/dashboard.webp" alt="Dashboard with a balance of 97,637.75 ASDT, token details, and the send and allowance forms" width="100%">

### Create one without code

Choose a name, symbol and supply, then sign one transaction. The factory deploys a plain OpenZeppelin ERC-20 whose supply can never change. The platform charges no fee; you pay only test-network gas.

<img src="docs/images/create.webp" alt="Create page with a filled-in form and a live preview of the Robotics Club Token" width="100%">

### Build one with an AI agent

Pick from a safe set of features: burnable, permit, capped minting, pausable and votes. The app generates a starter kit in your browser for Claude Code, Grok Build (formerly Cursor), Antigravity or OpenCode. It includes a Hardhat project, a specification, step-by-step prompts, a security checklist, and an acceptance test the agent has to pass.

<img src="docs/images/build.webp" alt="Build page with token options on the left and the generated agent instructions on the right" width="100%">

### Check it, then list it

Paste the address of the token you deployed to get a report card, read live from the chain. It tests the ERC-20 interface, flags proxies, transfer fees, blacklists and uncapped minting, and lists any powers the owner keeps. If nothing fails and you hold some of the token, you can add it to the gallery.

<img src="docs/images/submit.webp" alt="Report card for a submitted token, marked eligible for listing" width="100%">

### Browse what the team made

<img src="docs/images/tokens.webp" alt="Gallery of community tokens, each with its own colored tile" width="100%">

### Works on a phone

<img src="docs/images/mobile.webp" alt="The dashboard, create and tokens pages on a phone" width="100%">

<sub>App screenshots were taken on a local test chain with sample data.</sub>

## How it works

```mermaid
flowchart LR
    User([User]) --> App[Next.js app]
    App -->|asks to sign| Wallet[MetaMask]
    Wallet -->|transactions| Chain
    App -->|reads state and events| Chain
    App -->|server route| Etherscan[Etherscan API]

    subgraph Chain [Sepolia or local Hardhat chain]
        ASDT[ASTUStudentsToken]
        Factory[ASDTTokenFactory] -->|deploys| Community[CommunityToken]
        Registry[BuildRegistry]
    end
```

There is no database and no user accounts: balances, history and the gallery all come from the chain. The only server code is a small route that asks Etherscan whether a contract's source is verified, so the API key never reaches the browser.

| Contract | Role | Owner or admin |
| --- | --- | --- |
| [`ASTUStudentsToken`](contracts/contracts/ASTUStudentsToken.sol) | ASDT itself: 100,000 tokens, 18 decimals, minted once at deployment | None |
| [`ASDTTokenFactory`](contracts/contracts/ASDTTokenFactory.sol) | Validates the inputs, deploys community tokens and records them | None |
| [`CommunityToken`](contracts/contracts/CommunityToken.sol) | The fixed-supply ERC-20 the factory deploys, up to 1 billion tokens | None |
| [`BuildRegistry`](contracts/contracts/BuildRegistry.sol) | Public list of tokens people built themselves | None |

### Tech stack

| Layer | Tools |
| --- | --- |
| Contracts | Solidity 0.8.28, OpenZeppelin Contracts 5.6, Hardhat 3 |
| Web app | Next.js 16, React 19, TypeScript, Tailwind CSS 4 |
| Blockchain access | wagmi 3, viem 2 |
| Tests | `node:test` with viem for contracts, Playwright for the browser |
| Hosting | Vercel |

### Repository layout

```text
contracts/   Solidity contracts, tests, and deploy and verify scripts
web/         Next.js app and browser tests
docs/        Architecture, deployment and verification notes
```

## Live contracts

All contracts run on Sepolia (chain ID `11155111`).

| Contract | Address | Deployed in block |
| --- | --- | --- |
| ASDT | [`0x150c7192f18C7c2F806593dd8Dc88bCcD6AF36a9`](https://sepolia.etherscan.io/address/0x150c7192f18C7c2F806593dd8Dc88bCcD6AF36a9) | 12377744 |
| Token factory | [`0xCFb6951B536769d140A94000F384e515CFe81D78`](https://sepolia.etherscan.io/address/0xCFb6951B536769d140A94000F384e515CFe81D78) | 12378056 |
| Build registry | [`0xA9887033686bff25D8be0F8483Ef206dc52e286C`](https://sepolia.etherscan.io/address/0xA9887033686bff25D8be0F8483Ef206dc52e286C) | 12378280 |

Full records, including deployer and transaction hashes, are in [`contracts/deployments/`](contracts/deployments). Source verification is tracked in [docs/VERIFICATION.md](docs/VERIFICATION.md#phase-2--sepolia).

## Quick start

Run the whole platform on your computer with a local blockchain. You need **Node.js 22.13 or later**, npm, and the MetaMask browser extension.

**1. Get the code and install it**

```bash
git clone https://github.com/lijnati/asdt-token.git
cd asdt-token
npm ci --prefix contracts
npm ci --prefix web
```

**2. Start a local blockchain** and leave it running

```bash
cd contracts
npm run node
```

**3. Deploy the contracts** from a second terminal, in the repository root

```bash
cd contracts
npm run deploy:local
npm run deploy:factory:local
npm run deploy:registry:local
npm run seed:local
```

This also writes the contract addresses to `web/.env.local`. The last command adds a few sample transfers and is optional.

**4. Start the web app** from a third terminal, in the repository root

```bash
cd web
npm run dev
```

Open <http://localhost:3000>.

**5. Connect MetaMask**

1. Import the private key of account #0, printed by `npm run node`. It holds the ASDT supply.
2. Connect on the dashboard and choose **Switch to Hardhat Local**. To add the network by hand, use RPC `http://127.0.0.1:8545`, chain ID `31337` and currency `ETH`.

> [!WARNING]
> The keys printed by the local node are public. Never send real funds to those accounts.

Restarting the node erases the local chain. Repeat step 3, restart the web app, and clear MetaMask's activity data under **Settings → Advanced**.

## Configuration

Production builds use [`web/.env.production`](web/.env.production). On your computer, `web/.env.local` overrides it, and the local deploy scripts fill in its addresses and blocks.

| Variable | Meaning |
| --- | --- |
| `NEXT_PUBLIC_CHAIN` | `localhost` or `sepolia` |
| `NEXT_PUBLIC_LOCAL_RPC_URL` | Local node address. Default: `http://127.0.0.1:8545` |
| `NEXT_PUBLIC_SEPOLIA_RPC_URL` | Sepolia RPC address. Optional |
| `NEXT_PUBLIC_ASDT_ADDRESS`, `NEXT_PUBLIC_ASDT_DEPLOY_BLOCK` | The ASDT contract and the block it was deployed in |
| `NEXT_PUBLIC_FACTORY_ADDRESS`, `NEXT_PUBLIC_FACTORY_DEPLOY_BLOCK` | The token factory. Needed for `/create` and the gallery |
| `NEXT_PUBLIC_BUILD_REGISTRY_ADDRESS`, `NEXT_PUBLIC_BUILD_REGISTRY_DEPLOY_BLOCK` | The build registry. Needed to list tokens from `/build/submit` |
| `NEXT_PUBLIC_LOG_BLOCK_RANGE` | Most blocks to scan per request. Default: `2000` |
| `ETHERSCAN_API_KEY` | **Secret, server only.** Turns on the source verification check. Without it, the check shows a warning and doesn't block listing |

Everything starting with `NEXT_PUBLIC_` is visible in the browser, so never put a secret in one. Changing one requires a new build.

To deploy contracts, Hardhat needs `SEPOLIA_RPC_URL`, `SEPOLIA_PRIVATE_KEY` and `ETHERSCAN_API_KEY`. Keep them in its encrypted keystore, as described in the [deployment guide](docs/DEPLOYMENT.md#2-store-secrets-in-the-encrypted-hardhat-keystore).

## Testing

| What | Run in | Command |
| --- | --- | --- |
| Contract tests (59) | `contracts/` | `npm test` |
| Types | `web/` | `npm run typecheck` |
| Lint | `web/` | `npm run lint` |
| Production build | `web/` | `npm run build` |

The browser tests cover the dashboard, token creation and the build flow. They sign real transactions on your local chain with a simulated wallet, so finish [Quick start](#quick-start) steps 1 to 4 first. Playwright isn't a project dependency; install it once:

```bash
cd web
npm install --no-save playwright
npx playwright install chromium
```

Then, from `web/`:

```bash
node e2e/smoke.cjs
node e2e/create.cjs
node e2e/build.cjs
```

What has been checked on Sepolia, and what still needs a manual check with MetaMask, is in [docs/VERIFICATION.md](docs/VERIFICATION.md).

## Deployment

- **Web app:** Vercel builds the `web/` directory. Pull requests get a preview, and merging to the default branch updates the live site.
- **Contracts:** deployed by hand from a maintainer's computer. Contracts can't be changed after deployment, so a new version means a new address.

Follow the [deployment guide](docs/DEPLOYMENT.md) for both, including verification on Etherscan.

## Security

- **No hidden control.** None of the four contracts has an owner, a fee or an upgrade path.
- **No keys in the app.** Users sign in their own wallet. Deployment keys never belong in this repository.
- **Checked twice.** The app validates addresses and amounts before opening the wallet, and the contracts enforce their own rules.
- **Not audited.** The contracts use OpenZeppelin's audited library, but this project's own code has had no independent audit. Don't use it with real funds.
- **A listing is not an endorsement.** The report card is a set of automated checks run by the web app. The registry contract itself only requires that the submitter holds the token.

Found a vulnerability? Don't post the details publicly. [Open an issue](https://github.com/lijnati/asdt-token/issues/new) that only asks for a private way to reach the maintainers.

## Contributing

1. Create a branch from the default branch.
2. Make your change, and add or update tests for it.
3. Run the checks in [Testing](#testing) that cover it.
4. Open a pull request that says what changed and how you tested it. Include screenshots for visual changes.

Two things to know:

- After changing a contract, run `npm run compile` and then `npm run export-abi` in `contracts/` to update the interfaces the web app uses.
- Local deploys rewrite `factory-31337.json` and `registry-31337.json` in `contracts/deployments/`. Leave those changes out of your commit.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `HHE905: Couldn't download compiler version list` | Your network blocks `binaries.soliditylang.org`. Allow it, or [pre-seed the compiler](docs/VERIFICATION.md#environment-note). |
| “No contract at the configured address” | The local chain was restarted. Deploy again, then restart the web app. |
| `/create` says the factory isn't configured | Run `npm run deploy:factory:local`, then restart the web app. |
| MetaMask transactions get stuck after a restart | Clear MetaMask's activity data under **Settings → Advanced**. |
| Activity doesn't load on a public RPC | Lower `NEXT_PUBLIC_LOG_BLOCK_RANGE`. |

## License

Released under the [MIT License](LICENSE). The AI agent logos in `web/public/agents` are trademarks of their owners and are not covered by it.
