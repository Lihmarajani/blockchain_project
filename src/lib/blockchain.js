
import "server-only";

import { ethers } from "ethers";
import { readFileSync } from "node:fs";
import path from "node:path";

let blockchainConnection = null;

export async function getBlockchainContract() {
  if (blockchainConnection) {
    return blockchainConnection;
  }

  const rpcUrl = process.env.BLOCKCHAIN_RPC_URL;
  const chainId = Number(process.env.BLOCKCHAIN_CHAIN_ID);
  const contractAddress = process.env.BLOCKCHAIN_CONTRACT_ADDRESS;
  const privateKey = process.env.BLOCKCHAIN_PRIVATE_KEY;

  if (!rpcUrl || !contractAddress || !privateKey) {
    throw new Error("Blockchain environment variables are incomplete.");
  }

  if (!Number.isSafeInteger(chainId) || chainId <= 0) {
    throw new Error("Invalid blockchain chain ID.");
  }

  if (!ethers.isAddress(contractAddress)) {
    throw new Error("Invalid blockchain contract address.");
  }

  const artifactPath = path.join(
    process.cwd(),
    "artifacts",
    "contracts",
    "CertificateRegistry.sol",
    "CertificateRegistry.json"
  );

  let artifact;

  try {
    artifact = JSON.parse(readFileSync(artifactPath, "utf8"));
  } catch {
    throw new Error("Unable to load the CertificateRegistry contract artifact.");
  }

  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const network = await provider.getNetwork();

  if (network.chainId !== BigInt(chainId)) {
    throw new Error(
      `Blockchain network mismatch. Expected chain ID ${chainId}, received ${network.chainId}.`
    );
  }

  const signer = new ethers.Wallet(privateKey, provider);

  const contract = new ethers.Contract(
    contractAddress,
    artifact.abi,
    signer
  );

  const code = await provider.getCode(contractAddress);

  if (code === "0x") {
    throw new Error("No smart contract was found at the configured address.");
  }

  blockchainConnection = {
    provider,
    signer,
    contract,
    contractAddress,
    chainId: network.chainId.toString(),
    networkName: "Local Hardhat Network",
  };

  return blockchainConnection;
}
