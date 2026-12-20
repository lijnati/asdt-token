import { createConfig, http } from "wagmi";
import { injected } from "wagmi/connectors";

import { sepolia } from "viem/chains";

import { hardhatLocal, targetChain } from "./config/chains";
import { env } from "./config/env";

/**
 * A single target chain keeps the wrong-network logic unambiguous: anything
 * other than `targetChain` is treated as the wrong network.
 *
 * MetaMask is reached through the standard injected (EIP-1193 / EIP-6963)
 * connector, which needs no third-party SDK or project ID.
 */
export function getConfig() {
  return createConfig({
    chains: [targetChain],
    connectors: [injected({ target: "metaMask" })],
    multiInjectedProviderDiscovery: false,
    ssr: true,
    transports: {
      [hardhatLocal.id]: http(env.localRpcUrl),
      [sepolia.id]: http(env.sepoliaRpcUrl),
    },
  });
}

declare module "wagmi" {
  interface Register {
    config: ReturnType<typeof getConfig>;
  }
}
