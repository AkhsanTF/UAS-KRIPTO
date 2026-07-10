const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("CertificateVerification Smart Contract", function () {
  let CertificateVerification;
  let contract;
  let owner;
  let authorizedIssuer;
  let unauthorizedUser;

  beforeEach(async function () {
    // Mendapatkan akun signers
    [owner, authorizedIssuer, unauthorizedUser] = await ethers.getSigners();

    // Deploy kontrak
    CertificateVerification = await ethers.getContractFactory("CertificateVerification");
    contract = await CertificateVerification.deploy();
    await contract.waitForDeployment();
  });

  describe("Deployment & Hak Akses Awal", function () {
    it("Harus menetapkan deployer sebagai owner kontrak", async function () {
      expect(await contract.owner()).to.equal(owner.address);
    });

    it("Harus memberikan status authorized issuer kepada owner secara default", async function () {
      expect(await contract.authorizedIssuers(owner.address)).to.equal(true);
    });

    it("Harus mengembalikan status tidak terdaftar untuk wallet lainnya", async function () {
      expect(await contract.authorizedIssuers(authorizedIssuer.address)).to.equal(false);
    });
  });

  describe("Manajemen Penerbit (Issuer Management)", function () {
    it("Owner harus dapat mengesahkan penerbit baru", async function () {
      await expect(contract.connect(owner).authorizeIssuer(authorizedIssuer.address))
        .to.emit(contract, "IssuerAuthorized")
        .withArgs(authorizedIssuer.address);

      expect(await contract.authorizedIssuers(authorizedIssuer.address)).to.equal(true);
    });

    it("Bukan owner tidak boleh mengesahkan penerbit baru", async function () {
      await expect(
        contract.connect(unauthorizedUser).authorizeIssuer(authorizedIssuer.address)
      ).to.be.revertedWith("Hanya pemilik kontrak yang dapat memanggil fungsi ini");
    });

    it("Owner harus dapat mencabut status penerbit", async function () {
      // Daftarkan dulu
      await contract.connect(owner).authorizeIssuer(authorizedIssuer.address);
      
      // Cabut status
      await expect(contract.connect(owner).deauthorizeIssuer(authorizedIssuer.address))
        .to.emit(contract, "IssuerDeauthorized")
        .withArgs(authorizedIssuer.address);

      expect(await contract.authorizedIssuers(authorizedIssuer.address)).to.equal(false);
    });
  });

  describe("Penerbitan Sertifikat (Certificate Issuance)", function () {
    const certNumber = "CERT-2026-00001";
    const ownerName = "Alice Smith";
    // Contoh hash SHA-256 (32 bytes)
    const certHash = ethers.keccak256(ethers.toUtf8Bytes("alice-pdf-cert"));

    beforeEach(async function () {
      // Otorisasi wallet issuer
      await contract.connect(owner).authorizeIssuer(authorizedIssuer.address);
    });

    it("Penerbit yang sah harus dapat mendaftarkan sertifikat", async function () {
      await expect(
        contract.connect(authorizedIssuer).issueCertificate(certHash, certNumber, ownerName)
      )
        .to.emit(contract, "CertificateIssued")
        .withArgs(certHash, certNumber, ownerName, authorizedIssuer.address, anyValue => true);

      // Verifikasi data tersimpan
      const cert = await contract.getCertificate(certHash);
      expect(cert.certificateId).to.equal(certNumber);
      expect(cert.ownerName).to.equal(ownerName);
      expect(cert.issuer).to.equal(authorizedIssuer.address);
      expect(cert.revoked).to.equal(false);
    });

    it("Wallet tidak terdaftar tidak boleh mendaftarkan sertifikat", async function () {
      await expect(
        contract.connect(unauthorizedUser).issueCertificate(certHash, certNumber, ownerName)
      ).to.be.revertedWith("Hanya penerbit resmi yang diizinkan");
    });

    it("Tidak boleh mendaftarkan hash sertifikat yang sama dua kali", async function () {
      await contract.connect(authorizedIssuer).issueCertificate(certHash, certNumber, ownerName);
      
      await expect(
        contract.connect(authorizedIssuer).issueCertificate(certHash, "CERT-2026-00002", "Bob")
      ).to.be.revertedWith("Hash sertifikat sudah terdaftar sebelumnya");
    });
  });

  describe("Pencabutan Sertifikat (Certificate Revocation)", function () {
    const certNumber = "CERT-2026-00001";
    const ownerName = "Alice Smith";
    const certHash = ethers.keccak256(ethers.toUtf8Bytes("alice-pdf-cert"));

    beforeEach(async function () {
      await contract.connect(owner).authorizeIssuer(authorizedIssuer.address);
      await contract.connect(authorizedIssuer).issueCertificate(certHash, certNumber, ownerName);
    });

    it("Penerbit sah harus dapat mencabut sertifikat", async function () {
      await expect(contract.connect(authorizedIssuer).revokeCertificate(certHash))
        .to.emit(contract, "CertificateRevoked")
        .withArgs(certHash, authorizedIssuer.address, anyValue => true);

      const cert = await contract.getCertificate(certHash);
      expect(cert.revoked).to.equal(true);
    });

    it("Bukan penerbit terdaftar tidak boleh mencabut sertifikat", async function () {
      await expect(
        contract.connect(unauthorizedUser).revokeCertificate(certHash)
      ).to.be.revertedWith("Hanya penerbit resmi yang diizinkan");
    });

    it("Tidak boleh mencabut sertifikat yang sudah dicabut sebelumnya", async function () {
      await contract.connect(authorizedIssuer).revokeCertificate(certHash);
      
      await expect(
        contract.connect(authorizedIssuer).revokeCertificate(certHash)
      ).to.be.revertedWith("Sertifikat sudah dicabut sebelumnya");
    });
  });
});
