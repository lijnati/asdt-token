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

# Phase 2 — Sepolia

| Check | Result |
| --- | --- |
| Pre-deploy audit: compile, 25 tests, ABI in sync, only standard ERC-20 functions change state, no committed secrets, `npm audit` (production dependencies) = 0 | ✅ |
| Deploy (run by the maintainer on their machine using the encrypted keystore) | ✅ `0x150c7192f18C7c2F806593dd8Dc88bCcD6AF36a9`, tx `0xd2d5820b…c8dfdc`, block 12377744 |
| Independent on-chain check (`npm run check:sepolia`, from the sandbox): chain ID, tx success, contract address from the receipt, tx sender = deployer, block, name, symbol, decimals, supply 100,000, deployer balance 100,000 | ✅ all pass |
| Runtime bytecode vs. local build | ✅ identical except the trailing CBOR metadata hash (CRLF vs LF source), see DEPLOYMENT.md |
| Etherscan source verification | ⏳ pending: run `npm run verify:sepolia` on the deploying machine |
| Read-side browser E2E on Sepolia (`node web/e2e/sepolia-readonly.cjs`), production build: metadata, supply, deployer balance, Sepolia network label, Activity shows the mint with an Etherscan tx link, contract Etherscan link, allowance read, wrong network (wallet on 31337) detected and switch recovers, mobile layout | ✅ 9/9 |
| Signed Sepolia transfer and approval through MetaMask | ⏳ not run yet: needs the maintainer's wallet (see the checklist below) |

## Manual MetaMask checklist (Sepolia)

1. Connect with the deployer wallet. Expect 100,000 ASDT and the Sepolia label.
2. Send 10 ASDT to a second test wallet. Watch it go from "Confirm in wallet" to "submitted" to "Sent 10 ASDT", and check the Etherscan link opens the tx.
3. Switch MetaMask to the second wallet and check its balance shows 10.
4. From the deployer, approve 25 ASDT for the second wallet. Expect "Approved 25 ASDT", and "Current 25" in both the form hint and the inspector.
5. Check that both transfers appear in Activity with working links.
6. Switch MetaMask to another network. Expect the "Wrong network" banner and disabled forms, and that "Switch to Sepolia" restores everything.
