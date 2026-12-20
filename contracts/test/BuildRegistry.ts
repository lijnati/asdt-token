import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { network } from "hardhat";
import { getAddress, parseUnits } from "viem";

describe("BuildRegistry", async () => {
  const { viem, networkHelpers } = await network.create();
  const [alice, bob] = await viem.getWalletClients();

  async function fixture() {
    const registry = await viem.deployContract("BuildRegistry");
    // Any ERC-20 works; ASDT mints 100k to alice (the deployer).
    const token = await viem.deployContract("ASTUStudentsToken");
    const asBob = await viem.getContractAt("BuildRegistry", registry.address, { client: { wallet: bob } });
    return { registry, token, asBob };
  }
  const load = () => networkHelpers.loadFixture(fixture);

  it("starts empty", async () => {
    const { registry } = await load();
    assert.equal(await registry.read.tokenCount(), 0n);
    assert.deepEqual(await registry.read.getTokens([0n, 10n]), []);
  });

  it("registers a token held by the submitter and emits an event", async () => {
    const { registry, token } = await load();
    await viem.assertions.emitWithArgs(registry.write.register([token.address]), registry, "TokenRegistered", [
      getAddress(token.address),
      getAddress(alice.account.address),
    ]);
    assert.equal(await registry.read.isRegistered([token.address]), true);
    assert.equal(await registry.read.tokenCount(), 1n);
    assert.deepEqual(await registry.read.getTokens([0n, 10n]), [getAddress(token.address)]);
    const entry = await registry.read.entryOf([token.address]);
    assert.equal(entry.submitter, getAddress(alice.account.address));
    assert.ok(entry.registeredAt > 0n);
  });

  it("rejects duplicates", async () => {
    const { registry, token } = await load();
    await registry.write.register([token.address]);
    await viem.assertions.revertWithCustomError(registry.write.register([token.address]), registry, "AlreadyRegistered");
  });

  it("rejects submitters with zero balance", async () => {
    const { token, asBob } = await load();
    await viem.assertions.revertWithCustomError(asBob.write.register([token.address]), asBob, "NotATokenHolder");
  });

  it("accepts any holder, not only the deployer", async () => {
    const { token, asBob } = await load();
    await token.write.transfer([bob.account.address, parseUnits("1", 18)]);
    await asBob.write.register([token.address]);
    assert.equal((await asBob.read.entryOf([token.address])).submitter, getAddress(bob.account.address));
  });

  it("rejects addresses without code", async () => {
    const { registry } = await load();
    await viem.assertions.revertWithCustomError(registry.write.register([bob.account.address]), registry, "NotAContract");
  });

  it("rejects contracts that are not ERC-20", async () => {
    const { registry } = await load();
    const other = await viem.deployContract("BuildRegistry");
    await viem.assertions.revertWithCustomError(registry.write.register([other.address]), registry, "NotATokenHolder");
  });

  it("paginates", async () => {
    const { registry } = await load();
    const tokens = [];
    for (let i = 0; i < 3; i++) {
      const t = await viem.deployContract("ASTUStudentsToken");
      await registry.write.register([t.address]);
      tokens.push(getAddress(t.address));
    }
    assert.deepEqual(await registry.read.getTokens([1n, 5n]), tokens.slice(1));
    assert.deepEqual(await registry.read.getTokens([5n, 5n]), []);
  });
});
