import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { formatEther, parseEther, type Address } from "viem";

import {
  getWalletClient,
  publicClient,
  CHAIN,
  CONTRACT_ABI,
  CONTRACT_ADDRESS,
} from "../contract";

import {
  getRole,
  getRoleLabel,
  getPermissions,
  shortenAddress,
  type Campaign,
} from "../utils/roles";

type Milestone = {
  id: number;
  description: string;
  amount: bigint;
  evidenceUrl: string;
  evidenceHash: string;
  approved: boolean;
  released: boolean;
  exists: boolean;
};

type MilestonesProps = {
  campaigns: Campaign[];
  walletAddress: Address | "";
  onRefresh: () => Promise<void>;
};

function Milestones({
  campaigns,
  walletAddress,
  onRefresh,
}: MilestonesProps) {
  const [selectedCampaign, setSelectedCampaign] = useState("");
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [proofInputs, setProofInputs] = useState<Record<number, string>>({});
  const [myCampaignContribution, setMyCampaignContribution] = useState<bigint>(0n);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const selected = campaigns.find(
    (campaign) => String(campaign.id) === selectedCampaign
  );

  const role = selected
    ? getRole(selected, walletAddress, myCampaignContribution)
    : "visitor";

  const permissions = getPermissions(role, walletAddress);

  const loadMyContributionForCampaign = async () => {
    if (!selectedCampaign || !walletAddress) {
      setMyCampaignContribution(0n);
      return;
    }

    try {
      const contribution = await publicClient.readContract({
        address: CONTRACT_ADDRESS,
        abi: CONTRACT_ABI,
        functionName: "contributions",
        args: [BigInt(selectedCampaign), walletAddress],
      });
      setMyCampaignContribution(contribution as bigint);
    } catch (error) {
      console.error("Could not load contribution:", error);
      setMyCampaignContribution(0n);
    }
  };

  const loadMilestones = async () => {
    if (!selectedCampaign) {
      setMilestones([]);
      setMyCampaignContribution(0n);
      return;
    }

    try {
      const campaignId = BigInt(selectedCampaign);

      const count = await publicClient.readContract({
        address: CONTRACT_ADDRESS,
        abi: CONTRACT_ABI,
        functionName: "milestoneCount",
        args: [campaignId],
      });

      const loaded: Milestone[] = [];

      for (let i = 1n; i <= count; i++) {
        const result = await publicClient.readContract({
          address: CONTRACT_ADDRESS,
          abi: CONTRACT_ABI,
          functionName: "milestones",
          args: [campaignId, i],
        });

        loaded.push({
          id: Number(i),
          description: result[0],
          amount: result[1],
          evidenceUrl: result[2],
          evidenceHash: result[3],
          approved: result[4],
          released: result[5],
          exists: result[6],
        });
      }

      setMilestones(loaded);
      await loadMyContributionForCampaign();
    } catch (error) {
      console.error("Could not load milestones:", error);
      setMessage("Unable to load milestones. Please try again.");
    }
  };

  useEffect(() => {
    void loadMilestones();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCampaign, campaigns, walletAddress]);

  const handleCreateMilestone = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!selectedCampaign || !description.trim() || !amount) {
      setMessage("Please enter the milestone details.");
      return;
    }

    try {
      const parsedAmount = parseEther(amount);

      if (parsedAmount <= 0n) {
        setMessage("Milestone amount must be greater than zero.");
        return;
      }

      setLoading(true);
      setMessage("Creating milestone...");

      const walletClient = getWalletClient();
      const hash = await walletClient.writeContract({
        address: CONTRACT_ADDRESS,
        abi: CONTRACT_ABI,
        functionName: "createMilestone",
        args: [BigInt(selectedCampaign), description.trim(), parsedAmount],
        account: walletAddress,
        chain: CHAIN,
        gas: 3000000n,
      } as never);

      await publicClient.waitForTransactionReceipt({ hash });

      setMessage("Milestone created successfully!");
      setDescription("");
      setAmount("");
      await loadMilestones();
      await onRefresh();
    } catch (error) {
      console.error(error);
      setMessage("Failed to create milestone.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitProofAndRelease = async (milestoneId: number) => {
    const proof = proofInputs[milestoneId]?.trim();

    if (!proof || !selectedCampaign || !selected) {
      setMessage("Please enter proof for this milestone.");
      return;
    }

    setLoading(true);
    setMessage("Consulting AI Oracle...");

    try {
      // ── DYNAMIC TRUST: Read previous milestones ──
      let approvedCount = 0;
      let totalPast = milestoneId - 1;
      for (let i = 1; i < milestoneId; i++) {
        const m = await publicClient.readContract({
          address: CONTRACT_ADDRESS,
          abi: CONTRACT_ABI,
          functionName: "milestones",
          args: [BigInt(selected.id), BigInt(i)],
        });
        if (m[4] === true) approvedCount++;
      }
      let prevTrustScore = 50.0;
      if (totalPast > 0) {
        prevTrustScore = 50.0 + (approvedCount * 20) - ((totalPast - approvedCount) * 10);
      }

  const aiRes = await fetch(`${import.meta.env.VITE_API_URL || "http://localhost:8000"}/oracle_decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaign_id: Number(selected.id),
          milestone_id: milestoneId,
          evidence_url: proof,
          prev_trust_score: prevTrustScore,
        })
      });

      const mlResult = await aiRes.json();

      if (mlResult.decision === "REJECT") {
        setMessage(`❌ AI Oracle Blocked: ${mlResult.reason}`);
        setLoading(false);
        return;
      }

      setMessage("✅ AI Oracle Approved. Executing Automated Escrow Release...");

      const walletClient = getWalletClient();
      const hash = await walletClient.writeContract({
        address: CONTRACT_ADDRESS,
        abi: CONTRACT_ABI,
        functionName: "submitProofAndRelease",
        args: [
          BigInt(selected.id),
          BigInt(milestoneId),
          proof,
          mlResult.evidence_hash as `0x${string}`,
          mlResult.signature as `0x${string}`,
        ],
        account: walletAddress,
        chain: CHAIN,
        gas: 3000000n,
      } as never);

      await publicClient.waitForTransactionReceipt({ hash });
      await new Promise((resolve) => setTimeout(resolve, 1000));
      
      setMessage("💰 Milestone verified! Funds automatically released.");
      setProofInputs((prev) => ({ ...prev, [milestoneId]: "" }));
      
      await loadMilestones();
      await onRefresh();

    } catch (error: any) {
      console.error(error);
      const errorMessage = error?.shortMessage || error?.message || "Transaction failed.";
      setMessage(`❌ Blockchain Error: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="campaign-section milestone-page">
      <div className="section-kicker">ESCROW & TRANSPARENT RELEASES</div>
      <h2 className="milestone-title">Milestone Escrow</h2>
      <p className="milestone-subtitle">
        Submit cryptographic proof. The AI Oracle verifies the project state, and the Smart Contract automatically releases the funds.
      </p>

      <div className="form-group">
        <label htmlFor="milestone-campaign">Select a campaign</label>
        <select
          id="milestone-campaign"
          className="milestone-select"
          value={selectedCampaign}
          onChange={(event) => {
            setSelectedCampaign(event.target.value);
            setMessage("");
          }}
        >
          <option value="">Choose a campaign</option>
          {campaigns.map((campaign) => (
            <option key={String(campaign.id)} value={String(campaign.id)}>
              {campaign.title}
            </option>
          ))}
        </select>
      </div>

      {message && <p className="status-message">{message}</p>}

      {!selectedCampaign && (
        <p>Select a campaign to view its milestones.</p>
      )}

      {selected && (
        <>
          <div className="milestone-role-banner">
            <div>
              <strong>Your role: {getRoleLabel(role)}</strong>
              <span>{walletAddress ? shortenAddress(walletAddress) : "Wallet not connected"}</span>
            </div>
            <div className="milestone-role-stats">
              <span>Your contribution: <strong>{formatEther(myCampaignContribution)} ETH</strong></span>
            </div>
          </div>

          <div className="milestone-campaign-info">
            <h3>{selected.title}</h3>
            <p>Goal: {formatEther(selected.goal)} ETH · Raised: {formatEther(selected.raised)} ETH</p>
            <p>Creator: {shortenAddress(selected.creator)} {role === "owner" && <span className="milestone-owner-tag">You</span>}</p>
          </div>

          {permissions.canCreateMilestone && (
            <form onSubmit={handleCreateMilestone} className="create-form">
              <h3>Add a milestone</h3>
              <div className="form-group">
                <label>Description</label>
                <input value={description} onChange={(e) => setDescription(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Funds required (ETH)</label>
                <input type="number" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} required />
              </div>
              <button type="submit" className="primary-button" disabled={loading}>
                {loading ? "Processing..." : "Add milestone"}
              </button>
            </form>
          )}

          <div className="milestone-list">
            <h3>Campaign milestones</h3>
            {milestones.length === 0 && <p>No milestones have been added yet.</p>}

            {milestones.map((milestone) => (
              <article className="milestone-input-card" key={milestone.id}>
                <div className="milestone-input-heading">
                  <h4>Milestone {milestone.id}: {milestone.description}</h4>
                  <strong>{formatEther(milestone.amount)} ETH</strong>
                </div>

                {milestone.evidenceUrl && (
                  <>
                    <p><strong>Submitted proof:</strong> {milestone.evidenceUrl}</p>
                    <p><strong>Status:</strong> {milestone.released ? "✅ Funds Escrow-Released" : "Approved"}</p>
                  </>
                )}

                {!milestone.released && permissions.canSubmitProof && (
                  <div className="form-group" style={{ marginTop: '16px' }}>
                    <label>Submit milestone proof (Triggers AI & Escrow)</label>
                    <textarea
                      value={proofInputs[milestone.id] || ""}
                      onChange={(event) =>
                        setProofInputs((prev) => ({ ...prev, [milestone.id]: event.target.value }))
                      }
                      placeholder="Enter proof details (e.g., IPFS link or description)"
                    />
                    <button
                      type="button"
                      className="primary-button"
                      disabled={loading}
                      onClick={() => handleSubmitProofAndRelease(milestone.id)}
                    >
                      {loading ? "Verifying..." : "Verify & Release Funds"}
                    </button>
                  </div>
                )}

                {milestone.released && (
                  <p style={{ color: '#4ade80', marginTop: '12px' }}>
                    <strong>✅ Escrow Released: Funds transferred to creator.</strong>
                  </p>
                )}
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export default Milestones;