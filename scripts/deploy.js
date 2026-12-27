
const { ethers } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();

  console.log("Deploying CertificateRegistry...");
  console.log("Deployer address:", deployer.address);

  const CertificateRegistry = await ethers.getContractFactory(
    "CertificateRegistry"
  );

  const registry = await CertificateRegistry.deploy();

  await registry.waitForDeployment();

  const contractAddress = await registry.getAddress();

  console.log("CertificateRegistry deployed successfully.");
  console.log("Contract address:", contractAddress);
  console.log(
    "Network chain ID:",
    (await ethers.provider.getNetwork()).chainId.toString()
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
