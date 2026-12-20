import hardhatToolboxViemPlugin from "@nomicfoundation/hardhat-toolbox-viem";
import { configVariable, defineConfig } from "hardhat/config";

export default defineConfig({
  plugins: [hardhatToolboxViemPlugin],
  solidity: {
    profiles: {
      default: { version: "0.8.28" },
      production: {
        version: "0.8.28",
        settings: { optimizer: { enabled: true, runs: 200 } },
      },
    },
  },
  networks: {
    // In-process simulated network used by `hardhat test`.
    hardhatMainnet: { type: "edr-simulated", chainType: "l1" },
    // Local JSON-RPC node started with `npm run node` (chainId 31337).
    localhost: { type: "http", chainType: "l1", url: "http://127.0.0.1:8545" },
    // Sepolia — secrets are resolved at runtime from env vars or the
    // encrypted hardhat-keystore; they are never committed.
    sepolia: {
      type: "http",
      chainType: "l1",
      url: configVariable("SEPOLIA_RPC_URL"),
      accounts: [configVariable("SEPOLIA_PRIVATE_KEY")],
    },
  },
  verify: {
    etherscan: { apiKey: configVariable("ETHERSCAN_API_KEY") },
  },
});
