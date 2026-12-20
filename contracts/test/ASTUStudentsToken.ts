import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { network } from "hardhat";
import { getAddress, parseUnits, zeroAddress, maxUint256 } from "viem";

const SUPPLY = parseUnits("100000", 18);

describe("ASTUStudentsToken", async () => {
  const { viem, networkHelpers } = await network.create();
  const publicClient = await viem.getPublicClient();
  const [deployer, alice, bob, carol] = await viem.getWalletClients();

  async function deployFixture() {
    const token = await viem.deployContract("ASTUStudentsToken");
    const asAlice = await viem.getContractAt("ASTUStudentsToken", token.address, {
      client: { wallet: alice },
    });
    const asBob = await viem.getContractAt("ASTUStudentsToken", token.address, {
      client: { wallet: bob },
    });
    return { token, asAlice, asBob };
  }
  const load = () => networkHelpers.loadFixture(deployFixture);

  describe("Deployment & metadata", () => {
    it("deploys to a contract address", async () => {
      const { token } = await load();
      const code = await publicClient.getCode({ address: token.address });
      assert.ok(code && code.length > 2);
    });

    it("has the correct name, symbol and decimals", async () => {
      const { token } = await load();
      assert.equal(await token.read.name(), "ASTU Students Token");
      assert.equal(await token.read.symbol(), "ASDT");
      assert.equal(await token.read.decimals(), 18);
    });

    it("has a fixed total supply of exactly 100,000 ASDT", async () => {
      const { token } = await load();
      assert.equal(await token.read.totalSupply(), SUPPLY);
      assert.equal(await token.read.INITIAL_SUPPLY(), SUPPLY);
      assert.equal(SUPPLY, 100_000n * 10n ** 18n);
    });

    it("assigns the entire supply to the deployer", async () => {
      const { token } = await load();
      assert.equal(await token.read.balanceOf([deployer.account.address]), SUPPLY);
      assert.equal(await token.read.balanceOf([alice.account.address]), 0n);
    });

    it("emits a mint Transfer event from the zero address on deployment", async () => {
      const { token } = await load();
      const events = await publicClient.getContractEvents({
        address: token.address,
        abi: token.abi,
        eventName: "Transfer",
        fromBlock: 0n,
      });
      assert.equal(events.length, 1);
      assert.equal(events[0].args.from, zeroAddress);
      assert.equal(events[0].args.to, getAddress(deployer.account.address));
      assert.equal(events[0].args.value, SUPPLY);
    });

    it("exposes no mint function (supply cannot be increased)", async () => {
      const { token } = await load();
      const fnNames = token.abi
        .filter((x) => x.type === "function")
        .map((x) => (x as { name: string }).name);
      for (const forbidden of ["mint", "_mint", "burn", "owner", "transferOwnership"]) {
        assert.ok(!fnNames.includes(forbidden), `unexpected function ${forbidden}`);
      }
    });
  });

  describe("Transfers", () => {
    it("transfers tokens and updates balances", async () => {
      const { token } = await load();
      const amount = parseUnits("250.5", 18);
      await token.write.transfer([alice.account.address, amount]);
      assert.equal(await token.read.balanceOf([alice.account.address]), amount);
      assert.equal(await token.read.balanceOf([deployer.account.address]), SUPPLY - amount);
      assert.equal(await token.read.totalSupply(), SUPPLY);
    });

    it("emits a Transfer event", async () => {
      const { token } = await load();
      const amount = parseUnits("10", 18);
      await viem.assertions.emitWithArgs(
        token.write.transfer([alice.account.address, amount]),
        token,
        "Transfer",
        [getAddress(deployer.account.address), getAddress(alice.account.address), amount],
      );
    });

    it("allows zero-value transfers", async () => {
      const { token } = await load();
      await token.write.transfer([alice.account.address, 0n]);
      assert.equal(await token.read.balanceOf([alice.account.address]), 0n);
    });

    it("reverts when the sender has insufficient balance", async () => {
      const { token, asAlice } = await load();
      await viem.assertions.revertWithCustomErrorWithArgs(
        asAlice.write.transfer([bob.account.address, 1n]),
        token,
        "ERC20InsufficientBalance",
        [getAddress(alice.account.address), 0n, 1n],
      );
    });

    it("reverts when transferring more than the full supply", async () => {
      const { token } = await load();
      await viem.assertions.revertWithCustomError(
        token.write.transfer([alice.account.address, SUPPLY + 1n]),
        token,
        "ERC20InsufficientBalance",
      );
    });

    it("reverts when transferring to the zero address", async () => {
      const { token } = await load();
      await viem.assertions.revertWithCustomErrorWithArgs(
        token.write.transfer([zeroAddress, 1n]),
        token,
        "ERC20InvalidReceiver",
        [zeroAddress],
      );
    });
  });

  describe("Approvals & allowances", () => {
    it("starts with zero allowance", async () => {
      const { token } = await load();
      assert.equal(
        await token.read.allowance([deployer.account.address, alice.account.address]),
        0n,
      );
    });

    it("approves a spender and emits Approval", async () => {
      const { token } = await load();
      const amount = parseUnits("500", 18);
      await viem.assertions.emitWithArgs(
        token.write.approve([alice.account.address, amount]),
        token,
        "Approval",
        [getAddress(deployer.account.address), getAddress(alice.account.address), amount],
      );
      assert.equal(
        await token.read.allowance([deployer.account.address, alice.account.address]),
        amount,
      );
    });

    it("overwrites an existing allowance on re-approval (including to zero)", async () => {
      const { token } = await load();
      await token.write.approve([alice.account.address, 100n]);
      await token.write.approve([alice.account.address, 40n]);
      assert.equal(await token.read.allowance([deployer.account.address, alice.account.address]), 40n);
      await token.write.approve([alice.account.address, 0n]);
      assert.equal(await token.read.allowance([deployer.account.address, alice.account.address]), 0n);
    });

    it("allows approving more than the owner's balance", async () => {
      const { asAlice, token } = await load();
      await asAlice.write.approve([bob.account.address, 1_000n]);
      assert.equal(await token.read.allowance([alice.account.address, bob.account.address]), 1_000n);
    });

    it("reverts when approving the zero address as spender", async () => {
      const { token } = await load();
      await viem.assertions.revertWithCustomErrorWithArgs(
        token.write.approve([zeroAddress, 1n]),
        token,
        "ERC20InvalidSpender",
        [zeroAddress],
      );
    });
  });

  describe("transferFrom", () => {
    it("lets an approved spender move tokens and reduces the allowance", async () => {
      const { token, asAlice } = await load();
      const approved = parseUnits("1000", 18);
      const spent = parseUnits("300", 18);
      await token.write.approve([alice.account.address, approved]);

      await viem.assertions.emitWithArgs(
        asAlice.write.transferFrom([deployer.account.address, carol.account.address, spent]),
        token,
        "Transfer",
        [getAddress(deployer.account.address), getAddress(carol.account.address), spent],
      );

      assert.equal(await token.read.balanceOf([carol.account.address]), spent);
      assert.equal(await token.read.balanceOf([deployer.account.address]), SUPPLY - spent);
      assert.equal(
        await token.read.allowance([deployer.account.address, alice.account.address]),
        approved - spent,
      );
    });

    it("can spend the exact allowance, leaving zero", async () => {
      const { token, asAlice } = await load();
      await token.write.approve([alice.account.address, 77n]);
      await asAlice.write.transferFrom([deployer.account.address, bob.account.address, 77n]);
      assert.equal(await token.read.allowance([deployer.account.address, alice.account.address]), 0n);
    });

    it("does not reduce an infinite (max uint256) allowance", async () => {
      const { token, asAlice } = await load();
      await token.write.approve([alice.account.address, maxUint256]);
      await asAlice.write.transferFrom([deployer.account.address, bob.account.address, 5n]);
      assert.equal(
        await token.read.allowance([deployer.account.address, alice.account.address]),
        maxUint256,
      );
    });

    it("reverts without any approval", async () => {
      const { token, asAlice } = await load();
      await viem.assertions.revertWithCustomErrorWithArgs(
        asAlice.write.transferFrom([deployer.account.address, alice.account.address, 1n]),
        token,
        "ERC20InsufficientAllowance",
        [getAddress(alice.account.address), 0n, 1n],
      );
    });

    it("reverts when exceeding the allowance", async () => {
      const { token, asAlice } = await load();
      await token.write.approve([alice.account.address, 10n]);
      await viem.assertions.revertWithCustomErrorWithArgs(
        asAlice.write.transferFrom([deployer.account.address, alice.account.address, 11n]),
        token,
        "ERC20InsufficientAllowance",
        [getAddress(alice.account.address), 10n, 11n],
      );
    });

    it("reverts when the owner's balance is insufficient despite allowance", async () => {
      const { token, asAlice, asBob } = await load();
      await asAlice.write.approve([bob.account.address, 1_000n]); // alice holds 0
      await viem.assertions.revertWithCustomError(
        asBob.write.transferFrom([alice.account.address, bob.account.address, 1n]),
        token,
        "ERC20InsufficientBalance",
      );
    });

    it("reverts when transferring to the zero address", async () => {
      const { token, asAlice } = await load();
      await token.write.approve([alice.account.address, 10n]);
      await viem.assertions.revertWithCustomError(
        asAlice.write.transferFrom([deployer.account.address, zeroAddress, 1n]),
        token,
        "ERC20InvalidReceiver",
      );
    });

    it("does not let a spender use allowance granted to someone else", async () => {
      const { token, asBob } = await load();
      await token.write.approve([alice.account.address, 100n]);
      await viem.assertions.revertWithCustomError(
        asBob.write.transferFrom([deployer.account.address, bob.account.address, 1n]),
        token,
        "ERC20InsufficientAllowance",
      );
    });
  });
});
