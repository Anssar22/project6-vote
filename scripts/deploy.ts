import { network } from "hardhat";
import { ethers as ethersLib } from "ethers";

function toBytes32(text: string): string {
  return ethersLib.encodeBytes32String(text);
}

async function main() {
  const connection = await network.connect("bscTestnet");
  const { ethers } = connection;

  const [deployer] = await ethers.getSigners();

  console.log("Deploying from:", deployer.address);

  const proposalNames = [
    toBytes32("Option 1"),
    toBytes32("Option 2"),
    toBytes32("Option 3"),
  ];

  const ballot = await ethers.deployContract("Ballot", [proposalNames]);

  await ballot.waitForDeployment();

  console.log("Ballot deployed to:", await ballot.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});