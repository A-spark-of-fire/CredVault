const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("==================================================");
  console.log("Deploying CredVault Smart Contract...");
  console.log("Network:", hre.network.name);
  console.log("==================================================");

  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying from account:", deployer.address);

  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log("Account balance:", hre.ethers.formatEther(balance), "ETH");

  const CredVault = await hre.ethers.getContractFactory("CredVault");
  const credVault = await CredVault.deploy();
  await credVault.waitForDeployment();

  const contractAddress = await credVault.getAddress();
  console.log("--------------------------------------------------");
  console.log("CredVault successfully deployed to:", contractAddress);
  console.log("Contract Owner:", await credVault.owner());
  console.log("--------------------------------------------------");

  // Export contract artifacts directly into frontend & src contracts dirs
  const targetDirs = [
    path.join(__dirname, "..", "frontend", "src", "contracts"),
    path.join(__dirname, "..", "src", "contracts"),
  ];

  for (const dir of targetDirs) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  // Write address configuration
  const addressPayload = {
    address: contractAddress,
    network: hre.network.name,
    chainId: hre.network.config.chainId || 31337,
    deployedAt: new Date().toISOString(),
  };

  for (const dir of targetDirs) {
    fs.writeFileSync(
      path.join(dir, "contractAddress.json"),
      JSON.stringify(addressPayload, null, 2)
    );
  }
  console.log("Saved contract address to src/contracts/ and frontend/src/contracts/");

  // Read and copy compiled ABI artifact
  const artifactPath = path.join(
    __dirname,
    "..",
    "artifacts",
    "contracts",
    "CredVault.sol",
    "CredVault.json"
  );

  if (fs.existsSync(artifactPath)) {
    const artifactData = fs.readFileSync(artifactPath, "utf8");
    for (const dir of targetDirs) {
      fs.writeFileSync(path.join(dir, "CredVault.json"), artifactData);
    }
    console.log("Saved compiled ABI to src/contracts/ and frontend/src/contracts/");
  } else {
    console.warn("Artifact file not found yet. Make sure to run 'hardhat compile' first.");
  }

  console.log("Deployment and frontend sync complete!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Deployment failed:", error);
    process.exit(1);
  });
