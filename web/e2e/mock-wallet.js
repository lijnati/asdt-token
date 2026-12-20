// Minimal MetaMask-like EIP-1193 provider for automated tests. Forwards RPC to
// the local Hardhat node, whose dev accounts are unlocked, so real transactions
// are signed and mined. Never used in the app itself.
(() => {
  const cfg = window.__MOCK_WALLET__;
  let chainId = cfg.chainId;
  let connected = false;
  const listeners = {};
  const emit = (ev, arg) => (listeners[ev] || []).forEach((f) => f(arg));
  const rpc = async (method, params) => {
    const r = await fetch(cfg.rpc, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method, params }) });
    const j = await r.json();
    if (j.error) { const e = new Error(j.error.message); e.code = j.error.code; e.data = j.error.data; throw e; }
    return j.result;
  };
  window.ethereum = {
    isMetaMask: true,
    on: (ev, f) => ((listeners[ev] ||= []).push(f)),
    removeListener: (ev, f) => (listeners[ev] = (listeners[ev] || []).filter((x) => x !== f)),
    async request({ method, params }) {
      window.__walletCalls = (window.__walletCalls || []).concat(method);
      switch (method) {
        case "eth_requestAccounts": connected = true; return [cfg.account];
        case "eth_accounts": return connected ? [cfg.account] : [];
        case "eth_chainId": return "0x" + chainId.toString(16);
        case "wallet_requestPermissions": connected = true; return [{ parentCapability: "eth_accounts" }];
        case "wallet_getPermissions": return connected ? [{ parentCapability: "eth_accounts" }] : [];
        case "wallet_revokePermissions": connected = false; return null;
        case "wallet_switchEthereumChain": chainId = parseInt(params[0].chainId, 16); emit("chainChanged", params[0].chainId); return null;
        case "wallet_addEthereumChain": return null;
        case "wallet_watchAsset": window.__watched = params; return true;
        case "eth_sendTransaction":
          if (window.__rejectNext) { window.__rejectNext = false; const e = new Error("User rejected the request."); e.code = 4001; throw e; }
          return rpc(method, params);
        default: return rpc(method, params);
      }
    },
  };
})();
