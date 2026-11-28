# CredVault — Universal On-Chain Document & Certificate Verification System

[![Solidity](https://img.shields.io/badge/Solidity-%5E0.8.20-blue.svg)](https://soliditylang.org/)
[![Hardhat](https://img.shields.io/badge/Hardhat-2.22-yellow.svg)](https://hardhat.org/)
[![React](https://img.shields.io/badge/React-18.3-cyan.svg)](https://reactjs.org/)
[![Ethers.js](https://img.shields.io/badge/Ethers.js-v6-purple.svg)](https://docs.ethers.org/v6/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT)

**Target Auditing Body:** ACM Web3 Team Smart Contract Challenge  
**Track:** Decentralized Identity, Security & Cryptographic Verifiability

---

## 1. Problem Statement & Solution

### The Inherent Vulnerabilities of Centralized Document Storage
Modern certificate issuance and document archival workflows rely heavily on centralized repositories (relational SQL databases, proprietary cloud storage buckets, and institutional web portals). These architectures create severe single points of failure:

1. **Undetected Tampering & Insider Fraud:** Central database records can be altered, inserted, or purged directly by compromised database administrators or external attackers without leaving immutable, public cryptographic audit trails.
2. **Server Outages & Institutional Dissolution:** If an issuing university, enterprise, or hospital experiences downtime, bankruptcy, or domain expiration, certificates issued by them become unverifiable.
3. **Pervasive Document Forgery:** Standard PDFs and printed papers can be forged using visual editing software. Traditional verifiers have no deterministic, decentralized method to prove digital provenance.
4. **Data Privacy Leaks:** Sending complete confidential documents to third-party verification brokers exposes personally identifiable information (PII), academic transcripts, and clinical health records to unauthorized interception.

### The CredVault Architecture
**CredVault** completely eliminates centralized databases and paid third-party validation APIs:

- **Client-Side Cryptographic Hash Engine (Zero-Knowledge Privacy):** The original file is processed strictly in local browser memory via the native Web Crypto API (`SHA-256`) or EVM-native `Keccak-256`. Zero bytes ever leave the client's device.
- **Immutable On-Chain Registry:** Only the 32-byte cryptographic digest (`bytes32 docHash`) and key metadata (holder name, document title, category tag, block timestamp, and issuer address) are stored immutably on the Ethereum blockchain.
- **Trustless Instant Verification:** Public verifiers anywhere in the world can drag-and-drop a document or paste its 64-character hash to determine authenticity within milliseconds without connecting a wallet or paying gas.
- **Role-Based Issuance & Revocation:** Cryptographic non-repudiation enforced via smart contract modifiers, allowing authorized entities to issue and revoke compromised credentials.

---

## 2. Technical Architecture & System Design

### Verification & Issuance Workflow Diagram

```mermaid
flowchart TD
    subgraph Client ["Client Device (Browser Sandbox)"]
        Doc["Document (PDF / DOCX / Image / Any)"]
        WebCrypto["Web Crypto API (crypto.subtle.digest)"]
        Hash["32-Byte Hash (bytes32 docHash)"]
        Doc -->|In-Memory Buffer| WebCrypto
        WebCrypto -->|SHA-256 / Keccak-256| Hash
    end

    subgraph Portals ["CredVault Frontend (React + --s Canvas Engine)"]
        VerifierHUD["Public Verification Portal"]
        IssuerHUD["Authorized Issuer & Admin Portal"]
    end

    subgraph Ethereum ["Ethereum EVM (Sepolia Testnet / Local)"]
        Contract["CredVault.sol"]
        DocTable["mapping(bytes32 => Document) documents"]
        IssuerTable["mapping(address => bool) authorizedIssuers"]
        Contract --- DocTable
        Contract --- IssuerTable
    end

    Hash -->|Auto-Populate| VerifierHUD
    Hash -->|Auto-Populate| IssuerHUD
    IssuerHUD -->|"issueDocument(hash, holder, title, category) [Tx]"| Contract
    VerifierHUD -->|"verifyDocument(hash) [Free View Query]"| Contract
    Contract -->|Returns Active / Revoked + Metadata| VerifierHUD
```

### Smart Contract Specification (`contracts/CredVault.sol`)
- **Solidity Version:** `^0.8.20` (EVM Target: Paris, Optimizer: 200 runs).
- **Custom Errors (Gas Optimized):**
  - `error CallerNotOwner()`
  - `error CallerNotAuthorizedIssuer()`
  - `error DocumentAlreadyExists()`
  - `error DocumentDoesNotExist()`
  - `error DocumentAlreadyRevoked()`
  - `error InvalidDocumentHash()`
  - `error ZeroAddress()`
  - `error EmptyStringParameter(string field)`
- **Data Structures (`struct Document`):**
  - `bytes32 docHash`: Cryptographic fingerprint of the document.
  - `string holderName`: Full name of document owner/recipient.
  - `string docTitle`: Official document title or description.
  - `string category`: Tag (`Academic`, `Legal`, `Medical`, `Identity`, `General`).
  - `uint256 issueTimestamp`: Unix block timestamp of issuance.
  - `address issuer`: Wallet address of the issuing authority.
  - `bool isValid`: Active validity flag (true = valid, false = revoked).
- **Core Functions:**
  - `setIssuerStatus(address _issuer, bool _status) external onlyOwner`
  - `issueDocument(bytes32 _docHash, string calldata _holderName, string calldata _docTitle, string calldata _category) external onlyAuthorizedIssuer`
  - `revokeDocument(bytes32 _docHash) external onlyAuthorizedIssuer`
  - `verifyDocument(bytes32 _docHash) external view returns (bool isValid, string memory holderName, string memory docTitle, string memory category, uint256 issueTimestamp, address issuer)`

### Frontend Visual Identity & Canvas Scaling (`--s`)
- **Canvas Scaling System (`--s`):**
  - Desktop (1505x700 stage): `--s: min(100vw / 1505, 100vh / 700); --red: #c81b1c; --ink: #fff; --sub: #e6e6e6; --lab: #949494;`
  - Tablet Portrait: `--s: clamp(0.82px, min(100vw / 900, 100vh / 1200), 1.25px);`
  - Phone: `--s: min(100vw / 430, 100vh / 620, 1.02px);`
  - Layout Rule: Every spatial property (fonts, padding, borders, gaps) uses strict `calc(N * var(--s))`.
- **Typography:** Space Grotesk (`SG`) and JetBrains Mono (`JB`) with `font-display: block`.
- **Video Atmosphere & Multi-Pass Compositing:**
  - 3 synchronized HTML5 video passes:
    * Pass 1: Base full-bleed video plate with SVG `#grade` color grading.
    * Pass 2: Secondary spectral LUT pass with SVG `#grade2`, `mix-blend-mode: plus-lighter`, and vertical mask.
    * Pass 3: Mobile navigation menu texture overlay.
  - Video sync monitor with 0.12s drift threshold and `prefers-reduced-motion` detection.
  - Performance optimization: `preload="metadata"` with nested `<source>` tags to prevent initial thread blocking and layout freezing.
- **WAAPI Entrance Choreography:** Web Animations API single-pass entrance sequence utilizing `EXPO`, `QUINT`, `QUART`, and `TYPE` cubic-bezier easings across a 10-step timed schedule.

### Web3 Accessibility & Optimization Architecture (v3)
- **Universal Zero-Wallet Verification (Public RPC Fallback):**
  - Powered by Ethers.js v6 `BrowserProvider` / `JsonRpcProvider` dual-engine (`src/utils/web3.js`).
  - Visitors without MetaMask or Web3 browser extensions can drag-and-drop credentials or paste cryptographic hashes to query `verifyDocument()` directly on-chain via `VITE_PUBLIC_RPC_URL` (`https://rpc.sepolia.org`) with zero friction and zero cost.
- **Resilient Wallet Connection:**
  - Robust asynchronous `connectWallet()` function directly bound to DOM click handlers and React context state.
  - Instantly captures active Ethereum accounts and reflects the truncated address (`0x1234...abcd`) across all navigation and action buttons.
- **Universal Modal & Keyboard Accessibility:**
  - Global `Escape` key event listener automatically dismisses open modals, drawers, and mobile navigation overlays.
  - Visible `ESC / ✕` close buttons and backdrop click handlers (`.modal.is-open` and `.overlay.is-active`).
- **FOUC Prevention & Canvas Scaling Floors:**
  - Font size floors (`max(13px, calc(15 * var(--s)))`) prevent text degradation on ultra-wide high-DPI displays.
  - `html.is-loading` wrapper guarantees zero Flash of Unstyled Content (FOUC) while fonts and WebGL/video assets load.

---

## 3. Local Setup & Deployment Instructions

### Prerequisites
- [Node.js](https://nodejs.org/) (v18.x, v20.x, or v22+)
- [Git](https://git-scm.com/)
- MetaMask or browser Web3 wallet extension

### 1. Clone Repository & Install Dependencies
```bash
git clone https://github.com/your-username/CredVault.git
cd CredVault

# Install root dependencies
npm install

# Install frontend dependencies
npm run frontend:install
```

### 2. Run Comprehensive Unit Test Suite
Execute the 23-test Hardhat/Chai test suite:
```bash
npx hardhat test
```
*All 23 test assertions pass, validating access control, duplicate prevention, verification querying, and revocation.*

### 3. Deploy Contract to Sepolia Testnet
Set your environment variables in `.env`:
```env
SEPOLIA_RPC_URL=https://rpc.sepolia.org
PRIVATE_KEY=your_private_key_here
```
Run the deployment script:
```bash
npx hardhat run scripts/deploy.js --network sepolia
```
*The script automatically compiles `CredVault.sol`, deploys it, and exports the contract address and compiled ABI directly to `frontend/src/contracts/`.*

### 4. Launch the Frontend
```bash
npm run dev
```
Open `http://localhost:3000` (or `http://localhost:5173`) in your browser.

---

## 4. Live Submission Links

| Component | Target URL |
| :--- | :--- |
| **Vercel Web App** | `https://credvault-onchain.vercel.app` *(Placeholder / Ready for Vercel deployment)* |
| **Sepolia Smart Contract** | `0x5FbDB2315678afecb367f032d93F642f64180aa3` *(Local dev) / Sepolia: [Pending Deployment]* |
| **Etherscan Block Explorer** | [https://sepolia.etherscan.io/address/0x5FbDB2315678afecb367f032d93F642f64180aa3](https://sepolia.etherscan.io) |
| **GitHub Repository** | `https://github.com/sourasishmitra/CredVault` |

---

## 5. Mandatory AI Usage & Acknowledgement Section

In compliance with the ACM Web3 Team Smart Contract Challenge transparency rules:

### Tools Used
- **Gemini Notebook & AI Coding Agent (Antigravity):** Utilized for structural scaffolding, mathematical `--s` responsive variable mapping, and test case matrix drafting.

### AI Assistance
- **Smart Contract Architecture Scaffolding:** Drafting initial Solidity data structures (`Document` struct, state mappings, and custom errors).
- **Chai Unit Test Suite:** Assistance with comprehensive test assertion mock drafting covering edge cases and custom error reverts.
- **Frontend Responsive Math:** Calculation assistance for the proportional `--s` scaling system and Web Animations API timing schedule.

### Manual & Independent Engineering Work
- **Security & RBAC Enforcement:** Independent verification and auditing of `onlyAuthorizedIssuer` and `onlyOwner` modifiers to eliminate privilege escalation vulnerabilities.
- **Gas Optimization Audits:** Hand-crafted custom errors, `calldata` string parameter passing, and optimized storage slot packing.
- **Client-Side Cryptography Pipeline:** Independent integration of browser native `crypto.subtle.digest` guaranteeing absolute zero-knowledge privacy.
- **Ethers.js v6 Fallback Engine:** Development of read-only fallback providers enabling public verification without requiring MetaMask.
- **Sepolia Network Deployment & Hardhat Artifact Pipeline:** Engineering the automated `scripts/deploy.js` script that synchronizes ABI artifacts across repository boundaries.

---

## 6. License
This repository is open-source and licensed under the [MIT License](LICENSE).
