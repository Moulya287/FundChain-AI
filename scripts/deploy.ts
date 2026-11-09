import { network } from "hardhat";

async function main() {
  console.log("Connecting to local Hardhat network...");
  const { viem } = await network.create();

  // 🔥 THE AI ORACLE ADDRESS (Hardhat Account #5)
  const oracleAddress = "0x9965507d1a55bcc2695c58ba16fb37d819b0a4dc";

  console.log(`Deploying FundChain contract with Oracle: ${oracleAddress}...`);

  const fundChain = await viem.deployContract("FundChain", [oracleAddress]);

  console.log("FundChain deployed successfully!");
  console.log(`Contract address: ${fundChain.address}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});