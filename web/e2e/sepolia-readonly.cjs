/* Read-side E2E against the live Sepolia deployment (no signing).
 * Run against a production build: node e2e/sepolia-readonly.cjs [baseUrl]
 * The mock wallet only exposes an address; writes are tested manually in MetaMask.
 */
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const BASE = process.argv[2] || "http://localhost:3000";
const RPC = "https://ethereum-sepolia-rpc.publicnode.com";
const rec = require("../../contracts/deployments/11155111.json");
const OUT = path.join(__dirname, "screenshots");
const mock = fs.readFileSync(path.join(__dirname, "mock-wallet.js"), "utf8");
const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: "localhost,127.0.0.1" } : undefined;
const res = [];
const check = (n, ok, x = "") => (res.push(ok), console.log(`${ok ? "PASS" : "FAIL"}  ${n}${x ? "  — " + x : ""}`));

async function open(browser, chainId, viewport, scale = 1) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: scale });
  await ctx.addInitScript(`window.__MOCK_WALLET__=${JSON.stringify({ rpc: RPC, account: rec.deployer, chainId })};\n${mock}`);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("pageerror:", e.message));
  await page.goto(BASE + "/dashboard");
  return page;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ proxy });
  let page = await open(browser, 11155111, { width: 1440, height: 1000 });
  await page.getByTestId("total-supply").getByText("100,000").waitFor({ timeout: 30000 });
  check("metadata + total supply from Sepolia", (await page.locator("dl").innerText()).includes("ASTU Students Token"));
  await page.getByRole("button", { name: "Connect MetaMask" }).click();
  await page.getByTestId("balance").getByText(/\d/).waitFor({ timeout: 30000 });
  const bal = (await page.getByTestId("balance").innerText()).replace(/\n/g, " ");
  check("deployer balance loads", /ASDT/.test(bal), bal);
  check("network = Sepolia", (await page.getByTestId("network-status").innerText()).includes("Sepolia"));
  await page.getByTestId("activity-row").first().waitFor({ timeout: 60000 });
  const mintLink = page.locator(`a[href="https://sepolia.etherscan.io/tx/${rec.txHash}"]`);
  check("activity shows mint with Etherscan tx link", (await mintLink.count()) === 1);
  const contractLink = await page.locator('a[href*="sepolia.etherscan.io/address/"]').first().getAttribute("href");
  check("contract Etherscan link", contractLink === `https://sepolia.etherscan.io/address/${rec.address}`, contractLink);
  await page.getByRole("tab", { name: "Approve" }).click();
  await page.locator("#inspect-spender").fill("0x000000000000000000000000000000000000dEaD");
  await page.getByTestId("inspected-allowance").getByText(/ASDT/).waitFor({ timeout: 30000 });
  check("allowance read from Sepolia", true, await page.getByTestId("inspected-allowance").innerText());
  await page.screenshot({ path: `${OUT}/sepolia-desktop.png`, fullPage: true });
  await page.context().close();

  page = await open(browser, 31337, { width: 1440, height: 1000 });
  await page.getByRole("button", { name: "Connect MetaMask" }).click();
  await page.getByText("Wrong network").first().waitFor();
  check("wrong network detected (wallet on 31337)", await page.getByRole("button", { name: "Connect wallet to send" }).isDisabled());
  await page.getByRole("button", { name: /Switch to Sepolia/ }).click();
  await page.getByTestId("balance").getByText(/\d/).waitFor({ timeout: 30000 });
  check("switch to Sepolia recovers", !(await page.getByText("Wrong network").first().isVisible()));
  await page.context().close();

  page = await open(browser, 11155111, { width: 390, height: 844 }, 2);
  await page.getByRole("button", { name: "Connect MetaMask" }).click();
  await page.getByTestId("activity-row").first().waitFor({ timeout: 60000 });
  check("mobile: no horizontal overflow", !(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)));
  await page.screenshot({ path: `${OUT}/sepolia-mobile.png`, fullPage: true });
  await browser.close();
  console.log(`\n${res.filter(Boolean).length}/${res.length} checks passed`);
  process.exit(res.every(Boolean) ? 0 : 1);
})().catch((e) => (console.error(e), process.exit(1)));
