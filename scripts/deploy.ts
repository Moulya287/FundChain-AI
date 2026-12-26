
import { network } from "hardhat";

async function main() {
  console.log("Connecting to Sepolia network...");

  const { viem } = await network.create("sepolia");

  const oracleAddress = "0x0EA236Cace8d8CFC961c35797282c4c79AD9D6a4";

  console.log(`Deploying FundChain with Oracle: ${oracleAddress}...`);

  const fundChain = await viem.deployContract("FundChain", [oracleAddress]);

  console.log("FundChain deployed successfully!");
  console.log(`Contract address: ${fundChain.address}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
