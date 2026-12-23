/* E2E for /build → kit download → /build/submit → gallery, on a local stack
 * (hardhat node + deploy:local + deploy:factory:local + deploy:registry:local).
 * Deploys two precompiled student tokens from e2e/fixtures: a good one
 * (built from a generated kit) and a bad one (blacklist + fee setter).
 * Run: node e2e/build.cjs [baseUrl]
 */
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");
const { unzipSync, strFromU8 } = require("fflate");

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

async function rpc(method, params) {
  const r = await (await fetch(RPC, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) })).json();
  if (r.error) throw new Error(r.error.message);
  return r.result;
}
async function deployFixture(file) {
  const { bytecode } = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", file), "utf8"));
  const hash = await rpc("eth_sendTransaction", [{ from: ME, data: bytecode, gas: "0x989680" }]);
  for (let i = 0; i < 50; i++) {
    const rc = await rpc("eth_getTransactionReceipt", [hash]);
    if (rc) return rc.contractAddress;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error("deploy timeout");
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const good = await deployFixture("good-token.json");
  const bad = await deployFixture("bad-token.json");

  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
  await ctx.addInitScript(`window.__MOCK_WALLET__=${JSON.stringify({ rpc: RPC, account: ME, chainId: 31337 })};\n${mock}`);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("pageerror:", e.message));

  // ---- /build wizard
  await page.goto(BASE + "/build");
  await page.getByTestId("download-kit").click();
  check("validation blocks empty spec", (await page.getByText("Enter a name").count()) > 0);
  await page.locator("#name").fill("Robotics Club Token");
  await page.locator("#symbol").fill("robo");
  await page.locator("#decimals").fill("6");
  await page.locator("#initialSupply").fill("500000");
  for (const f of ["pausable", "votes", "mintable"]) await page.locator(`input[name=feature-${f}]`).check();
  await page.locator("#cap").fill("100");
  check("cap below supply rejected", (await page.getByText("Cap must be ≥ initial supply").count()) > 0);
  await page.locator("#cap").fill("2000000");
  const pv = await page.getByTestId("kit-preview").innerText();
  check("preview shows CLAUDE.md for Claude Code", pv.includes("RoboticsClubToken") && pv.includes("never edit or weaken it"));
  await page.screenshot({ path: `${OUT}/build.png`, fullPage: true });

  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByTestId("download-kit").click()]);
  check("zip filename", dl.suggestedFilename() === "robo-token.zip", dl.suggestedFilename());
  const files = unzipSync(fs.readFileSync(await dl.path()));
  const names = Object.keys(files);
  const need = ["package.json", "CLAUDE.md", "AGENTS.md", "SPEC.md", "PROMPTS.md", "asdt-build.json", "scripts/deploy.ts", "test/RoboticsClubToken.acceptance.ts"];
  check("zip has all kit files", need.every((n) => names.includes("robo-token/" + n)), names.length + " files");
  const spec = JSON.parse(strFromU8(files["robo-token/asdt-build.json"]));
  check("asdt-build.json matches form", spec.symbol === "ROBO" && spec.decimals === 6 && spec.cap === "2000000" && spec.features.votes === true);
  const specPath = path.join(OUT, "asdt-build.json");
  fs.writeFileSync(specPath, JSON.stringify(spec));

  await page.getByRole("radio", { name: "Grok Build" }).click();
  check("Grok Build tab shows .mdc rules", (await page.getByTestId("kit-preview").innerText()).startsWith("---\ndescription"));

  // ---- /build/submit: bad token
  await page.goto(BASE + "/build/submit");
  await page.getByRole("button", { name: "Connect MetaMask" }).first().click();
  await page.getByTestId("wallet-chip").waitFor();
  await page.locator("#token").fill(bad);
  await page.getByRole("button", { name: "Run checks" }).click();
  await page.getByTestId("eligibility").waitFor({ timeout: 20000 });
  check("bad token not eligible", (await page.getByTestId("eligibility").innerText()) === "Not eligible");
  const badText = await page.getByTestId("report-card").innerText();
  check("bad token flags blacklist + fee", badText.includes("blacklist") && badText.includes("transfer fee"));
  check("bad token has no submit button", (await page.getByTestId("register").count()) === 0);
  await page.screenshot({ path: `${OUT}/submit-bad.png`, fullPage: true });

  // ---- good token, with spec match
  await page.getByTestId("spec-upload").setInputFiles(specPath);
  await page.locator("#token").fill(good);
  await page.getByRole("button", { name: "Run checks" }).click();
  await page.getByTestId("eligibility").getByText("Eligible for listing").waitFor({ timeout: 20000 });
  check("good token eligible", true);
  const goodText = await page.getByTestId("report-card").innerText();
  check("good token: capped mint + spec match", goodText.includes("Minting is capped") && goodText.includes("Matches your /build spec"), goodText.replace(/\n/g, " | ").slice(0, 300));
  await page.getByTestId("register").click();
  await page.getByTestId("submit-success").waitFor({ timeout: 30000 });
  check("registered on-chain", true);
  await page.screenshot({ path: `${OUT}/submit-good.png`, fullPage: true });

  // ---- gallery + token page
  await page.goto(BASE + "/tokens?tab=built");
  await page.getByTestId("built-list").getByText("Robotics Club Token").first().waitFor({ timeout: 20000 });
  check("gallery lists built token", true);
  await page.screenshot({ path: `${OUT}/tokens-built.png`, fullPage: true });
  await page.goto(BASE + "/token/" + good);
  await page.getByTestId("built-badge").waitFor({ timeout: 20000 });
  check("token page shows Built with AI badge", true);
  check("no not-factory warning on built token", (await page.getByTestId("not-factory-warning").count()) === 0);

  // ---- mobile
  const m = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mp = await m.newPage();
  for (const p of ["/build", "/build/submit"]) {
    await mp.goto(BASE + p);
    await mp.locator("h1").waitFor();
    check(`mobile ${p} no horizontal overflow`, !(await mp.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)));
  }
  await mp.goto(BASE + "/build");
  await mp.screenshot({ path: `${OUT}/build-mobile.png`, fullPage: true });

  await browser.close();
  console.log(failed ? `\n${failed} FAILED` : "\nALL PASSED");
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
