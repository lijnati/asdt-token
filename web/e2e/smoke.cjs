/* End-to-end smoke test against a running local stack:
 *   contracts: `npm run node` + `npm run deploy:local` (+ optional seed)
 *   web:       `npm run build && npm start` (or `npm run dev`)
 * Run: node e2e/smoke.cjs [baseUrl]
 * Uses Playwright with an injected mock wallet (e2e/mock-wallet.js).
 */
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const BASE = process.argv[2] || "http://localhost:3000";
const RPC = "http://127.0.0.1:8545";
const OUT = process.env.SHOTS_DIR || path.join(__dirname, "screenshots");
const ME = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266"; // hardhat #0 (deployer)
const BOB = "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65"; // hardhat #4
const SPENDER = "0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc"; // hardhat #5
const mock = fs.readFileSync(path.join(__dirname, "mock-wallet.js"), "utf8");

const results = [];
const check = (name, ok, extra = "") => {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? "  — " + extra : ""}`);
};

async function newPage(browser, { chainId = 31337, viewport, scale = 1 } = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: scale });
  await ctx.addInitScript(`window.__MOCK_WALLET__=${JSON.stringify({ rpc: RPC, account: ME, chainId })};\n${mock}`);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("pageerror:", e.message));
  await page.goto(BASE + "/dashboard");
  return page;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();

  // --- Disconnected state
  let page = await newPage(browser, { viewport: { width: 1440, height: 1000 } });
  await page.getByText("ASTU Students Token", { exact: true }).first().waitFor();
  await page.getByTestId("total-supply").getByText("100,000").waitFor();
  check("total supply shows 100,000 while disconnected", true);
  check("status: not connected", (await page.getByTestId("connection-status").innerText()).includes("not connected"));
  await page.screenshot({ path: `${OUT}/desktop-disconnected.png`, fullPage: true });

  // --- Connect
  await page.getByRole("button", { name: "Connect MetaMask" }).click();
  await page.getByTestId("wallet-chip").waitFor();
  check("wallet chip shows address", (await page.getByTestId("wallet-chip").innerText()).includes("0xf39F"));
  check("full address displayed", (await page.getByTestId("wallet-address").innerText()).includes(ME));
  await page.getByTestId("balance").getByText(/\d/).waitFor();
  const bal0 = await page.getByTestId("balance").innerText();
  check("balance shown", /97,637\.75/.test(bal0), bal0.replace(/\n/g, " "));
  check("network pill = Hardhat Local", (await page.getByTestId("network-status").innerText()).includes("Hardhat Local"));
  await page.getByTestId("activity-row").first().waitFor();
  check("activity lists seeded + mint events", (await page.getByTestId("activity-row").count()) >= 4);

  // --- Validation
  await page.locator("#recipient").fill("0x1234");
  await page.locator("#amount").fill("1.2.3");
  await page.getByRole("button", { name: "Send ASDT" }).click();
  check("invalid address rejected", await page.getByText("Must be 0x followed by 40 hex characters").isVisible());
  check("invalid amount rejected", await page.getByText("Use digits and an optional decimal point").isVisible());
  await page.locator("#recipient").fill("0x15d34AAf54267DB7D7c367839AAf71A00a2C6A6A"); // bad checksum
  check("bad checksum rejected", await page.getByText(/Invalid checksum/).isVisible());
  await page.locator("#recipient").fill(BOB);
  await page.locator("#amount").fill("1000000");
  check("amount > balance rejected", await page.getByText("Amount exceeds your balance").isVisible());
  await page.locator("#amount").fill("0.0000000000000000001");
  check(">18 decimals rejected", await page.getByText("At most 18 decimal places").isVisible());

  // --- Rejected transaction
  await page.locator("#amount").fill("5");
  await page.evaluate(() => (window.__rejectNext = true));
  await page.getByRole("button", { name: "Send ASDT" }).click();
  await page.locator('[data-testid="tx-status"][data-state="failed"]').waitFor();
  check("wallet rejection handled", (await page.getByTestId("tx-status").innerText()).includes("rejected"));
  await page.getByRole("button", { name: "Dismiss" }).click();

  // --- Successful transfer
  await page.locator("#amount").fill("123.456");
  await page.getByRole("button", { name: "Send ASDT" }).click();
  await page.locator('[data-testid="tx-status"][data-state="success"]').waitFor({ timeout: 20000 });
  check("transfer confirmed", (await page.getByTestId("tx-status").innerText()).includes("Sent 123.456 ASDT"));
  await page.getByTestId("balance").getByText("97,514.294").waitFor({ timeout: 10000 });
  check("balance updated after transfer", true);
  await page.getByTestId("activity-row").first().getByText("123.456").waitFor({ timeout: 15000 });
  check("activity shows new transfer at top", true);
  await page.screenshot({ path: `${OUT}/desktop-after-transfer.png`, fullPage: true });

  // --- Approve + allowance
  await page.getByRole("tab", { name: "Approve" }).click();
  await page.locator("#spender").fill(SPENDER);
  await page.getByTestId("current-allowance").getByText("0").waitFor();
  await page.locator("#approve-amount").fill("250");
  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await page.locator('[data-testid="tx-status"][data-state="success"]').waitFor({ timeout: 20000 });
  check("approve confirmed", (await page.getByTestId("tx-status").innerText()).includes("Approved 250 ASDT"));
  await page.getByTestId("current-allowance").getByText("250").waitFor({ timeout: 10000 });
  check("current allowance updated to 250", true);
  await page.locator("#inspect-spender").fill(SPENDER);
  await page.getByTestId("inspected-allowance").getByText("250 ASDT").waitFor({ timeout: 10000 });
  check("allowance inspector reads 250", true);
  await page.locator("#inspect-owner").fill("not-an-address");
  check("inspector validates owner", await page.getByTestId("allowance-inspector").getByText(/Must be 0x/).isVisible());
  await page.locator("#inspect-owner").fill("");
  await page.screenshot({ path: `${OUT}/desktop-approve.png`, fullPage: true });

  // --- Disconnect
  await page.getByTestId("wallet-chip").click();
  await page.getByRole("menuitem", { name: "Disconnect" }).click();
  await page.getByRole("button", { name: "Connect MetaMask" }).waitFor();
  check("disconnect works", true);
  await page.context().close();

  // --- Wrong network
  page = await newPage(browser, { chainId: 1, viewport: { width: 1440, height: 1000 } });
  await page.getByRole("button", { name: "Connect MetaMask" }).click();
  await page.getByText("Wrong network").first().waitFor();
  check("wrong network detected", true);
  check("send disabled on wrong network", await page.getByRole("button", { name: "Connect wallet to send" }).isDisabled());
  await page.screenshot({ path: `${OUT}/desktop-wrong-network.png`, fullPage: true });
  await page.getByRole("button", { name: /Switch to Hardhat Local/ }).click();
  await page.getByTestId("balance").getByText(/97,514/).waitFor({ timeout: 10000 });
  check("switch network recovers", !(await page.getByText("Wrong network").first().isVisible()));
  await page.context().close();

  // --- Mobile
  page = await newPage(browser, { viewport: { width: 390, height: 844 }, scale: 2 });
  await page.getByRole("button", { name: "Connect MetaMask" }).click();
  await page.getByTestId("activity-row").first().waitFor();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  check("mobile: no horizontal overflow", !overflow);
  await page.screenshot({ path: `${OUT}/mobile-connected.png`, fullPage: true });
  await page.context().close();

  await browser.close();
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
