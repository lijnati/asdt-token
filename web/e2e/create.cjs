/* E2E for /create → /tokens → /token/[address] against a local stack
 * (hardhat node + deploy:local + deploy:factory:local, web on BASE).
 * Run: node e2e/create.cjs [baseUrl]
 */
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const BASE = process.argv[2] || "http://localhost:3000";
const RPC = "http://127.0.0.1:8545";
const OUT = process.env.SHOTS_DIR || path.join(__dirname, "screenshots");
const ME = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266";
const mock = fs.readFileSync(path.join(__dirname, "mock-wallet.js"), "utf8");

let failed = 0;
const check = (name, ok, extra = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? "  — " + extra : ""}`);
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await ctx.addInitScript(`window.__MOCK_WALLET__=${JSON.stringify({ rpc: RPC, account: ME, chainId: 31337 })};\n${mock}`);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("pageerror:", e.message));
  await page.goto(BASE + "/create");

  await page.getByRole("button", { name: "Connect MetaMask" }).first().click();
  await page.getByTestId("wallet-chip").waitFor();
  const symbol = "T" + Date.now().toString(36).toUpperCase().slice(-6);

  // validation
  await page.getByRole("button", { name: "Review" }).click();
  check("empty form shows errors", (await page.getByText("Enter a name").count()) > 0 && (await page.getByText("Enter a symbol").count()) > 0);
  await page.locator("#symbol").fill("ab-c");
  check("symbol uppercased & filtered", (await page.locator("#symbol").inputValue()) === "ABC");
  await page.locator("#supply").fill("2000000000");
  check("supply cap enforced", (await page.getByText("At most 1,000,000,000 tokens").count()) > 0);

  await page.locator("#name").fill("E2E Club Token");
  await page.locator("#symbol").fill(symbol);
  await page.locator("#supply").fill("250000");
  check("live preview updates", (await page.getByTestId("preview-name").innerText()) === "E2E Club Token");
  await page.screenshot({ path: `${OUT}/create-form.png`, fullPage: true });
  await page.getByRole("button", { name: "Review" }).click();
  await page.getByRole("button", { name: "Create token" }).click();
  await page.getByTestId("create-success").waitFor({ timeout: 30000 });
  const addr = (await page.getByTestId("created-address").innerText()).trim();
  check("token created, address shown", /^0x[0-9a-fA-F]{40}$/.test(addr), addr);
  await page.screenshot({ path: `${OUT}/create-success.png`, fullPage: true });

  // on-chain cross-check via RPC
  const call = async (data) => (await (await fetch(RPC, { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_call", params: [{ to: addr, data }, "latest"] }) })).json()).result;
  const bal = BigInt(await call("0x70a08231" + ME.slice(2).toLowerCase().padStart(64, "0")));
  check("on-chain balance = 250,000 * 1e18", bal === 250000n * 10n ** 18n, bal.toString());

  await page.getByRole("link", { name: "Open token page" }).click();
  await page.getByTestId("community-badge").waitFor();
  check("token page shows community badge", true);
  await page.getByTestId("balance").getByText(/250,000/).waitFor({ timeout: 15000 });
  check("token page balance 250,000", true);
  await page.screenshot({ path: `${OUT}/token-page.png`, fullPage: true });

  await page.goto(BASE + "/tokens");
  await page.getByTestId("token-list").getByText(symbol).waitFor({ timeout: 15000 });
  check("gallery lists new token", true);
  await page.screenshot({ path: `${OUT}/tokens.png`, fullPage: true });

  // non-factory contract warning (ASDT itself is official; use a random EOA-like address)
  await page.goto(BASE + "/token/0x0000000000000000000000000000000000000001");
  await page.getByTestId("not-factory-warning").waitFor();
  check("non-factory address warns", true);
  await page.goto(BASE + "/token/nope");
  await page.getByText("Invalid token address").waitFor();
  check("invalid address handled", true);

  // mobile
  const m = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mp = await m.newPage();
  await mp.goto(BASE + "/create");
  await mp.locator("#name").waitFor();
  const overflow = await mp.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  check("mobile /create no horizontal overflow", !overflow);
  await mp.screenshot({ path: `${OUT}/create-mobile.png`, fullPage: true });

  await browser.close();
  console.log(failed ? `\n${failed} FAILED` : "\nALL PASSED");
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
