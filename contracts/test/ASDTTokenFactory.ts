import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { network } from "hardhat";
import { getAddress, parseEventLogs, parseUnits, zeroAddress } from "viem";

describe("ASDTTokenFactory", async () => {
  const { viem, networkHelpers } = await network.create();
  const publicClient = await viem.getPublicClient();
  const [alice, bob, carol] = await viem.getWalletClients();

  async function deployFixture() {
    const factory = await viem.deployContract("ASDTTokenFactory");
    const asBob = await viem.getContractAt("ASDTTokenFactory", factory.address, { client: { wallet: bob } });
    return { factory, asBob };
  }
  const load = () => networkHelpers.loadFixture(deployFixture);

  async function create(
    factory: Awaited<ReturnType<typeof deployFixture>>["factory"],
    args: { name?: string; symbol?: string; decimals?: number; supply?: bigint; recipient?: `0x${string}` } = {},
  ) {
    const decimals = args.decimals ?? 18;
    const hash = await factory.write.createToken([
      args.name ?? "Physics Club Token",
      args.symbol ?? "PHY",
      decimals,
      args.supply ?? parseUnits("5000", decimals),
      args.recipient ?? alice.account.address,
    ]);
    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    const [ev] = parseEventLogs({ abi: factory.abi, logs: receipt.logs, eventName: "TokenCreated" });
    const token = await viem.getContractAt("CommunityToken", ev.args.token);
    return { token, ev, receipt };
  }

  describe("createToken", () => {
    it("deploys a token with the requested metadata and supply", async () => {
      const { factory } = await load();
      const { token } = await create(factory, { name: "Robotics Coin", symbol: "ROBO", decimals: 6, supply: 1_234_000_000n });
      assert.equal(await token.read.name(), "Robotics Coin");
      assert.equal(await token.read.symbol(), "ROBO");
      assert.equal(await token.read.decimals(), 6);
      assert.equal(await token.read.totalSupply(), 1_234_000_000n);
    });

    it("mints the entire supply to the recipient (which may differ from the creator)", async () => {
      const { factory } = await load();
      const { token } = await create(factory, { recipient: carol.account.address });
      const supply = await token.read.totalSupply();
      assert.equal(await token.read.balanceOf([carol.account.address]), supply);
      assert.equal(await token.read.balanceOf([alice.account.address]), 0n);
    });

    it("records creator and factory on the token", async () => {
      const { factory, asBob } = await load();
      const { token } = await create(asBob as unknown as typeof factory);
      assert.equal(await token.read.creator(), getAddress(bob.account.address));
      assert.equal(await token.read.factory(), getAddress(factory.address));
    });

    it("emits TokenCreated with all fields", async () => {
      const { factory } = await load();
      const supply = parseUnits("42", 18);
      const { ev } = await create(factory, { name: "Chess Club", symbol: "CHESS", supply, recipient: bob.account.address });
      assert.equal(ev.args.creator, getAddress(alice.account.address));
      assert.equal(ev.args.recipient, getAddress(bob.account.address));
      assert.equal(ev.args.name, "Chess Club");
      assert.equal(ev.args.symbol, "CHESS");
      assert.equal(ev.args.decimals, 18);
      assert.equal(ev.args.initialSupply, supply);
    });

    it("created tokens are fixed supply: no mint/burn/owner functions", async () => {
      const { factory } = await load();
      const { token } = await create(factory);
      const fns = token.abi.filter((x) => x.type === "function").map((x) => (x as { name: string }).name);
      for (const f of ["mint", "burn", "burnFrom", "owner", "pause", "transferOwnership"]) {
        assert.ok(!fns.includes(f), `unexpected ${f}`);
      }
    });

    it("created tokens behave as standard ERC-20 (transfer/approve/transferFrom)", async () => {
      const { factory } = await load();
      const { token } = await create(factory, { supply: 1000n, decimals: 0 });
      await token.write.transfer([bob.account.address, 100n]);
      await token.write.approve([bob.account.address, 50n]);
      const asBob = await viem.getContractAt("CommunityToken", token.address, { client: { wallet: bob } });
      await asBob.write.transferFrom([alice.account.address, carol.account.address, 30n]);
      assert.equal(await token.read.balanceOf([alice.account.address]), 870n);
      assert.equal(await token.read.balanceOf([bob.account.address]), 100n);
      assert.equal(await token.read.balanceOf([carol.account.address]), 30n);
      assert.equal(await token.read.allowance([alice.account.address, bob.account.address]), 20n);
      await viem.assertions.revertWithCustomError(asBob.write.transfer([carol.account.address, 101n]), token, "ERC20InsufficientBalance");
    });

    it("allows the same symbol twice (registry is not a namespace)", async () => {
      const { factory } = await load();
      const a = await create(factory);
      const b = await create(factory);
      assert.notEqual(a.token.address, b.token.address);
    });

    it("all created tokens share identical runtime bytecode (for Etherscan similar-match)", async () => {
      const { factory } = await load();
      const a = await create(factory, { name: "A Token", symbol: "AA", decimals: 0, supply: 1n });
      const b = await create(factory, { name: "Another", symbol: "BBB", decimals: 18, supply: 10n ** 20n, recipient: bob.account.address });
      assert.equal(await publicClient.getCode({ address: a.token.address }), await publicClient.getCode({ address: b.token.address }));
    });
  });

  describe("validation", () => {
    const cases: [string, Parameters<typeof create>[1], string][] = [
      ["empty name", { name: "" }, "InvalidName"],
      ["name > 32 bytes", { name: "x".repeat(33) }, "InvalidName"],
      ["name with leading space", { name: " Token" }, "InvalidName"],
      ["name with trailing space", { name: "Token " }, "InvalidName"],
      ["name with control char", { name: "Tok\nen" }, "InvalidName"],
      ["1-char symbol", { symbol: "A" }, "InvalidSymbol"],
      ["12-char symbol", { symbol: "ABCDEFGHIJKL" }, "InvalidSymbol"],
      ["lowercase symbol", { symbol: "abc" }, "InvalidSymbol"],
      ["symbol with space", { symbol: "AB C" }, "InvalidSymbol"],
      ["symbol with dash", { symbol: "AB-C" }, "InvalidSymbol"],
      ["decimals > 18", { decimals: 19, supply: 1n }, "InvalidDecimals"],
      ["zero supply", { supply: 0n }, "InvalidSupply"],
      ["supply above 1B whole tokens", { supply: parseUnits("1000000001", 18) }, "InvalidSupply"],
      ["zero recipient", { recipient: zeroAddress }, "InvalidRecipient"],
    ];
    for (const [label, args, error] of cases) {
      it(`rejects ${label}`, async () => {
        const { factory } = await load();
        await viem.assertions.revertWithCustomError(create(factory, args), factory, error);
      });
    }

    it("accepts the boundaries (32-byte name, 11-char symbol, 1B supply, 0 and 18 decimals)", async () => {
      const { factory } = await load();
      await create(factory, { name: "x".repeat(32), symbol: "ABCDEFGHIJ1", supply: parseUnits("1000000000", 18) });
      await create(factory, { decimals: 0, supply: 1_000_000_000n, symbol: "Z9" });
      assert.equal(await factory.read.tokenCount(), 2n);
    });

    it("accepts UTF-8 names", async () => {
      const { factory } = await load();
      const { token } = await create(factory, { name: "Ethiopia ቡና Token" });
      assert.equal(await token.read.name(), "Ethiopia ቡና Token");
    });
  });

  describe("registry", () => {
    it("tracks count, pagination, per-creator lists and membership", async () => {
      const { factory, asBob } = await load();
      const t1 = (await create(factory)).token.address;
      const t2 = (await create(asBob as unknown as typeof factory)).token.address;
      const t3 = (await create(factory)).token.address;

      assert.equal(await factory.read.tokenCount(), 3n);
      assert.deepEqual(await factory.read.getTokens([0n, 10n]), [t1, t2, t3]);
      assert.deepEqual(await factory.read.getTokens([1n, 1n]), [t2]);
      assert.deepEqual(await factory.read.getTokens([5n, 10n]), []);
      assert.deepEqual(await factory.read.getTokensByCreator([alice.account.address]), [t1, t3]);
      assert.deepEqual(await factory.read.getTokensByCreator([bob.account.address]), [t2]);
      assert.equal(await factory.read.isFactoryToken([t2]), true);
      assert.equal(await factory.read.isFactoryToken([alice.account.address]), false);
    });

    it("has no owner or privileged functions", async () => {
      const { factory } = await load();
      const fns = factory.abi.filter((x) => x.type === "function" && x.stateMutability !== "view" && x.stateMutability !== "pure").map((x) => (x as { name: string }).name);
      assert.deepEqual(fns, ["createToken"]);
    });
  });
});
