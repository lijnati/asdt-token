# Phase 1 verification record

Environment: Linux x86_64, Node 22.23, Hardhat 3.25.0, solc 0.8.28, OpenZeppelin 5.6.1, Next.js 16.5.3, wagmi 3.7.12, viem 2.58.14.

| # | Step | Result |
| --- | --- | --- |
| 1 | `npx hardhat compile` | ✅ Compiled 1 Solidity file with solc 0.8.28 |
| 2 | `npx hardhat test` | ✅ 25 passing |
| 3 | `npm run lint` (web) | ✅ no errors |
| 4 | `npm run typecheck` (web) | ✅ no errors |
| 5 | `npm run build` (web) | ✅ compiled; `/` prerendered statically |
| 6 | `npm run node` | ✅ Hardhat node on 127.0.0.1:8545, chain 31337 |
| 7 | `npm run deploy:local` | ✅ deployed at `0x5FbDB2315678afecb367f032d93F642f64180aa3` (block 1); `web/.env.local` written |
| 8 | Frontend ↔ local contract | ✅ production server (`next start`) reading the local node |
| 9 | End-to-end (`node e2e/smoke.cjs`) | ✅ 25/25 checks |
| 10 | Desktop (1440px) and mobile (390px) visual check | ✅ no horizontal overflow; screenshots reviewed |

## End-to-end checks (step 9)

The smoke test drives Chromium with Playwright. It injects a MetaMask-like EIP-1193 provider (`web/e2e/mock-wallet.js`) that forwards to the real Hardhat node, so transactions go through the real wagmi connector, real signing (unlocked dev accounts) and real mining.

Checks covered: disconnected state; connect; address and status display; balance; network pill; seeded activity; invalid address; invalid amount; bad EIP-55 checksum; amount above balance; more than 18 decimals; wallet rejection (code 4001); successful transfer with confirmation and block number; balance refresh; new transfer at the top of Activity; approve; current-allowance refresh; allowance inspector; inspector validation; disconnect; wrong-network detection with writes disabled; switch network; mobile layout.

## Not verified here

- **The real MetaMask extension** was not automated. Its EIP-1193 surface was emulated by the mock provider. A manual check with MetaMask is recommended (see the README for setup).
- **Sepolia deployment** is out of scope for Phase 1.

## Environment note

During this run the sandbox network blocked `binaries.soliditylang.org`. The compiler was pre-seeded into Hardhat's cache from the official GitHub release (`solc-static-linux` v0.8.28) and the `solc` npm package (wasm build), (the cache list file was written locally, so these binaries were not checked against the official solc build list hashes). On a normal network Hardhat downloads the compiler automatically.
