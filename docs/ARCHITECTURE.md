# Architecture

## Overview

```
 MetaMask (EIP-1193) ──signs──▶ Hardhat node / Sepolia ◀──reads (JSON-RPC)── Next.js dashboard
                                      ▲                                           │
                                      └─────── ASTUStudentsToken (ERC-20) ◀───────┘
```

There is no backend and no database. All state comes from the chain: contract reads, `eth_getLogs` for history, and transaction receipts for confirmations.

## Smart contract (`contracts/`)

- `contracts/ASTUStudentsToken.sol` inherits OpenZeppelin `ERC20`. The constructor mints `INITIAL_SUPPLY = 100_000 * 10**18` to `msg.sender`. There are no other state-changing functions besides standard ERC-20 ones, no `Ownable`, and no mint or burn function, so the supply is fixed by construction.
- Errors are OpenZeppelin 5 custom errors (`ERC20InsufficientBalance`, `ERC20InsufficientAllowance`, `ERC20InvalidReceiver`, …). The frontend decodes them into readable messages.
- Tests (`test/ASTUStudentsToken.ts`) use Hardhat 3's `node:test` runner with viem and `hardhat-viem-assertions`. They cover deployment, metadata, supply, balances, transfers, approvals, allowances, `transferFrom`, allowance reduction, infinite allowance, and invalid operations (zero addresses, insufficient balance or allowance, spending someone else's allowance, absence of a mint function).
- `scripts/deploy.ts` deploys to the selected network and waits for confirmation (2 confirmations on public networks). It writes `deployments/<chainId>.json` with only public data. On chain 31337 it also updates `web/.env.local`.
- `scripts/export-abi.mjs` generates a typed `as const` ABI for the frontend, so the ABI has one source of truth.

## Frontend (`web/src`)

```
lib/config/env.ts       All NEXT_PUBLIC_* parsing and validation (single source of config)
lib/config/chains.ts    Target chain (Hardhat 31337 or Sepolia) and explorer URL helpers
lib/wagmi.ts            wagmi config: one target chain, MetaMask via the injected connector
lib/contracts/          Generated ABI + `asdtContract` descriptor (undefined if not configured)
lib/token/amount.ts     bigint-safe parse/format (string ↔ bigint via viem parseUnits/formatUnits)
lib/token/address.ts    Address validation (EIP-55 checksum, rejects the zero address)
lib/errors.ts           Wallet rejection / revert / RPC error → readable message
hooks/                  Contract interaction: useTokenInfo, useTokenBalance/useAllowance,
                        useTokenTransaction (write lifecycle), useTransferHistory, useWalletState
components/             Presentational UI; uses hooks and never calls RPC directly
```

### Key decisions

- **Wallet:** wagmi 3 `injected({ target: "metaMask" })`. It needs no third-party SDK or WalletConnect project ID. RainbowKit currently targets wagmi 2, so the small connect, account-menu and network UI is custom.
- **Single target chain.** Any other chain counts as the wrong network. The banner calls `wallet_switchEthereumChain`, and wagmi falls back to `wallet_addEthereumChain` if needed. Write actions are disabled until the wallet is on the right chain. Read-only data (supply and metadata) still loads through the app's own RPC transport.
- **Transaction lifecycle** (`useTokenTransaction`): `signing → pending (hash known) → success | failed`. Success is shown only after a mined receipt with `status === "success"`. Reverted receipts, wallet rejections (code 4001) and RPC errors all end as `failed` with a specific message. On confirmation, all queries are invalidated so balances, allowances and activity refresh.
- **Amounts:** input must match `^\d*\.?\d*$`, have at most `decimals` fractional digits, and is converted with `parseUnits`. Display uses string grouping on `formatUnits` output and truncates rather than rounds. JavaScript `number` is never used for token values.
- **Activity and RPC limits:** `useTransferHistory` is a TanStack infinite query. It scans backwards from the latest block in windows of `NEXT_PUBLIC_LOG_BLOCK_RANGE` blocks and never goes below `NEXT_PUBLIC_ASDT_DEPLOY_BLOCK`. Each page stops at 10 events or 8 requests, and "Load older" continues from a cursor. The UI shows the scanned range and when the history is complete. The first page refreshes every 10 seconds.
- **Stale deployments:** `useBytecode` checks that code exists at the configured address and shows a clear banner if it does not (typical after restarting the local node).
- **SSR:** the page is a static shell (Next 16 Cache Components). Wallet state hydrates on the client with `ssr: true`.

## Security notes

- No private keys or secrets exist in the frontend or the repository. Deploy keys go through Hardhat `configVariable` (keystore or environment).
- The contract address comes only from configuration. The app refuses to run writes when it is missing or invalid.
- Every address and amount is validated before a wallet prompt, and the contract enforces the same rules again.
- `.env*` files are gitignored (except the examples). Local `deployments/31337.json` is ignored.
