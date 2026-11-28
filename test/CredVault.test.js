const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("CredVault Smart Contract Unit Tests", function () {
  let credVault;
  let owner;
  let issuer;
  let nonIssuer;
  let recipient;
  let otherAccount;

  // Sample test document hashes and metadata
  const sampleHash1 = ethers.keccak256(ethers.toUtf8Bytes("Degree-Certificate-Sourasish-2024"));
  const sampleHash2 = ethers.keccak256(ethers.toUtf8Bytes("Employment-Verification-Contract-2025"));
  const sampleSha256Hash = ethers.sha256(ethers.toUtf8Bytes("Medical-Report-Record-001"));

  const holderName1 = "Sourasish Mitra";
  const docTitle1 = "B.Tech Computer Science & Engineering Degree";
  const category1 = "Academic";

  beforeEach(async function () {
    [owner, issuer, nonIssuer, recipient, otherAccount] = await ethers.getSigners();

    const CredVaultFactory = await ethers.getContractFactory("CredVault");
    credVault = await CredVaultFactory.deploy();
    await credVault.waitForDeployment();
  });

  // ==========================================================================
  // 1. Contract deployment and owner role assignment
  // ==========================================================================
  describe("1. Deployment & Access Control Initialization", function () {
    it("Should deploy successfully and assign deployer as contract owner", async function () {
      expect(await credVault.owner()).to.equal(owner.address);
    });

    it("Should automatically authorize deployer/owner as an issuer upon deployment", async function () {
      expect(await credVault.authorizedIssuers(owner.address)).to.equal(true);
    });

    it("Should not have random accounts authorized by default", async function () {
      expect(await credVault.authorizedIssuers(nonIssuer.address)).to.equal(false);
    });
  });

  // ==========================================================================
  // 2. Setting and removing authorized issuers
  // ==========================================================================
  describe("2. Issuer Management (Role-Based Access Control)", function () {
    it("Should allow the owner to authorize a new issuer and emit IssuerStatusUpdated event", async function () {
      await expect(credVault.connect(owner).setIssuerStatus(issuer.address, true))
        .to.emit(credVault, "IssuerStatusUpdated")
        .withArgs(issuer.address, true);

      expect(await credVault.authorizedIssuers(issuer.address)).to.equal(true);
    });

    it("Should allow the owner to revoke issuer authorization and emit event", async function () {
      // First authorize
      await credVault.connect(owner).setIssuerStatus(issuer.address, true);
      expect(await credVault.authorizedIssuers(issuer.address)).to.equal(true);

      // Then revoke
      await expect(credVault.connect(owner).setIssuerStatus(issuer.address, false))
        .to.emit(credVault, "IssuerStatusUpdated")
        .withArgs(issuer.address, false);

      expect(await credVault.authorizedIssuers(issuer.address)).to.equal(false);
    });

    it("Should revert if a non-owner attempts to update issuer status", async function () {
      await expect(
        credVault.connect(nonIssuer).setIssuerStatus(otherAccount.address, true)
      ).to.be.revertedWithCustomError(credVault, "CallerNotOwner");
    });

    it("Should revert if owner tries to set status for zero address", async function () {
      await expect(
        credVault.connect(owner).setIssuerStatus(ethers.ZeroAddress, true)
      ).to.be.revertedWithCustomError(credVault, "ZeroAddress");
    });
  });

  // ==========================================================================
  // 3. Successful document issuance and event verification
  // ==========================================================================
  describe("3. Document Issuance", function () {
    beforeEach(async function () {
      // Authorize issuer
      await credVault.connect(owner).setIssuerStatus(issuer.address, true);
    });

    it("Should allow authorized issuer to issue a document and emit DocumentIssued event", async function () {
      await expect(
        credVault
          .connect(issuer)
          .issueDocument(sampleHash1, holderName1, docTitle1, category1)
      )
        .to.emit(credVault, "DocumentIssued")
        .withArgs(sampleHash1, holderName1, issuer.address);

      expect(await credVault.documentExists(sampleHash1)).to.equal(true);
    });

    it("Should allow contract owner to issue documents directly", async function () {
      await expect(
        credVault
          .connect(owner)
          .issueDocument(sampleHash2, "Jane Doe", "Employment Agreement", "Legal")
      )
        .to.emit(credVault, "DocumentIssued")
        .withArgs(sampleHash2, "Jane Doe", owner.address);

      expect(await credVault.documentExists(sampleHash2)).to.equal(true);
    });

    it("Should support SHA-256 hashes seamlessly as bytes32", async function () {
      await expect(
        credVault
          .connect(issuer)
          .issueDocument(sampleSha256Hash, "Alice Smith", "Blood Test Report", "Medical")
      )
        .to.emit(credVault, "DocumentIssued")
        .withArgs(sampleSha256Hash, "Alice Smith", issuer.address);

      const verification = await credVault.verifyDocument(sampleSha256Hash);
      expect(verification.isValid).to.equal(true);
      expect(verification.category).to.equal("Medical");
    });

    it("Should revert if hash is empty (bytes32(0))", async function () {
      await expect(
        credVault
          .connect(issuer)
          .issueDocument(ethers.ZeroHash, holderName1, docTitle1, category1)
      ).to.be.revertedWithCustomError(credVault, "InvalidDocumentHash");
    });

    it("Should revert if any required string parameter is empty", async function () {
      // Empty holderName
      await expect(
        credVault.connect(issuer).issueDocument(sampleHash1, "", docTitle1, category1)
      ).to.be.revertedWithCustomError(credVault, "EmptyStringParameter");

      // Empty docTitle
      await expect(
        credVault.connect(issuer).issueDocument(sampleHash1, holderName1, "", category1)
      ).to.be.revertedWithCustomError(credVault, "EmptyStringParameter");

      // Empty category
      await expect(
        credVault.connect(issuer).issueDocument(sampleHash1, holderName1, docTitle1, "")
      ).to.be.revertedWithCustomError(credVault, "EmptyStringParameter");
    });
  });

  // ==========================================================================
  // 4. Reverting when attempting to issue duplicate document hashes
  // ==========================================================================
  describe("4. Duplicate Document Prevention", function () {
    it("Should revert when attempting to issue a document with an already existing hash", async function () {
      await credVault.connect(owner).issueDocument(sampleHash1, holderName1, docTitle1, category1);

      await expect(
        credVault.connect(owner).issueDocument(sampleHash1, "Duplicate Name", "Duplicate Title", "General")
      )
        .to.be.revertedWithCustomError(credVault, "DocumentAlreadyExists");
    });
  });

  // ==========================================================================
  // 5. Public verification queries returning accurate metadata
  // ==========================================================================
  describe("5. Public Verification Queries", function () {
    let txTimestamp;

    beforeEach(async function () {
      const tx = await credVault
        .connect(owner)
        .issueDocument(sampleHash1, holderName1, docTitle1, category1);
      const receipt = await tx.wait();
      const block = await ethers.provider.getBlock(receipt.blockNumber);
      txTimestamp = block.timestamp;
    });

    it("Should return accurate metadata for verified documents to any caller", async function () {
      // Query from an arbitrary unauthenticated address
      const res = await credVault.connect(nonIssuer).verifyDocument(sampleHash1);

      expect(res.isValid).to.equal(true);
      expect(res.holderName).to.equal(holderName1);
      expect(res.docTitle).to.equal(docTitle1);
      expect(res.category).to.equal(category1);
      expect(res.issueTimestamp).to.equal(txTimestamp);
      expect(res.issuer).to.equal(owner.address);
    });

    it("Should return default empty values and isValid=false for non-existent documents", async function () {
      const unissuedHash = ethers.keccak256(ethers.toUtf8Bytes("Non-existent Document"));
      const res = await credVault.connect(nonIssuer).verifyDocument(unissuedHash);

      expect(res.isValid).to.equal(false);
      expect(res.holderName).to.equal("");
      expect(res.docTitle).to.equal("");
      expect(res.category).to.equal("");
      expect(res.issueTimestamp).to.equal(0n);
      expect(res.issuer).to.equal(ethers.ZeroAddress);
    });

    it("Should correctly report documentExists true/false", async function () {
      expect(await credVault.documentExists(sampleHash1)).to.equal(true);
      const fakeHash = ethers.keccak256(ethers.toUtf8Bytes("Fake"));
      expect(await credVault.documentExists(fakeHash)).to.equal(false);
    });
  });

  // ==========================================================================
  // 6. Reverting unauthorized issuance attempts by non-issuers
  // ==========================================================================
  describe("6. Unauthorized Issuance Protection", function () {
    it("Should revert if an unauthorized address attempts to issue a document", async function () {
      await expect(
        credVault
          .connect(nonIssuer)
          .issueDocument(sampleHash1, holderName1, docTitle1, category1)
      ).to.be.revertedWithCustomError(credVault, "CallerNotAuthorizedIssuer");
    });

    it("Should revert if an issuer whose status was revoked attempts to issue", async function () {
      // Authorize first
      await credVault.connect(owner).setIssuerStatus(issuer.address, true);
      // Revoke issuer authorization
      await credVault.connect(owner).setIssuerStatus(issuer.address, false);

      await expect(
        credVault
          .connect(issuer)
          .issueDocument(sampleHash1, holderName1, docTitle1, category1)
      ).to.be.revertedWithCustomError(credVault, "CallerNotAuthorizedIssuer");
    });
  });

  // ==========================================================================
  // 7. Document revocation and subsequent invalid status
  // ==========================================================================
  describe("7. Document Revocation Lifecycle", function () {
    beforeEach(async function () {
      await credVault.connect(owner).setIssuerStatus(issuer.address, true);
      await credVault
        .connect(issuer)
        .issueDocument(sampleHash1, holderName1, docTitle1, category1);
    });

    it("Should allow authorized issuer to revoke a document and emit DocumentRevoked event", async function () {
      await expect(credVault.connect(issuer).revokeDocument(sampleHash1))
        .to.emit(credVault, "DocumentRevoked")
        .withArgs(sampleHash1, issuer.address);

      const verification = await credVault.verifyDocument(sampleHash1);
      expect(verification.isValid).to.equal(false);
      // Metadata is preserved for audit trail
      expect(verification.holderName).to.equal(holderName1);
      expect(verification.docTitle).to.equal(docTitle1);
      expect(verification.issuer).to.equal(issuer.address);
    });

    it("Should allow contract owner to revoke a document", async function () {
      await expect(credVault.connect(owner).revokeDocument(sampleHash1))
        .to.emit(credVault, "DocumentRevoked")
        .withArgs(sampleHash1, owner.address);

      const verification = await credVault.verifyDocument(sampleHash1);
      expect(verification.isValid).to.equal(false);
    });

    it("Should revert if unauthorized account attempts to revoke a document", async function () {
      await expect(
        credVault.connect(nonIssuer).revokeDocument(sampleHash1)
      ).to.be.revertedWithCustomError(credVault, "CallerNotAuthorizedIssuer");
    });

    it("Should revert when trying to revoke a non-existent document", async function () {
      const nonexistentHash = ethers.keccak256(ethers.toUtf8Bytes("Ghost-Document"));
      await expect(
        credVault.connect(issuer).revokeDocument(nonexistentHash)
      )
        .to.be.revertedWithCustomError(credVault, "DocumentDoesNotExist");
    });

    it("Should revert when trying to revoke an already revoked document", async function () {
      // Revoke once
      await credVault.connect(issuer).revokeDocument(sampleHash1);

      // Attempt second revocation
      await expect(
        credVault.connect(issuer).revokeDocument(sampleHash1)
      )
        .to.be.revertedWithCustomError(credVault, "DocumentAlreadyRevoked");
    });
  });
});
