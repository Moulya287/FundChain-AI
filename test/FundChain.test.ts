import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { network } from "hardhat";
import { parseEther } from "viem";

describe("FundChain Escrow", async function () {
  const { viem } = await network.create();

  // Helper: Deploy contract and create a campaign
  // Note: We pass a dummy oracle address for testing
  async function deployCampaign() {
    const fundChain = await viem.deployContract("FundChain", [
      "0x9965507d1a55bcc2695c58ba16fb37d819b0a4dc", // Oracle Address (Account #5)
    ]);

    await fundChain.write.createCampaign([
      "Help Build a School",
      parseEther("10"),
      30n,
    ]);

    return fundChain;
  }

  // 1. Campaign creation
  it("should create a campaign successfully", async function () {
    const fundChain = await deployCampaign();
    const count = await fundChain.read.campaignCount();
    assert.equal(count, 1n);
  });

  // 2. Reject empty campaign title
  it("should reject an empty campaign title", async function () {
    const fundChain = await viem.deployContract("FundChain", [
      "0x9965507d1a55bcc2695c58ba16fb37d819b0a4dc",
    ]);

    await viem.assertions.revertWith(
      fundChain.write.createCampaign(["", parseEther("10"), 30n]),
      "Title required"
    );
  });

  // 3. Reject zero funding goal
  it("should reject a zero funding goal", async function () {
    const fundChain = await viem.deployContract("FundChain", [
      "0x9965507d1a55bcc2695c58ba16fb37d819b0a4dc",
    ]);

    await viem.assertions.revertWith(
      fundChain.write.createCampaign(["School Project", 0n, 30n]),
      "Goal must be greater than zero"
    );
  });

  // 4. Reject invalid campaign ID
  it("should reject contributions to a campaign that does not exist", async function () {
    const fundChain = await viem.deployContract("FundChain", [
      "0x9965507d1a55bcc2695c58ba16fb37d819b0a4dc",
    ]);

    await viem.assertions.revertWith(
      fundChain.write.contribute([99n], { value: parseEther("1") }),
      "Campaign does not exist"
    );
  });

  // 5. Reject zero contribution
  it("should reject a zero ETH contribution", async function () {
    const fundChain = await deployCampaign();

    await viem.assertions.revertWith(
      fundChain.write.contribute([1n], { value: 0n }),
      "Contribution must be greater than zero"
    );
  });

  // 6. Record valid contribution
  it("should record contributions and update campaign totals", async function () {
    const fundChain = await deployCampaign();
    const walletClients = await viem.getWalletClients();
    const contributorAddress = walletClients[1].account.address;

    await fundChain.write.contribute([1n], {
      account: contributorAddress,
      value: parseEther("1"),
    });

    const contribution = await fundChain.read.contributions([1n, contributorAddress]);
    const campaign = await fundChain.read.campaigns([1n]);

    assert.equal(contribution, parseEther("1"));
    assert.equal(campaign[4], parseEther("1"));
    assert.equal(campaign[6], 1n);
  });

  // 7. Count the same contributor only once
  it("should count the same contributor only once", async function () {
    const fundChain = await deployCampaign();
    const walletClients = await viem.getWalletClients();
    const contributorAddress = walletClients[1].account.address;

    await fundChain.write.contribute([1n], { account: contributorAddress, value: parseEther("1") });
    await fundChain.write.contribute([1n], { account: contributorAddress, value: parseEther("2") });

    const contribution = await fundChain.read.contributions([1n, contributorAddress]);
    const campaign = await fundChain.read.campaigns([1n]);

    assert.equal(contribution, parseEther("3"));
    assert.equal(campaign[4], parseEther("3"));
    assert.equal(campaign[6], 1n);
  });

  // 8. Create milestone successfully
  it("should allow the campaign creator to create a milestone", async function () {
    const fundChain = await deployCampaign();

    await fundChain.write.createMilestone([1n, "Complete school foundation", parseEther("2")]);

    const milestone = await fundChain.read.milestones([1n, 1n]);

    assert.equal(milestone[0], "Complete school foundation");
    assert.equal(milestone[1], parseEther("2"));
    assert.equal(milestone[4], false); // approved
    assert.equal(milestone[5], false); // released
    assert.equal(milestone[6], true);  // exists

    assert.equal(await fundChain.read.milestoneCount([1n]), 1n);
  });

  // 9. Only creator can create milestones
  it("should reject milestone creation by a non-creator", async function () {
    const fundChain = await deployCampaign();
    const walletClients = await viem.getWalletClients();

    await viem.assertions.revertWith(
      fundChain.write.createMilestone([1n, "Build classrooms", parseEther("2")], {
        account: walletClients[1].account.address,
      }),
      "Only creator can create milestones"
    );
  });

  // 10. Reject milestone allocation exceeding campaign goal
  it("should reject milestone allocation exceeding the campaign goal", async function () {
    const fundChain = await deployCampaign();

    await viem.assertions.revertWith(
      fundChain.write.createMilestone([1n, "Build school", parseEther("11")]),
      "Milestone allocation exceeds goal"
    );
  });

  // 11. THE NEW ESCROW TEST: Verify Oracle Signature Rejection
  it("should reject funds release if Oracle signature is invalid", async function () {
    const fundChain = await deployCampaign();
    const walletClients = await viem.getWalletClients();
    const contributorAddress = walletClients[1].account.address;

    // 1. Backer contributes 2 ETH
    await fundChain.write.contribute([1n], {
      account: contributorAddress,
      value: parseEther("2"),
    });

    // 2. Creator defines a 2 ETH milestone
    await fundChain.write.createMilestone([1n, "Complete foundation", parseEther("2")]);

    // 3. Attempt to submit proof with a FAKE signature
    const fakeEvidenceHash = "0x0000000000000000000000000000000000000000000000000000000000000000";
    const fakeSignature = "0x1234567890123456789012345678901234567890123456789012345678901234567890123456789012345678901234567890123456789012345678901234567890"; // Invalid signature

    // 4. The contract MUST reject it
    await viem.assertions.revertWith(
      fundChain.write.submitProofAndRelease([
        1n, 
        1n, 
        "ipfs://school-proof", 
        fakeEvidenceHash as `0x${string}`, 
        fakeSignature as `0x${string}`
      ]),
      "Invalid AI Oracle Signature"
    );
  });
});