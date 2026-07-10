const hre = require("hardhat");

async function main() {
  console.log("Memulai deployment Smart Contract...");

  // Mendapatkan deployer wallet
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying contract dengan akun:", deployer.address);

  // Deploy CertificateVerification
  const CertificateVerification = await hre.ethers.getContractFactory("CertificateVerification");
  const contract = await CertificateVerification.deploy();

  await contract.waitForDeployment();
  const contractAddress = await contract.getAddress();

  console.log("------------------------------------------------");
  console.log("Smart Contract BERHASIL DIDEPLOY!");
  console.log("Alamat Kontrak:", contractAddress);
  console.log("Owner Kontrak :", await contract.owner());
  console.log("------------------------------------------------");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
