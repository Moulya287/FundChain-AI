import {
  createPublicClient,
  createWalletClient,
  custom,
  http,
  type Chain,
} from "viem";

// Deployed FundChain contract address
export const CONTRACT_ADDRESS =
  "0xb896626ece93fe5492e114a6863f505b4fdc3ec5" as const;

// Local Hardhat blockchain
export const CHAIN: Chain = {
  id: 11155111,
  name: "Ethereum Sepolia",
  nativeCurrency: {
    name: "Sepolia Ether",
    symbol: "ETH",
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: ["https://ethereum-sepolia-rpc.publicnode.com"],
    },
  },
};
// FundChain Smart Contract ABI
export const CONTRACT_ABI = [
  {
    type: "function",
    name: "campaignCount",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "campaigns",
    stateMutability: "view",
    inputs: [{ name: "", type: "uint256" }],
    outputs: [
      { name: "id", type: "uint256" },
      { name: "title", type: "string" },
      { name: "creator", type: "address" },
      { name: "goal", type: "uint256" },
      { name: "totalRaised", type: "uint256" },
      { name: "deadline", type: "uint256" },
      { name: "contributorCount", type: "uint256" },
      { name: "completed", type: "bool" },
    ],
  },
  {
    type: "function",
    name: "contributions",
    stateMutability: "view",
    inputs: [
      { name: "", type: "uint256" },
      { name: "", type: "address" },
    ],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "createCampaign",
    stateMutability: "nonpayable",
    inputs: [
      { name: "_title", type: "string" },
      { name: "_goal", type: "uint256" },
      { name: "_durationDays", type: "uint256" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "contribute",
    stateMutability: "payable",
    inputs: [{ name: "_campaignId", type: "uint256" }],
    outputs: [],
  },
  {
    type: "function",
    name: "milestoneCount",
    stateMutability: "view",
    inputs: [{ name: "", type: "uint256" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "milestones",
    stateMutability: "view",
    inputs: [
      { name: "", type: "uint256" },
      { name: "", type: "uint256" },
    ],
    outputs: [
      { name: "description", type: "string" },
      { name: "amount", type: "uint256" },
      { name: "evidenceUrl", type: "string" },
      { name: "evidenceHash", type: "bytes32" },
      { name: "approved", type: "bool" },
      { name: "released", type: "bool" },
      { name: "exists", type: "bool" },
    ],
  },
  {
    type: "function",
    name: "createMilestone",
    stateMutability: "nonpayable",
    inputs: [
      { name: "_campaignId", type: "uint256" },
      { name: "_description", type: "string" },
      { name: "_amount", type: "uint256" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "submitProofAndRelease",
    stateMutability: "nonpayable",
    inputs: [
      { name: "_campaignId", type: "uint256" },
      { name: "_milestoneId", type: "uint256" },
      { name: "_evidenceUrl", type: "string" },
      { name: "_evidenceHash", type: "bytes32" },
      { name: "_signature", type: "bytes" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "oracleAddress",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "address" }],
  },
] as const;

// Public client for reading blockchain data
export const publicClient = createPublicClient({
  chain: CHAIN,
transport: http("https://ethereum-sepolia-rpc.publicnode.com", {
    fetchFn: async (url, options) => {
      if (typeof options?.body === "string") {
        const body = JSON.parse(options.body);
        const requests = Array.isArray(body) ? body : [body];

        for (const request of requests) {
          if (
            request.method === "eth_call" &&
            Array.isArray(request.params?.[0]?.authorizationList) &&
            request.params[0].authorizationList.length === 0
          ) {
            delete request.params[0].authorizationList;
          }
        }

        options = {
          ...options,
          body: JSON.stringify(body),
        };
      }

      return fetch(url, options);
    },
  }),
}) as any;

// Wallet client for MetaMask transactions
// IMPORTANT: This is synchronous, not async.
export function getWalletClient() {
  if (!window.ethereum) {
    throw new Error("MetaMask is not installed.");
  }

  return createWalletClient({
    chain: CHAIN,
    transport: custom(window.ethereum),
  });
}