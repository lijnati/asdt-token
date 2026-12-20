# Sepolia deployment guide

## Current deployment

- Contract: `0x150c7192f18C7c2F806593dd8Dc88bCcD6AF36a9`
- Tx: `0xd2d5820b3c4e70abaa04ba72104b9f3bea4f19d9fa6a8992111069d49ac8dfdc` (block 12377744)
- Deployer: `0xdB3E14879897939cCFD0B22Da16f178463aE6020`
- Built with solc 0.8.28, optimizer disabled, EVM cancun, no constructor arguments.

> **Verifying from a different checkout:** the deployed bytecode carries a metadata hash of the exact source text. It was built on Windows, where git checks the file out with CRLF line endings. A Linux build matches the deployed code byte for byte except that metadata hash. Run `npm run verify:sepolia` from the Windows checkout that deployed it to get a full ("exact") match on Etherscan.

ASDT deploys **once** to Sepolia (chain ID 11155111). The deploy script refuses to redeploy if `contracts/deployments/11155111.json` already exists. Set `FORCE_REDEPLOY=1` to deploy a new instance anyway.

## 1. Prerequisites

- A **dedicated test-only deployer wallet**. Never use a wallet that holds real funds.
- About 0.02 Sepolia ETH in that wallet (deployment costs roughly 0.002–0.01 ETH depending on gas). You can get some from a Sepolia faucet.
- A Sepolia RPC URL (for example from Infura, Alchemy, or `https://ethereum-sepolia-rpc.publicnode.com`).
- An Etherscan API key (free account at etherscan.io; the V2 key works for Sepolia).

## 2. Store secrets in the encrypted Hardhat keystore

Run this on your own machine, from `contracts/`. Each value is typed at a hidden prompt and never written to disk in plaintext:

```bash
npx hardhat keystore set SEPOLIA_RPC_URL
```

```bash
npx hardhat keystore set SEPOLIA_PRIVATE_KEY
```

```bash
npx hardhat keystore set ETHERSCAN_API_KEY
```

(You can export them as environment variables for one shell session instead. Never put them in a committed file.)

## 3. Deploy

```bash
cd contracts && npm ci && npm test && npm run deploy:sepolia
```

The script:
1. Deploys `ASTUStudentsToken` (it has no constructor arguments).
2. Waits for 2 confirmations.
3. Checks that name, symbol, decimals, total supply and the deployer's balance are as expected, and fails if any check fails.
4. Writes `contracts/deployments/11155111.json` with the address, deployer, tx hash and block. This file contains only public data, so commit it.

## 4. Verify on Etherscan

```bash
cd contracts && npm run verify:sepolia
```

Compiler settings: solc 0.8.28, optimizer **disabled**, EVM target cancun (Hardhat's `default` build profile). `hardhat verify` reads the exact settings from the build info, so they match the deployed bytecode.

## 5. Independent read-only check (no private key needed)

```bash
cd contracts && SEPOLIA_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com npm run check:sepolia
```

## 6. Configure the frontend

Put these in `web/.env.local` for local runs, and in the Vercel project's Environment Variables (Production) for the live site:

```
NEXT_PUBLIC_CHAIN=sepolia
NEXT_PUBLIC_SEPOLIA_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
NEXT_PUBLIC_ASDT_ADDRESS=<address from deployments/11155111.json>
NEXT_PUBLIC_ASDT_DEPLOY_BLOCK=<blockNumber from deployments/11155111.json>
NEXT_PUBLIC_LOG_BLOCK_RANGE=5000
```

These values are public. Don't use an RPC URL that embeds a key unless the key is domain-restricted.

## 7. Deploy the frontend to Vercel

1. Import the repository in Vercel and set **Root Directory = `web`** (the framework is detected as Next.js).
2. Add the variables from step 6.
3. Deploy. Any change to a `NEXT_PUBLIC_*` value needs a rebuild, because the values are inlined at build time.

## Vercel (configured)

- Project `asdt-token-web`, live at https://asdt-token-web.vercel.app
- Root Directory `web`, framework Next.js, Node 22.x
- Production and Preview environment variables match `web/.env.production`: `NEXT_PUBLIC_CHAIN`, `NEXT_PUBLIC_SEPOLIA_RPC_URL`, `NEXT_PUBLIC_ASDT_ADDRESS`, `NEXT_PUBLIC_ASDT_DEPLOY_BLOCK`, `NEXT_PUBLIC_LOG_BLOCK_RANGE`. All are public, and no secrets are stored in Vercel.

## Token factory

Current Sepolia deployment: `0xCFb6951B536769d140A94000F384e515CFe81D78` (block 12378056, tx `0xad3ac3b4ad1d6c47b1ffa2b8bdc7d03ab40adf9233e220e716d2472ffc51de09`).

Deploy and verify from the same machine you used for ASDT, with the same keystore:

```bash
cd contracts
npm run deploy:factory:sepolia      # writes deployments/factory-11155111.json
npm run verify:factory:sepolia      # verifies ASDTTokenFactory
```

Once a first token has been created, verify the CommunityToken template too. After that, Etherscan auto-matches every later token, because they share identical bytecode:

```bash
npm run verify:factory:sepolia -- --token <token address>
```

Then set these two values in `web/.env.production` and in the Vercel project (Production and Preview), and redeploy:

```
NEXT_PUBLIC_FACTORY_ADDRESS=<factory address>
NEXT_PUBLIC_FACTORY_DEPLOY_BLOCK=<deployment block>
```

## Build registry (`/build`)

Current Sepolia deployment: `0xA9887033686bff25D8be0F8483Ef206dc52e286C` (block 12378280).

```bash
cd contracts
npm run deploy:registry:sepolia     # writes deployments/registry-11155111.json
npm run verify:registry:sepolia
```

Then set these in `web/.env.production` and in Vercel:

```
NEXT_PUBLIC_BUILD_REGISTRY_ADDRESS=<registry address>
NEXT_PUBLIC_BUILD_REGISTRY_DEPLOY_BLOCK=<deployment block>
```

Etherscan check: add **`ETHERSCAN_API_KEY`** in Vercel (Production and Preview) as a **Sensitive** variable. Don't prefix it with `NEXT_PUBLIC_`: it's read only by the `/api/verification` server route. Without it, the "verified" check shows a warning and doesn't block submissions.
