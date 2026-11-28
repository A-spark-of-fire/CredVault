import React, { useState, useEffect, useRef } from 'react';
import { useWeb3 } from './context/Web3Context';
import { computeSHA256, computeKeccak256, isValidBytes32, normalizeBytes32, formatBytes } from './utils/crypto';
import { verifyDocumentOnChain } from './utils/web3';
import { CATEGORIES, SUPPORTED_NETWORKS } from './utils/constants';

const VIDEO_URL = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260809_132544_b6ef0174-ed95-45ad-9a2f-ccb8acfbdce8.mp4';

// Sample demo hashes for testing by evaluators/judges
const SAMPLE_HASH_ACADEMIC = '0x9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08';
const SAMPLE_HASH_LEGAL = '0x5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8';

export default function App() {
  const {
    account,
    chainId,
    networkName,
    isAuthorizedIssuer,
    isContractOwner,
    contractOwnerAddress,
    contractAddress,
    readOnlyContract,
    writeContract,
    connectWallet,
    disconnectWallet,
    refreshRoles,
  } = useWeb3();

  // Modal & Drawer State
  const [activeModal, setActiveModal] = useState(null); // 'verify' | 'hash' | 'issuer' | 'admin' | 'docs' | null
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Client-Side Hashing State
  const [hashFile, setHashFile] = useState(null);
  const [computedHash, setComputedHash] = useState('');
  const [hashAlgo, setHashAlgo] = useState('SHA-256');
  const [hashTimeMs, setHashTimeMs] = useState(null);
  const [isHashing, setIsHashing] = useState(false);
  const [hashCopied, setHashCopied] = useState(false);

  // Verification State
  const [verifyHash, setVerifyHash] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState(null);
  const [verifyError, setVerifyError] = useState('');

  // Issuance State
  const [issueHolder, setIssueHolder] = useState('');
  const [issueTitle, setIssueTitle] = useState('');
  const [issueCategory, setIssueCategory] = useState('Academic');
  const [issueHash, setIssueHash] = useState('');
  const [isIssuing, setIsIssuing] = useState(false);
  const [issueTxReceipt, setIssueTxReceipt] = useState(null);
  const [issueError, setIssueError] = useState('');

  // Revocation State
  const [revokeHash, setRevokeHash] = useState('');
  const [isRevoking, setIsRevoking] = useState(false);
  const [revokeReceipt, setRevokeReceipt] = useState(null);
  const [revokeError, setRevokeError] = useState('');

  // Admin Role State
  const [adminTargetAddress, setAdminTargetAddress] = useState('');
  const [isAdminSubmitting, setIsAdminSubmitting] = useState(false);
  const [adminReceipt, setAdminReceipt] = useState(null);
  const [adminError, setAdminError] = useState('');

  // Refs for 3-pass video synchronization
  const masterVideoRef = useRef(null);
  const slaveVideo2Ref = useRef(null);
  const slaveMenuVideoRef = useRef(null);

  // Refs for WAAPI entrance choreography
  const logoRef = useRef(null);
  const navContainerRef = useRef(null);
  const burgerRef = useRef(null);
  const topCtaRef = useRef(null);
  const headlineLine1Ref = useRef(null);
  const headlineLine2Ref = useRef(null);
  const headlineLine3Ref = useRef(null);
  const subcopyRef = useRef(null);
  const heroCta1Ref = useRef(null);
  const heroCta2Ref = useRef(null);
  const statDivider1Ref = useRef(null);
  const statDivider2Ref = useRef(null);
  const statDivider3Ref = useRef(null);
  const statNum1Ref = useRef(null);
  const statNum2Ref = useRef(null);
  const statNum3Ref = useRef(null);
  const statNum4Ref = useRef(null);
  const statLab1Ref = useRef(null);
  const statLab2Ref = useRef(null);
  const statLab3Ref = useRef(null);
  const statLab4Ref = useRef(null);

  // --------------------------------------------------------------------------
  // SECTION 5: VIDEO ATMOSPHERE & SYNCHRONIZATION SCRIPT
  // --------------------------------------------------------------------------
  useEffect(() => {
    const master = masterVideoRef.current;
    const slave2 = slaveVideo2Ref.current;
    const slaveMenu = slaveMenuVideoRef.current;
    const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (isReduced) {
      if (master) master.pause();
      if (slave2) slave2.pause();
      if (slaveMenu) slaveMenu.pause();
      return;
    }

    if (!master) return;

    const handleTimeUpdate = () => {
      const masterTime = master.currentTime;
      [slave2, slaveMenu].forEach((slave) => {
        if (slave && Math.abs(slave.currentTime - masterTime) > 0.12) {
          slave.currentTime = masterTime;
        }
      });
    };

    master.addEventListener('timeupdate', handleTimeUpdate);
    return () => {
      master.removeEventListener('timeupdate', handleTimeUpdate);
    };
  }, []);

  // --------------------------------------------------------------------------
  // SECTION 6: ENTRANCE CHOREOGRAPHY (WAAPI TIMELINE SCRIPT) & FOUC REMOVAL
  // --------------------------------------------------------------------------
  useEffect(() => {
    const EXPO = 'cubic-bezier(.16,1,.3,1)';
    const QUINT = 'cubic-bezier(.22,1,.36,1)';
    const QUART = 'cubic-bezier(.25,1,.5,1)';
    const TYPE = 'cubic-bezier(.22,.85,.24,1)';

    const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const runEntranceAnimation = () => {
      if (isReduced) return;

      // 0.00s: Logo opacity (0 -> 1), scale (.9 -> 1) over 0.70s [EXPO]
      if (logoRef.current) {
        logoRef.current.animate(
          [
            { opacity: 0, transform: 'scale(0.9)' },
            { opacity: 1, transform: 'scale(1)' },
          ],
          { duration: 700, delay: 0, easing: EXPO, fill: 'forwards' }
        );
      }

      // 0.12s: Nav links rise 7px over 0.62s (stagger 0.055s) [QUINT]
      if (navContainerRef.current) {
        const links = navContainerRef.current.querySelectorAll('.nav-link-anim');
        links.forEach((link, i) => {
          link.animate(
            [
              { opacity: 0, transform: 'translateY(7px)' },
              { opacity: 1, transform: 'translateY(0)' },
            ],
            { duration: 620, delay: 120 + i * 55, easing: QUINT, fill: 'forwards' }
          );
        });
      }

      // 0.18s: Mobile burger icon fade over 0.55s [QUART]
      if (burgerRef.current) {
        burgerRef.current.animate(
          [{ opacity: 0 }, { opacity: 1 }],
          { duration: 550, delay: 180, easing: QUART, fill: 'forwards' }
        );
      }

      // 0.28s: Top CTA wipe draw inset(0 100% 0 0) -> inset(0 0 0 0) over 0.66s [EXPO]
      if (topCtaRef.current) {
        topCtaRef.current.animate(
          [
            { clipPath: 'inset(0 100% 0 0)', opacity: 0 },
            { clipPath: 'inset(0 0 0 0)', opacity: 1 },
          ],
          { duration: 660, delay: 280, easing: EXPO, fill: 'forwards' }
        );
      }

      // 0.34s: Headline lines rise from 120% overflow mask over 0.98s (stagger 0.09s) [TYPE]
      [headlineLine1Ref.current, headlineLine2Ref.current, headlineLine3Ref.current].forEach((line, i) => {
        if (line) {
          line.animate(
            [
              { transform: 'translateY(120%)' },
              { transform: 'translateY(0%)' },
            ],
            { duration: 980, delay: 340 + i * 90, easing: TYPE, fill: 'forwards' }
          );
        }
      });

      // 0.74s: Subcopy rise 14px over 0.72s [QUINT]
      if (subcopyRef.current) {
        subcopyRef.current.animate(
          [
            { opacity: 0, transform: 'translateY(14px)' },
            { opacity: 1, transform: 'translateY(0)' },
          ],
          { duration: 720, delay: 740, easing: QUINT, fill: 'forwards' }
        );
      }

      // 0.90s: Hero CTA wipe draw over 0.70s [EXPO]
      [heroCta1Ref.current, heroCta2Ref.current].forEach((cta, i) => {
        if (cta) {
          cta.animate(
            [
              { clipPath: 'inset(0 100% 0 0)', opacity: 0 },
              { clipPath: 'inset(0 0 0 0)', opacity: 1 },
            ],
            { duration: 700, delay: 900 + i * 80, easing: EXPO, fill: 'forwards' }
          );
        }
      });

      // 0.98s: Stat vertical rules scaleY 0 -> 1 over 0.60s (stagger 0.07s) [QUART]
      [statDivider1Ref.current, statDivider2Ref.current, statDivider3Ref.current].forEach((div, i) => {
        if (div) {
          div.animate(
            [
              { transform: 'scaleY(0)', opacity: 0 },
              { transform: 'scaleY(1)', opacity: 1 },
            ],
            { duration: 600, delay: 980 + i * 70, easing: QUART, fill: 'forwards' }
          );
        }
      });

      // 1.04s: Stat numbers rise 12px over 0.66s (stagger 0.085s) [QUINT]
      [statNum1Ref.current, statNum2Ref.current, statNum3Ref.current, statNum4Ref.current].forEach((num, i) => {
        if (num) {
          num.animate(
            [
              { opacity: 0, transform: 'translateY(12px)' },
              { opacity: 1, transform: 'translateY(0)' },
            ],
            { duration: 660, delay: 1040 + i * 85, easing: QUINT, fill: 'forwards' }
          );
        }
      });

      // 1.10s: Stat labels rise 10px over 0.62s (stagger 0.085s) [QUINT]
      [statLab1Ref.current, statLab2Ref.current, statLab3Ref.current, statLab4Ref.current].forEach((lab, i) => {
        if (lab) {
          lab.animate(
            [
              { opacity: 0, transform: 'translateY(10px)' },
              { opacity: 1, transform: 'translateY(0)' },
            ],
            { duration: 620, delay: 1100 + i * 85, easing: QUINT, fill: 'forwards' }
          );
        }
      });
    };

    const handleLoaded = () => {
      document.documentElement.classList.remove('is-loading');
      runEntranceAnimation();
    };

    if (document.readyState === 'complete') {
      handleLoaded();
    } else {
      window.addEventListener('load', handleLoaded);
      return () => window.removeEventListener('load', handleLoaded);
    }
  }, []);

  // Universal Modal / Popup Accessibility & ESC Key Dismissal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === 'Esc') {
        const activeModals = document.querySelectorAll('.modal.is-open, .overlay.is-active, #menu.is-open');
        activeModals.forEach((modal) => modal.classList.remove('is-open', 'is-active'));
        setActiveModal(null);
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Ensure clean DOM event binding for Connect Wallet buttons
  useEffect(() => {
    const bindButtons = () => {
      const walletBtns = document.querySelectorAll('.btn-top, #connectWalletBtn');
      walletBtns.forEach((btn) => {
        btn.addEventListener('click', connectWallet);
      });
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bindButtons);
    } else {
      bindButtons();
    }

    return () => {
      const walletBtns = document.querySelectorAll('.btn-top, #connectWalletBtn');
      walletBtns.forEach((btn) => {
        btn.removeEventListener('click', connectWallet);
      });
    };
  }, [connectWallet]);

  // --------------------------------------------------------------------------
  // CLIENT-SIDE HASH GENERATOR LOGIC (Web Crypto API)
  // --------------------------------------------------------------------------
  const handleFileHash = async (file, algo = hashAlgo) => {
    if (!file) return;
    setIsHashing(true);
    setHashFile(file);

    try {
      const t0 = performance.now();
      let res;
      if (algo === 'SHA-256') {
        res = await computeSHA256(file);
      } else {
        res = await computeKeccak256(file);
      }
      const t1 = performance.now();

      setComputedHash(res.bytes32Hash);
      setHashTimeMs((t1 - t0).toFixed(2));
    } catch (err) {
      console.error('Hashing error:', err);
    } finally {
      setIsHashing(false);
    }
  };

  const copyHash = (hashVal) => {
    navigator.clipboard.writeText(hashVal);
    setHashCopied(true);
    setTimeout(() => setHashCopied(false), 2000);
  };

  // --------------------------------------------------------------------------
  // ON-CHAIN VERIFICATION LOGIC (Ethers v6)
  // --------------------------------------------------------------------------
  const executeVerify = async (hashToVerify) => {
    const target = (hashToVerify || verifyHash).trim();
    if (!target) {
      setVerifyError('Please enter a 64-character hash or drop a document.');
      return;
    }
    if (!isValidBytes32(target)) {
      setVerifyError('Invalid hash format. Must be a 32-byte (64 hex characters) string.');
      return;
    }

    const normalized = normalizeBytes32(target);
    setVerifyHash(normalized);
    setVerifyError('');
    setIsVerifying(true);
    setVerifyResult(null);

    try {
      // Calls on-chain verifyDocument with fallback to public Sepolia RPC if MetaMask is not installed
      const res = await verifyDocumentOnChain(normalized);
      setVerifyResult({
        hash: normalized,
        exists: res.exists,
        isValid: res.isValid,
        holderName: res.holderName,
        docTitle: res.docTitle,
        category: res.category,
        issueTimestamp: res.issueTimestamp,
        issuer: res.issuer,
      });
    } catch (err) {
      console.error('Verification query failed:', err);
      setVerifyError(err.reason || err.message || 'On-chain verification query failed.');
    } finally {
      setIsVerifying(false);
    }
  };

  // --------------------------------------------------------------------------
  // ON-CHAIN ISSUANCE LOGIC
  // --------------------------------------------------------------------------
  const executeIssue = async (e) => {
    e.preventDefault();
    setIssueError('');
    setIssueTxReceipt(null);

    if (!account) {
      setIssueError('Please connect your authorized Web3 wallet first.');
      return;
    }
    if (!isAuthorizedIssuer) {
      setIssueError('Unauthorized: Connected wallet does not possess the authorized issuer role.');
      return;
    }
    if (!issueHolder.trim() || !issueTitle.trim() || !issueHash.trim()) {
      setIssueError('All fields (Holder, Title, Hash) are mandatory.');
      return;
    }
    if (!isValidBytes32(issueHash)) {
      setIssueError('Document hash must be a valid 32-byte hexadecimal string.');
      return;
    }

    const normHash = normalizeBytes32(issueHash);
    setIsIssuing(true);

    try {
      const tx = await writeContract.issueDocument(
        normHash,
        issueHolder.trim(),
        issueTitle.trim(),
        issueCategory
      );
      const receipt = await tx.wait();
      setIssueTxReceipt({
        txHash: tx.hash,
        blockNumber: receipt.blockNumber,
        docHash: normHash,
      });
      setIssueHolder('');
      setIssueTitle('');
      setIssueHash('');
    } catch (err) {
      console.error('Issuance error:', err);
      let msg = err.reason || err.message;
      if (msg.includes('DocumentAlreadyExists')) {
        msg = 'Revert: This document hash has already been registered on-chain.';
      } else if (msg.includes('CallerNotAuthorizedIssuer')) {
        msg = 'Revert: Caller is not an authorized issuer.';
      }
      setIssueError(msg);
    } finally {
      setIsIssuing(false);
    }
  };

  // --------------------------------------------------------------------------
  // ON-CHAIN REVOCATION LOGIC
  // --------------------------------------------------------------------------
  const executeRevoke = async (e) => {
    e.preventDefault();
    setRevokeError('');
    setRevokeReceipt(null);

    if (!account || !isAuthorizedIssuer) {
      setRevokeError('Unauthorized: Only authorized issuers or the contract owner can revoke documents.');
      return;
    }
    if (!isValidBytes32(revokeHash)) {
      setRevokeError('Enter a valid 32-byte hexadecimal document hash.');
      return;
    }

    const normHash = normalizeBytes32(revokeHash);
    setIsRevoking(true);

    try {
      const tx = await writeContract.revokeDocument(normHash);
      const receipt = await tx.wait();
      setRevokeReceipt({
        txHash: tx.hash,
        blockNumber: receipt.blockNumber,
        docHash: normHash,
      });
      setRevokeHash('');
    } catch (err) {
      let msg = err.reason || err.message;
      if (msg.includes('DocumentDoesNotExist')) {
        msg = 'Revert: No document registered with this hash.';
      } else if (msg.includes('DocumentAlreadyRevoked')) {
        msg = 'Revert: Document has already been revoked.';
      }
      setRevokeError(msg);
    } finally {
      setIsRevoking(false);
    }
  };

  // --------------------------------------------------------------------------
  // CONTRACT OWNER ADMIN ROLE LOGIC
  // --------------------------------------------------------------------------
  const executeSetIssuerStatus = async (status) => {
    setAdminError('');
    setAdminReceipt(null);

    if (!adminTargetAddress.trim() || !adminTargetAddress.startsWith('0x')) {
      setAdminError('Enter a valid Ethereum address.');
      return;
    }
    if (!isContractOwner) {
      setAdminError('Restricted: Only the contract owner may invoke setIssuerStatus.');
      return;
    }

    setIsAdminSubmitting(true);
    try {
      const tx = await writeContract.setIssuerStatus(adminTargetAddress.trim(), status);
      const receipt = await tx.wait();
      setAdminReceipt({
        txHash: tx.hash,
        status: status ? 'AUTHORIZED' : 'DEAUTHORIZED',
        address: adminTargetAddress.trim(),
      });
      setAdminTargetAddress('');
      await refreshRoles();
    } catch (err) {
      setAdminError(err.reason || err.message || 'Transaction failed');
    } finally {
      setIsAdminSubmitting(false);
    }
  };

  const currentNetwork = chainId ? SUPPORTED_NETWORKS[chainId] : null;
  const explorerUrl = currentNetwork?.explorer || 'https://sepolia.etherscan.io';

  const truncateAddress = (addr) => {
    if (!addr) return '';
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        position: 'relative',
        overflow: 'hidden',
        background: '#000',
        color: 'var(--ink)',
      }}
    >
      {/* ==================================================================== */}
      {/* SECTION 5: VIDEO ATMOSPHERE STACK (3 SYNCED PASSES)                  */}
      {/* ==================================================================== */}

      {/* Pass 1: Base full-bleed video plate with SVG #grade */}
      <div className="bg">
        <video
          ref={masterVideoRef}
          className="bg-video"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
        >
          <source src={VIDEO_URL} type="video/mp4" />
        </video>
      </div>

      {/* Pass 2: Secondary spectral LUT pass with #grade2 & plus-lighter blend */}
      <div className="bg2">
        <video
          ref={slaveVideo2Ref}
          className="bg-video"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
        >
          <source src={VIDEO_URL} type="video/mp4" />
        </video>
      </div>

      {/* ==================================================================== */}
      {/* SECTION 4 & 6: MAIN FULLSCREEN STAGE LAYOUT                          */}
      {/* ==================================================================== */}

      {/* Top Header Bar */}
      <header
        style={{
          position: 'absolute',
          top: 'calc(var(--by) * var(--s))',
          left: 'calc(var(--bx) * var(--s))',
          right: 'calc(var(--bx) * var(--s))',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          zIndex: 30,
        }}
      >
        {/* Logo Block */}
        <div
          ref={logoRef}
          onClick={() => setActiveModal(null)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'calc(12 * var(--s))',
            cursor: 'pointer',
          }}
        >
          <div
            style={{
              width: 'calc(14 * var(--s))',
              height: 'calc(14 * var(--s))',
              background: 'var(--red)',
              transform: 'rotate(45deg)',
            }}
          />
          <div>
            <div
              className="font-sg"
              style={{
                fontSize: 'calc(18 * var(--s))',
                fontWeight: 700,
                letterSpacing: 'calc(2 * var(--s))',
                textTransform: 'uppercase',
                color: 'var(--ink)',
                lineHeight: 'calc(18 * var(--s))',
              }}
            >
              CREDVAULT
            </div>
            <div
              className="font-jb"
              style={{
                fontSize: 'calc(9 * var(--s))',
                fontWeight: 400,
                letterSpacing: 'calc(1.5 * var(--s))',
                color: 'var(--lab)',
                marginTop: 'calc(3 * var(--s))',
              }}
            >
              // ON-CHAIN VERIFICATION PROTOCOL
            </div>
          </div>
        </div>

        {/* Center Desktop Navigation Links */}
        <nav
          ref={navContainerRef}
          className="hidden md:flex"
          style={{
            alignItems: 'center',
            gap: 'calc(28 * var(--s))',
          }}
        >
          <button
            onClick={() => setActiveModal('verify')}
            className="nav-link nav-link-anim font-jb"
            style={{
              background: 'none',
              border: 'none',
              color: activeModal === 'verify' ? 'var(--red)' : 'var(--sub)',
              letterSpacing: 'calc(1.5 * var(--s))',
              textTransform: 'uppercase',
              cursor: 'pointer',
              borderBottom: activeModal === 'verify' ? 'calc(1.5 * var(--s)) solid var(--red)' : 'calc(1.5 * var(--s)) solid transparent',
              transition: 'color 0.2s, border-color 0.2s',
            }}
          >
            01 // VERIFY
          </button>

          <button
            onClick={() => setActiveModal('hash')}
            className="nav-link nav-link-anim font-jb"
            style={{
              background: 'none',
              border: 'none',
              color: activeModal === 'hash' ? 'var(--red)' : 'var(--sub)',
              letterSpacing: 'calc(1.5 * var(--s))',
              textTransform: 'uppercase',
              cursor: 'pointer',
              borderBottom: activeModal === 'hash' ? 'calc(1.5 * var(--s)) solid var(--red)' : 'calc(1.5 * var(--s)) solid transparent',
              transition: 'color 0.2s, border-color 0.2s',
            }}
          >
            02 // HASH ENGINE
          </button>

          <button
            onClick={() => setActiveModal('issuer')}
            className="nav-link nav-link-anim font-jb"
            style={{
              background: 'none',
              border: 'none',
              color: activeModal === 'issuer' ? 'var(--red)' : 'var(--sub)',
              letterSpacing: 'calc(1.5 * var(--s))',
              textTransform: 'uppercase',
              cursor: 'pointer',
              borderBottom: activeModal === 'issuer' ? 'calc(1.5 * var(--s)) solid var(--red)' : 'calc(1.5 * var(--s)) solid transparent',
              transition: 'color 0.2s, border-color 0.2s',
            }}
          >
            03 // ISSUER PORTAL
          </button>

          <button
            onClick={() => setActiveModal('admin')}
            className="nav-link nav-link-anim font-jb"
            style={{
              background: 'none',
              border: 'none',
              color: activeModal === 'admin' ? 'var(--red)' : 'var(--sub)',
              letterSpacing: 'calc(1.5 * var(--s))',
              textTransform: 'uppercase',
              cursor: 'pointer',
              borderBottom: activeModal === 'admin' ? 'calc(1.5 * var(--s)) solid var(--red)' : 'calc(1.5 * var(--s)) solid transparent',
              transition: 'color 0.2s, border-color 0.2s',
            }}
          >
            04 // ADMIN ROLES
          </button>

          <button
            onClick={() => setActiveModal('docs')}
            className="nav-link nav-link-anim font-jb"
            style={{
              background: 'none',
              border: 'none',
              color: activeModal === 'docs' ? 'var(--red)' : 'var(--sub)',
              letterSpacing: 'calc(1.5 * var(--s))',
              textTransform: 'uppercase',
              cursor: 'pointer',
              borderBottom: activeModal === 'docs' ? 'calc(1.5 * var(--s)) solid var(--red)' : 'calc(1.5 * var(--s)) solid transparent',
              transition: 'color 0.2s, border-color 0.2s',
            }}
          >
            05 // ARCHITECTURE
          </button>
        </nav>

        {/* Right Top CTA & Mobile Burger */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 'calc(12 * var(--s))' }}>
          {account ? (
            <div
              id="connectWalletBtn"
              ref={topCtaRef}
              onClick={disconnectWallet}
              className="btn-top font-jb connected"
              title="Click to disconnect"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 'calc(8 * var(--s))',
                padding: 'calc(8 * var(--s)) calc(16 * var(--s))',
                background: 'rgba(0,0,0,0.85)',
                border: 'calc(1 * var(--s)) solid var(--red)',
                color: 'var(--ink)',
                cursor: 'pointer',
              }}
            >
              <span style={{ width: 'calc(6 * var(--s))', height: 'calc(6 * var(--s))', background: '#10b981', display: 'inline-block' }} />
              <span>{truncateAddress(account)}</span>
              {isContractOwner && <span style={{ color: 'var(--red)', fontSize: 'calc(9 * var(--s))' }}>[OWNER]</span>}
              {isAuthorizedIssuer && !isContractOwner && <span style={{ color: '#10b981', fontSize: 'calc(9 * var(--s))' }}>[ISSUER]</span>}
            </div>
          ) : (
            <button
              id="connectWalletBtn"
              ref={topCtaRef}
              onClick={connectWallet}
              className="btn-top font-sg"
              style={{
                padding: 'calc(9 * var(--s)) calc(18 * var(--s))',
                background: 'var(--red)',
                border: 'none',
                color: '#fff',
                fontWeight: 600,
                letterSpacing: 'calc(1.2 * var(--s))',
                textTransform: 'uppercase',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 'calc(8 * var(--s))',
              }}
            >
              CONNECT WALLET
            </button>
          )}

          {/* Mobile Burger Button */}
          <button
            ref={burgerRef}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden"
            style={{
              width: 'calc(var(--bs) * var(--s))',
              height: 'calc(var(--bs) * var(--s))',
              background: 'rgba(0,0,0,0.85)',
              border: 'calc(1 * var(--s)) solid rgba(255,255,255,0.2)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 'calc(4 * var(--s))',
              cursor: 'pointer',
            }}
          >
            <div style={{ width: 'calc(16 * var(--s))', height: 'calc(1.5 * var(--s))', background: '#fff' }} />
            <div style={{ width: 'calc(16 * var(--s))', height: 'calc(1.5 * var(--s))', background: 'var(--red)' }} />
            <div style={{ width: 'calc(16 * var(--s))', height: 'calc(1.5 * var(--s))', background: '#fff' }} />
          </button>
        </div>
      </header>

      {/* Main Hero & Content Area */}
      <main
        style={{
          position: 'absolute',
          top: 'calc(140 * var(--s))',
          left: 'calc(var(--bx) * var(--s))',
          right: 'calc(var(--bx) * var(--s))',
          zIndex: 20,
        }}
      >
        {/* System Status Tracker Line */}
        <div
          className="font-jb"
          style={{
            fontSize: 'calc(11 * var(--s))',
            letterSpacing: 'calc(2 * var(--s))',
            textTransform: 'uppercase',
            color: 'var(--red)',
            marginBottom: 'calc(16 * var(--s))',
            display: 'flex',
            alignItems: 'center',
            gap: 'calc(10 * var(--s))',
          }}
        >
          <span style={{ width: 'calc(8 * var(--s))', height: 'calc(8 * var(--s))', background: 'var(--red)', display: 'inline-block' }} />
          <span>ACM WEB3 SMART CONTRACT CHALLENGE // VERIFIABLE PROTOCOL v1.0</span>
        </div>

        {/* Giant Headline with Overflow Masks */}
        <div style={{ transform: 'translateY(calc(var(--h1y) * var(--s)))' }}>
          <div style={{ overflow: 'hidden', height: 'calc(74 * var(--s))' }}>
            <h1
              ref={headlineLine1Ref}
              className="ln headline-line font-sg"
              style={{
                fontSize: 'calc(72 * var(--s))',
                fontWeight: 700,
                lineHeight: 'calc(70 * var(--s))',
                letterSpacing: 'calc(-1.5 * var(--s))',
                textTransform: 'uppercase',
                margin: 0,
                color: 'var(--ink)',
              }}
            >
              <span>TAMPER-PROOF</span>
            </h1>
          </div>
          <div style={{ overflow: 'hidden', height: 'calc(74 * var(--s))' }}>
            <h1
              ref={headlineLine2Ref}
              className="ln headline-line font-sg"
              style={{
                fontSize: 'calc(72 * var(--s))',
                fontWeight: 700,
                lineHeight: 'calc(70 * var(--s))',
                letterSpacing: 'calc(-1.5 * var(--s))',
                textTransform: 'uppercase',
                margin: 0,
                color: 'var(--red)',
              }}
            >
              <span>CRYPTOGRAPHIC</span>
            </h1>
          </div>
          <div style={{ overflow: 'hidden', height: 'calc(74 * var(--s))' }}>
            <h1
              ref={headlineLine3Ref}
              className="ln headline-line font-sg"
              style={{
                fontSize: 'calc(72 * var(--s))',
                fontWeight: 700,
                lineHeight: 'calc(70 * var(--s))',
                letterSpacing: 'calc(-1.5 * var(--s))',
                textTransform: 'uppercase',
                margin: 0,
                color: 'var(--ink)',
              }}
            >
              <span>DOCUMENT VAULT</span>
            </h1>
          </div>
        </div>

        {/* Subcopy */}
        <div
          ref={subcopyRef}
          className="subcopy-text font-jb"
          style={{
            maxWidth: 'calc(580 * var(--s))',
            marginTop: 'calc(24 * var(--s))',
            fontSize: 'calc(13 * var(--s))',
            lineHeight: 'calc(22 * var(--s))',
            color: 'var(--sub)',
            letterSpacing: 'calc(0.3 * var(--s))',
          }}
        >
          Universal decentralized verification system for academic degrees, contracts, and medical credentials.
          Zero database required. Client-side SHA-256 and Keccak-256 in-memory proofs anchored immutably to Ethereum.
        </div>

        {/* Hero CTAs */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 'calc(16 * var(--s))',
            marginTop: 'calc(32 * var(--s))',
          }}
        >
          <button
            ref={heroCta1Ref}
            onClick={() => setActiveModal('verify')}
            className="btn-cta hero-cta-btn font-sg"
            style={{
              padding: 'calc(14 * var(--s)) calc(28 * var(--s))',
              background: 'var(--red)',
              border: 'none',
              color: '#fff',
              fontSize: 'calc(13 * var(--s))',
              fontWeight: 600,
              letterSpacing: 'calc(1.5 * var(--s))',
              textTransform: 'uppercase',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 'calc(10 * var(--s))',
            }}
          >
            <span>VERIFY DOCUMENT</span>
            <span style={{ fontSize: 'calc(16 * var(--s))' }}>→</span>
          </button>

          <button
            ref={heroCta2Ref}
            onClick={() => setActiveModal('hash')}
            className="btn-cta hero-cta-btn font-sg"
            style={{
              padding: 'calc(14 * var(--s)) calc(28 * var(--s))',
              background: 'rgba(0,0,0,0.85)',
              border: 'calc(1 * var(--s)) solid var(--red)',
              color: 'var(--ink)',
              fontSize: 'calc(13 * var(--s))',
              fontWeight: 600,
              letterSpacing: 'calc(1.5 * var(--s))',
              textTransform: 'uppercase',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 'calc(10 * var(--s))',
            }}
          >
            <span>CLIENT HASH ENGINE</span>
          </button>
        </div>
      </main>

      {/* Bottom Stats Row */}
      <footer
        className="stats-bar"
        style={{
          position: 'absolute',
          bottom: 'calc(var(--by) * var(--s))',
          left: 'calc(var(--bx) * var(--s))',
          right: 'calc(var(--bx) * var(--s))',
          zIndex: 25,
          borderTop: 'calc(1 * var(--s)) solid rgba(255,255,255,0.12)',
          paddingTop: 'calc(16 * var(--s))',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 'calc(24 * var(--s))',
          }}
        >
          {/* Stat 1 */}
          <div style={{ position: 'relative' }}>
            <div
              ref={statNum1Ref}
              className="stat-number font-jb"
              style={{
                fontSize: 'calc(28 * var(--s))',
                fontWeight: 700,
                color: 'var(--ink)',
                lineHeight: 'calc(30 * var(--s))',
              }}
            >
              0.00s
            </div>
            <div
              ref={statLab1Ref}
              className="stat-label font-sg"
              style={{
                fontSize: 'calc(10 * var(--s))',
                letterSpacing: 'calc(1.5 * var(--s))',
                textTransform: 'uppercase',
                color: 'var(--lab)',
                marginTop: 'calc(6 * var(--s))',
              }}
            >
              CLIENT HASH LATENCY
            </div>
          </div>

          {/* Stat 2 */}
          <div style={{ position: 'relative' }}>
            <div
              ref={statDivider1Ref}
              className="stat-rule"
              style={{
                position: 'absolute',
                left: 'calc(-12 * var(--s))',
                top: 0,
                bottom: 0,
                width: 'calc(1 * var(--s))',
                background: 'rgba(255,255,255,0.12)',
                transformOrigin: 'top',
              }}
            />
            <div
              ref={statNum2Ref}
              className="stat-number font-jb"
              style={{
                fontSize: 'calc(28 * var(--s))',
                fontWeight: 700,
                color: 'var(--red)',
                lineHeight: 'calc(30 * var(--s))',
              }}
            >
              100%
            </div>
            <div
              ref={statLab2Ref}
              className="stat-label font-sg"
              style={{
                fontSize: 'calc(10 * var(--s))',
                letterSpacing: 'calc(1.5 * var(--s))',
                textTransform: 'uppercase',
                color: 'var(--lab)',
                marginTop: 'calc(6 * var(--s))',
              }}
            >
              ON-CHAIN INTEGRITY
            </div>
          </div>

          {/* Stat 3 */}
          <div style={{ position: 'relative' }}>
            <div
              ref={statDivider2Ref}
              className="stat-rule"
              style={{
                position: 'absolute',
                left: 'calc(-12 * var(--s))',
                top: 0,
                bottom: 0,
                width: 'calc(1 * var(--s))',
                background: 'rgba(255,255,255,0.12)',
                transformOrigin: 'top',
              }}
            />
            <div
              ref={statNum3Ref}
              className="stat-number font-jb"
              style={{
                fontSize: 'calc(28 * var(--s))',
                fontWeight: 700,
                color: 'var(--ink)',
                lineHeight: 'calc(30 * var(--s))',
              }}
            >
              ZERO DB
            </div>
            <div
              ref={statLab3Ref}
              className="stat-label font-sg"
              style={{
                fontSize: 'calc(10 * var(--s))',
                letterSpacing: 'calc(1.5 * var(--s))',
                textTransform: 'uppercase',
                color: 'var(--lab)',
                marginTop: 'calc(6 * var(--s))',
              }}
            >
              SERVERLESS ARCHITECTURE
            </div>
          </div>

          {/* Stat 4 */}
          <div style={{ position: 'relative' }}>
            <div
              ref={statDivider3Ref}
              className="stat-rule"
              style={{
                position: 'absolute',
                left: 'calc(-12 * var(--s))',
                top: 0,
                bottom: 0,
                width: 'calc(1 * var(--s))',
                background: 'rgba(255,255,255,0.12)',
                transformOrigin: 'top',
              }}
            />
            <div
              ref={statNum4Ref}
              className="stat-number font-jb"
              style={{
                fontSize: 'calc(28 * var(--s))',
                fontWeight: 700,
                color: 'var(--ink)',
                lineHeight: 'calc(30 * var(--s))',
              }}
            >
              256-BIT
            </div>
            <div
              ref={statLab4Ref}
              className="stat-label font-sg"
              style={{
                fontSize: 'calc(10 * var(--s))',
                letterSpacing: 'calc(1.5 * var(--s))',
                textTransform: 'uppercase',
                color: 'var(--lab)',
                marginTop: 'calc(6 * var(--s))',
              }}
            >
              KECCAK &amp; SHA-256 PROOF
            </div>
          </div>
        </div>
      </footer>

      {/* ==================================================================== */}
      {/* SECTION 7: INTERACTIVE MODALS & DRAWERS (SCALED BY --s)             */}
      {/* ==================================================================== */}

      {/* MODAL 1: VERIFICATION & HASH ENGINE */}
      {(activeModal === 'verify' || activeModal === 'hash') && (
        <div
          id="modal-verify"
          className={`overlay modal-backdrop ${activeModal ? 'is-active' : ''}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.85)',
            backdropFilter: 'blur(calc(8 * var(--s)))',
            zIndex: 100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 'calc(24 * var(--s))',
          }}
        >
          <div
            className={`modal ${activeModal ? 'is-open' : ''}`}
            style={{
              width: 'calc(820 * var(--s))',
              maxHeight: '90vh',
              background: '#070707',
              border: 'calc(1 * var(--s)) solid var(--red)',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 0 calc(50 * var(--s)) rgba(200, 27, 28, 0.25)',
              overflow: 'hidden',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: 'calc(16 * var(--s)) calc(24 * var(--s))',
                borderBottom: 'calc(1 * var(--s)) solid rgba(255,255,255,0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: '#000',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 'calc(10 * var(--s))' }}>
                <div style={{ width: 'calc(8 * var(--s))', height: 'calc(8 * var(--s))', background: 'var(--red)' }} />
                <span className="font-sg" style={{ fontSize: 'calc(14 * var(--s))', fontWeight: 700, letterSpacing: 'calc(1.5 * var(--s))', textTransform: 'uppercase' }}>
                  {activeModal === 'verify' ? 'ON-CHAIN VERIFICATION PORTAL' : 'CLIENT-SIDE HASH ENGINE'}
                </span>
              </div>
              <button
                onClick={() => setActiveModal(null)}
                className="modal-close font-jb"
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--lab)',
                  fontSize: 'calc(13 * var(--s))',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'calc(4 * var(--s))',
                }}
              >
                ESC / ✕
              </button>
            </div>

            {/* Modal Content Scrollable Viewport */}
            <div
              style={{
                padding: 'calc(24 * var(--s))',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 'calc(20 * var(--s))',
              }}
            >
              {/* Tab Selector between Verify & Hash within modal */}
              <div style={{ display: 'flex', borderBottom: 'calc(1 * var(--s)) solid rgba(255,255,255,0.1)' }}>
                <button
                  onClick={() => setActiveModal('verify')}
                  className="font-jb"
                  style={{
                    padding: 'calc(8 * var(--s)) calc(16 * var(--s))',
                    background: activeModal === 'verify' ? 'var(--red)' : 'transparent',
                    border: 'none',
                    color: '#fff',
                    fontSize: 'calc(11 * var(--s))',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  VERIFY HASH
                </button>
                <button
                  onClick={() => setActiveModal('hash')}
                  className="font-jb"
                  style={{
                    padding: 'calc(8 * var(--s)) calc(16 * var(--s))',
                    background: activeModal === 'hash' ? 'var(--red)' : 'transparent',
                    border: 'none',
                    color: '#fff',
                    fontSize: 'calc(11 * var(--s))',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  CALCULATE FILE HASH
                </button>
              </div>

              {/* Client File Drag-and-Drop Zone */}
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                    const f = e.dataTransfer.files[0];
                    handleFileHash(f);
                    if (activeModal === 'verify') {
                      computeSHA256(f).then((res) => {
                        setVerifyHash(res.bytes32Hash);
                        executeVerify(res.bytes32Hash);
                      });
                    }
                  }
                }}
                onClick={() => {
                  const input = document.createElement('input');
                  input.type = 'file';
                  input.onchange = (e) => {
                    if (e.target.files && e.target.files[0]) {
                      const f = e.target.files[0];
                      handleFileHash(f);
                      if (activeModal === 'verify') {
                        computeSHA256(f).then((res) => {
                          setVerifyHash(res.bytes32Hash);
                          executeVerify(res.bytes32Hash);
                        });
                      }
                    }
                  };
                  input.click();
                }}
                style={{
                  border: 'calc(1 * var(--s)) dashed var(--red)',
                  background: 'rgba(200, 27, 28, 0.04)',
                  padding: 'calc(24 * var(--s))',
                  textAlign: 'center',
                  cursor: 'pointer',
                }}
              >
                <div className="font-jb" style={{ fontSize: 'calc(12 * var(--s))', color: 'var(--ink)' }}>
                  DRAG &amp; DROP ORIGINAL FILE HERE, OR <span style={{ color: 'var(--red)', textDecoration: 'underline' }}>BROWSE</span>
                </div>
                <div className="font-jb" style={{ fontSize: 'calc(10 * var(--s))', color: 'var(--lab)', marginTop: 'calc(6 * var(--s))' }}>
                  Web Crypto API in-memory calculation. Zero bytes leave your device.
                </div>
              </div>

              {/* Hashing Results if calculated */}
              {computedHash && (
                <div style={{ background: '#000', border: 'calc(1 * var(--s)) solid rgba(255,255,255,0.1)', padding: 'calc(14 * var(--s))' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'calc(8 * var(--s))' }}>
                    <span className="font-jb" style={{ fontSize: 'calc(10 * var(--s))', color: 'var(--lab)' }}>
                      FILE: {hashFile?.name} ({hashFile ? formatBytes(hashFile.size) : ''}) // LATENCY: {hashTimeMs}ms
                    </span>
                    <button
                      onClick={() => copyHash(computedHash)}
                      className="font-jb"
                      style={{ background: 'none', border: 'calc(1 * var(--s)) solid var(--red)', color: 'var(--red)', fontSize: 'calc(10 * var(--s))', padding: 'calc(2 * var(--s)) calc(6 * var(--s))', cursor: 'pointer' }}
                    >
                      {hashCopied ? 'COPIED!' : 'COPY HASH'}
                    </button>
                  </div>
                  <div className="font-jb" style={{ fontSize: 'calc(11 * var(--s))', color: 'var(--red)', wordBreak: 'break-all' }}>
                    {computedHash}
                  </div>
                  {activeModal === 'hash' && (
                    <button
                      onClick={() => {
                        setVerifyHash(computedHash);
                        setActiveModal('verify');
                        executeVerify(computedHash);
                      }}
                      className="font-sg"
                      style={{
                        marginTop: 'calc(12 * var(--s))',
                        padding: 'calc(8 * var(--s)) calc(16 * var(--s))',
                        background: 'var(--red)',
                        border: 'none',
                        color: '#fff',
                        fontSize: 'calc(11 * var(--s))',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      VERIFY THIS HASH ON-CHAIN →
                    </button>
                  )}
                </div>
              )}

              {/* Verification Search Bar */}
              {activeModal === 'verify' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'calc(8 * var(--s))' }}>
                  <label className="font-jb" style={{ fontSize: 'calc(10 * var(--s))', letterSpacing: 'calc(1 * var(--s))', color: 'var(--lab)' }}>
                    ENTER 32-BYTE DOCUMENT HASH (0x...):
                  </label>
                  <div style={{ display: 'flex', gap: 'calc(8 * var(--s))' }}>
                    <input
                      type="text"
                      value={verifyHash}
                      onChange={(e) => setVerifyHash(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && executeVerify()}
                      placeholder="0x..."
                      className="font-jb"
                      style={{
                        flex: 1,
                        background: '#000',
                        border: 'calc(1 * var(--s)) solid rgba(255,255,255,0.2)',
                        padding: 'calc(10 * var(--s)) calc(14 * var(--s))',
                        fontSize: 'calc(12 * var(--s))',
                        color: 'var(--ink)',
                        outline: 'none',
                      }}
                    />
                    <button
                      onClick={() => executeVerify()}
                      disabled={isVerifying}
                      className="font-sg"
                      style={{
                        padding: 'calc(10 * var(--s)) calc(20 * var(--s))',
                        background: 'var(--red)',
                        border: 'none',
                        color: '#fff',
                        fontSize: 'calc(11 * var(--s))',
                        fontWeight: 600,
                        letterSpacing: 'calc(1 * var(--s))',
                        cursor: 'pointer',
                      }}
                    >
                      {isVerifying ? 'QUERYING...' : 'VERIFY'}
                    </button>
                  </div>

                  {/* Sample Hashes for Evaluators */}
                  <div style={{ display: 'flex', gap: 'calc(10 * var(--s))', marginTop: 'calc(4 * var(--s))' }}>
                    <span className="font-jb" style={{ fontSize: 'calc(9 * var(--s))', color: 'var(--lab)' }}>TEST SAMPLES:</span>
                    <button
                      onClick={() => {
                        setVerifyHash(SAMPLE_HASH_ACADEMIC);
                        executeVerify(SAMPLE_HASH_ACADEMIC);
                      }}
                      className="font-jb"
                      style={{ background: 'none', border: 'none', color: 'var(--sub)', fontSize: 'calc(9 * var(--s))', textDecoration: 'underline', cursor: 'pointer', padding: 0 }}
                    >
                      [SAMPLE 1: ACADEMIC DEGREE]
                    </button>
                    <button
                      onClick={() => {
                        setVerifyHash(SAMPLE_HASH_LEGAL);
                        executeVerify(SAMPLE_HASH_LEGAL);
                      }}
                      className="font-jb"
                      style={{ background: 'none', border: 'none', color: 'var(--sub)', fontSize: 'calc(9 * var(--s))', textDecoration: 'underline', cursor: 'pointer', padding: 0 }}
                    >
                      [SAMPLE 2: LEGAL CONTRACT]
                    </button>
                  </div>

                  {verifyError && (
                    <div className="font-jb" style={{ color: 'var(--red)', fontSize: 'calc(11 * var(--s))', marginTop: 'calc(6 * var(--s))' }}>
                      [ERROR]: {verifyError}
                    </div>
                  )}
                </div>
              )}

              {/* On-Chain Verification Results Card */}
              {verifyResult && (
                <div
                  style={{
                    border: verifyResult.exists && verifyResult.isValid ? 'calc(1 * var(--s)) solid #10b981' : 'calc(1 * var(--s)) solid var(--red)',
                    background: '#000',
                    padding: 'calc(18 * var(--s))',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'calc(14 * var(--s))',
                  }}
                >
                  {/* Status Banner */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: 'calc(1 * var(--s)) solid rgba(255,255,255,0.1)', paddingBottom: 'calc(10 * var(--s))' }}>
                    <span
                      className="font-sg"
                      style={{
                        fontSize: 'calc(16 * var(--s))',
                        fontWeight: 700,
                        letterSpacing: 'calc(1.5 * var(--s))',
                        color: verifyResult.exists && verifyResult.isValid ? '#10b981' : 'var(--red)',
                      }}
                    >
                      {verifyResult.exists && verifyResult.isValid && '✓ AUTHENTIC & VERIFIED ON-CHAIN'}
                      {verifyResult.exists && !verifyResult.isValid && '✗ DOCUMENT REVOKED / INVALIDATED'}
                      {!verifyResult.exists && '⚠ DOCUMENT NOT REGISTERED'}
                    </span>
                    <span className="font-jb" style={{ fontSize: 'calc(10 * var(--s))', color: 'var(--lab)' }}>
                      ETHEREUM SEPOLIA
                    </span>
                  </div>

                  {/* Metadata fields */}
                  {verifyResult.exists ? (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'calc(12 * var(--s))' }}>
                      <div>
                        <div className="font-jb" style={{ fontSize: 'calc(9 * var(--s))', color: 'var(--lab)' }}>DOCUMENT TITLE</div>
                        <div className="font-sg" style={{ fontSize: 'calc(13 * var(--s))', fontWeight: 600, color: '#fff' }}>{verifyResult.docTitle}</div>
                      </div>
                      <div>
                        <div className="font-jb" style={{ fontSize: 'calc(9 * var(--s))', color: 'var(--lab)' }}>RECIPIENT / HOLDER</div>
                        <div className="font-sg" style={{ fontSize: 'calc(13 * var(--s))', fontWeight: 600, color: '#fff' }}>{verifyResult.holderName}</div>
                      </div>
                      <div>
                        <div className="font-jb" style={{ fontSize: 'calc(9 * var(--s))', color: 'var(--lab)' }}>CATEGORY</div>
                        <div className="font-jb" style={{ fontSize: 'calc(11 * var(--s))', color: 'var(--red)' }}>[{verifyResult.category}]</div>
                      </div>
                      <div>
                        <div className="font-jb" style={{ fontSize: 'calc(9 * var(--s))', color: 'var(--lab)' }}>ISSUANCE TIMESTAMP</div>
                        <div className="font-jb" style={{ fontSize: 'calc(11 * var(--s))', color: 'var(--sub)' }}>{verifyResult.issueTimestamp?.toUTCString()}</div>
                      </div>
                      <div style={{ gridColumn: 'span 2' }}>
                        <div className="font-jb" style={{ fontSize: 'calc(9 * var(--s))', color: 'var(--lab)' }}>ISSUING AUTHORITY WALLET</div>
                        <a
                          href={`${explorerUrl}/address/${verifyResult.issuer}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-jb"
                          style={{ fontSize: 'calc(11 * var(--s))', color: 'var(--red)', textDecoration: 'underline' }}
                        >
                          {verifyResult.issuer} ↗
                        </a>
                      </div>
                    </div>
                  ) : (
                    <div className="font-jb" style={{ fontSize: 'calc(11 * var(--s))', color: 'var(--sub)' }}>
                      No cryptographic match found on the smart contract for this hash. The file may be tampered with or unissued.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: ISSUER PORTAL & REVOCATION & ADMIN */}
      {(activeModal === 'issuer' || activeModal === 'admin') && (
        <div
          id="modal-issuer"
          className={`overlay modal-backdrop ${activeModal === 'issuer' || activeModal === 'admin' ? 'is-active' : ''}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.85)',
            backdropFilter: 'blur(calc(8 * var(--s)))',
            zIndex: 100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 'calc(24 * var(--s))',
          }}
        >
          <div
            className={`modal ${activeModal === 'issuer' || activeModal === 'admin' ? 'is-open' : ''}`}
            style={{
              width: 'calc(820 * var(--s))',
              maxHeight: '90vh',
              background: '#070707',
              border: 'calc(1 * var(--s)) solid var(--red)',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 0 calc(50 * var(--s)) rgba(200, 27, 28, 0.25)',
              overflow: 'hidden',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: 'calc(16 * var(--s)) calc(24 * var(--s))',
                borderBottom: 'calc(1 * var(--s)) solid rgba(255,255,255,0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: '#000',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 'calc(10 * var(--s))' }}>
                <div style={{ width: 'calc(8 * var(--s))', height: 'calc(8 * var(--s))', background: 'var(--red)' }} />
                <span className="font-sg" style={{ fontSize: 'calc(14 * var(--s))', fontWeight: 700, letterSpacing: 'calc(1.5 * var(--s))', textTransform: 'uppercase' }}>
                  {activeModal === 'issuer' ? 'ISSUER & REVOCATION WORKSPACE' : 'CONTRACT ADMIN ROLES'}
                </span>
              </div>
              <button
                onClick={() => setActiveModal(null)}
                className="modal-close font-jb"
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--lab)',
                  fontSize: 'calc(13 * var(--s))',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'calc(4 * var(--s))',
                }}
              >
                ESC / ✕
              </button>
            </div>

            {/* Modal Body */}
            <div
              style={{
                padding: 'calc(24 * var(--s))',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 'calc(20 * var(--s))',
              }}
            >
              {/* Wallet connection banner if not connected */}
              {!account ? (
                <div style={{ background: '#000', border: 'calc(1 * var(--s)) solid var(--red)', padding: 'calc(20 * var(--s))', textAlign: 'center' }}>
                  <div className="font-sg" style={{ fontSize: 'calc(16 * var(--s))', fontWeight: 700, marginBottom: 'calc(8 * var(--s))' }}>
                    WEB3 WALLET CONNECTION REQUIRED
                  </div>
                  <div className="font-jb" style={{ fontSize: 'calc(11 * var(--s))', color: 'var(--lab)', marginBottom: 'calc(16 * var(--s))' }}>
                    Connect MetaMask to authenticate as an authorized issuing authority or contract owner.
                  </div>
                  <button
                    onClick={connectWallet}
                    className="font-sg"
                    style={{ padding: 'calc(10 * var(--s)) calc(24 * var(--s))', background: 'var(--red)', border: 'none', color: '#fff', fontSize: 'calc(12 * var(--s))', fontWeight: 600, cursor: 'pointer' }}
                  >
                    CONNECT METAMASK
                  </button>
                </div>
              ) : (
                <div style={{ background: '#000', border: 'calc(1 * var(--s)) solid rgba(255,255,255,0.1)', padding: 'calc(14 * var(--s))', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div className="font-jb" style={{ fontSize: 'calc(9 * var(--s))', color: 'var(--lab)' }}>CONNECTED OPERATOR</div>
                    <div className="font-jb" style={{ fontSize: 'calc(11 * var(--s))', color: '#fff' }}>{account}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 'calc(8 * var(--s))' }}>
                    {isAuthorizedIssuer && <span className="font-jb" style={{ padding: 'calc(2 * var(--s)) calc(6 * var(--s))', background: '#10b981', color: '#000', fontSize: 'calc(9 * var(--s))', fontWeight: 700 }}>AUTHORIZED ISSUER</span>}
                    {isContractOwner && <span className="font-jb" style={{ padding: 'calc(2 * var(--s)) calc(6 * var(--s))', background: 'var(--red)', color: '#fff', fontSize: 'calc(9 * var(--s))', fontWeight: 700 }}>CONTRACT OWNER</span>}
                    {!isAuthorizedIssuer && <span className="font-jb" style={{ padding: 'calc(2 * var(--s)) calc(6 * var(--s))', background: '#333', color: '#aaa', fontSize: 'calc(9 * var(--s))' }}>READ-ONLY VISITOR</span>}
                  </div>
                </div>
              )}

              {/* ISSUER FORM */}
              {activeModal === 'issuer' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'calc(16 * var(--s))' }}>
                  <div className="font-sg" style={{ fontSize: 'calc(14 * var(--s))', fontWeight: 700, color: 'var(--ink)', borderBottom: 'calc(1 * var(--s)) solid rgba(255,255,255,0.1)', paddingBottom: 'calc(6 * var(--s))' }}>
                    ISSUE NEW DOCUMENT PROOF
                  </div>

                  <form onSubmit={executeIssue} style={{ display: 'flex', flexDirection: 'column', gap: 'calc(12 * var(--s))' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'calc(12 * var(--s))' }}>
                      <div>
                        <label className="font-jb" style={{ fontSize: 'calc(10 * var(--s))', color: 'var(--lab)' }}>RECIPIENT / HOLDER NAME</label>
                        <input
                          type="text"
                          required
                          value={issueHolder}
                          onChange={(e) => setIssueHolder(e.target.value)}
                          placeholder="e.g. Sourasish Mitra"
                          className="font-jb"
                          style={{ width: '100%', background: '#000', border: 'calc(1 * var(--s)) solid rgba(255,255,255,0.2)', padding: 'calc(8 * var(--s))', fontSize: 'calc(11 * var(--s))', color: '#fff', marginTop: 'calc(4 * var(--s))' }}
                        />
                      </div>
                      <div>
                        <label className="font-jb" style={{ fontSize: 'calc(10 * var(--s))', color: 'var(--lab)' }}>CATEGORY</label>
                        <select
                          value={issueCategory}
                          onChange={(e) => setIssueCategory(e.target.value)}
                          className="font-jb"
                          style={{ width: '100%', background: '#000', border: 'calc(1 * var(--s)) solid rgba(255,255,255,0.2)', padding: 'calc(8 * var(--s))', fontSize: 'calc(11 * var(--s))', color: '#fff', marginTop: 'calc(4 * var(--s))' }}
                        >
                          {CATEGORIES.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="font-jb" style={{ fontSize: 'calc(10 * var(--s))', color: 'var(--lab)' }}>OFFICIAL DOCUMENT TITLE</label>
                      <input
                        type="text"
                        required
                        value={issueTitle}
                        onChange={(e) => setIssueTitle(e.target.value)}
                        placeholder="e.g. Master of Science Degree Certificate"
                        className="font-jb"
                        style={{ width: '100%', background: '#000', border: 'calc(1 * var(--s)) solid rgba(255,255,255,0.2)', padding: 'calc(8 * var(--s))', fontSize: 'calc(11 * var(--s))', color: '#fff', marginTop: 'calc(4 * var(--s))' }}
                      />
                    </div>

                    <div>
                      <label className="font-jb" style={{ fontSize: 'calc(10 * var(--s))', color: 'var(--lab)' }}>CRYPTOGRAPHIC DOCUMENT HASH (bytes32)</label>
                      <input
                        type="text"
                        required
                        value={issueHash}
                        onChange={(e) => setIssueHash(e.target.value)}
                        placeholder="0x..."
                        className="font-jb"
                        style={{ width: '100%', background: '#000', border: 'calc(1 * var(--s)) solid rgba(255,255,255,0.2)', padding: 'calc(8 * var(--s))', fontSize: 'calc(11 * var(--s))', color: 'var(--red)', marginTop: 'calc(4 * var(--s))' }}
                      />
                    </div>

                    {issueError && (
                      <div className="font-jb" style={{ color: 'var(--red)', fontSize: 'calc(11 * var(--s))' }}>
                        [ERROR]: {issueError}
                      </div>
                    )}

                    {issueTxReceipt && (
                      <div style={{ background: '#000', border: 'calc(1 * var(--s)) solid #10b981', padding: 'calc(10 * var(--s))' }}>
                        <div className="font-sg" style={{ color: '#10b981', fontSize: 'calc(12 * var(--s))', fontWeight: 700 }}>
                          ✓ DOCUMENT CONFIRMED IN BLOCK #{issueTxReceipt.blockNumber}
                        </div>
                        <a
                          href={`${explorerUrl}/tx/${issueTxReceipt.txHash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-jb"
                          style={{ color: 'var(--red)', fontSize: 'calc(10 * var(--s))', textDecoration: 'underline' }}
                        >
                          TX: {issueTxReceipt.txHash} ↗
                        </a>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isIssuing || !isAuthorizedIssuer}
                      className="font-sg"
                      style={{
                        padding: 'calc(12 * var(--s))',
                        background: 'var(--red)',
                        border: 'none',
                        color: '#fff',
                        fontSize: 'calc(12 * var(--s))',
                        fontWeight: 600,
                        letterSpacing: 'calc(1 * var(--s))',
                        cursor: 'pointer',
                        opacity: isIssuing || !isAuthorizedIssuer ? 0.5 : 1,
                      }}
                    >
                      {isIssuing ? 'TRANSACTION PENDING...' : 'ISSUE DOCUMENT ON-CHAIN'}
                    </button>
                  </form>

                  {/* REVOCATION PANEL */}
                  <div style={{ marginTop: 'calc(16 * var(--s))', borderTop: 'calc(1 * var(--s)) solid rgba(255,255,255,0.1)', paddingTop: 'calc(16 * var(--s))' }}>
                    <div className="font-sg" style={{ fontSize: 'calc(14 * var(--s))', fontWeight: 700, color: 'var(--red)', marginBottom: 'calc(8 * var(--s))' }}>
                      REVOKE DOCUMENT CREDENTIAL
                    </div>
                    <form onSubmit={executeRevoke} style={{ display: 'flex', gap: 'calc(8 * var(--s))' }}>
                      <input
                        type="text"
                        required
                        value={revokeHash}
                        onChange={(e) => setRevokeHash(e.target.value)}
                        placeholder="0x... (hash to invalidate)"
                        className="font-jb"
                        style={{ flex: 1, background: '#000', border: 'calc(1 * var(--s)) solid rgba(255,255,255,0.2)', padding: 'calc(8 * var(--s))', fontSize: 'calc(11 * var(--s))', color: '#fff' }}
                      />
                      <button
                        type="submit"
                        disabled={isRevoking || !isAuthorizedIssuer}
                        className="font-sg"
                        style={{ padding: 'calc(8 * var(--s)) calc(16 * var(--s))', background: '#000', border: 'calc(1 * var(--s)) solid var(--red)', color: 'var(--red)', fontSize: 'calc(11 * var(--s))', fontWeight: 600, cursor: 'pointer' }}
                      >
                        {isRevoking ? 'REVOKING...' : 'REVOKE'}
                      </button>
                    </form>
                    {revokeError && <div className="font-jb" style={{ color: 'var(--red)', fontSize: 'calc(11 * var(--s))', marginTop: 'calc(6 * var(--s))' }}>[ERROR]: {revokeError}</div>}
                    {revokeReceipt && <div className="font-jb" style={{ color: 'var(--red)', fontSize: 'calc(11 * var(--s))', marginTop: 'calc(6 * var(--s))' }}>✓ DOCUMENT REVOKED (TX: {revokeReceipt.txHash})</div>}
                  </div>
                </div>
              )}

              {/* ADMIN ROLE MANAGEMENT FORM */}
              {activeModal === 'admin' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'calc(16 * var(--s))' }}>
                  <div className="font-sg" style={{ fontSize: 'calc(14 * var(--s))', fontWeight: 700, color: 'var(--ink)', borderBottom: 'calc(1 * var(--s)) solid rgba(255,255,255,0.1)', paddingBottom: 'calc(6 * var(--s))' }}>
                    AUTHORIZED ISSUER ROLE MANAGEMENT (OWNER ONLY)
                  </div>
                  <div className="font-jb" style={{ fontSize: 'calc(10 * var(--s))', color: 'var(--lab)' }}>
                    CURRENT CONTRACT OWNER: {contractOwnerAddress || 'Loading...'}
                  </div>

                  <div>
                    <label className="font-jb" style={{ fontSize: 'calc(10 * var(--s))', color: 'var(--lab)' }}>TARGET WALLET ADDRESS</label>
                    <input
                      type="text"
                      value={adminTargetAddress}
                      onChange={(e) => setAdminTargetAddress(e.target.value)}
                      placeholder="0x..."
                      className="font-jb"
                      style={{ width: '100%', background: '#000', border: 'calc(1 * var(--s)) solid rgba(255,255,255,0.2)', padding: 'calc(8 * var(--s))', fontSize: 'calc(11 * var(--s))', color: '#fff', marginTop: 'calc(4 * var(--s))' }}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: 'calc(12 * var(--s))' }}>
                    <button
                      onClick={() => executeSetIssuerStatus(true)}
                      disabled={isAdminSubmitting || !isContractOwner}
                      className="font-sg"
                      style={{ flex: 1, padding: 'calc(10 * var(--s))', background: 'var(--red)', border: 'none', color: '#fff', fontSize: 'calc(11 * var(--s))', fontWeight: 600, cursor: 'pointer', opacity: isContractOwner ? 1 : 0.5 }}
                    >
                      GRANT ISSUER STATUS
                    </button>
                    <button
                      onClick={() => executeSetIssuerStatus(false)}
                      disabled={isAdminSubmitting || !isContractOwner}
                      className="font-sg"
                      style={{ flex: 1, padding: 'calc(10 * var(--s))', background: '#000', border: 'calc(1 * var(--s)) solid rgba(255,255,255,0.3)', color: '#fff', fontSize: 'calc(11 * var(--s))', fontWeight: 600, cursor: 'pointer', opacity: isContractOwner ? 1 : 0.5 }}
                    >
                      REVOKE ISSUER STATUS
                    </button>
                  </div>

                  {adminError && <div className="font-jb" style={{ color: 'var(--red)', fontSize: 'calc(11 * var(--s))' }}>[ERROR]: {adminError}</div>}
                  {adminReceipt && <div className="font-jb" style={{ color: '#10b981', fontSize: 'calc(11 * var(--s))' }}>✓ ISSUER STATUS MODIFIED: {adminReceipt.address} ({adminReceipt.status})</div>}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: ARCHITECTURE & CHALLENGE DETAILS */}
      {activeModal === 'docs' && (
        <div
          id="modal-docs"
          className={`overlay modal-backdrop ${activeModal ? 'is-active' : ''}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.85)',
            backdropFilter: 'blur(calc(8 * var(--s)))',
            zIndex: 100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 'calc(24 * var(--s))',
          }}
        >
          <div
            className={`modal ${activeModal ? 'is-open' : ''}`}
            style={{
              width: 'calc(820 * var(--s))',
              maxHeight: '90vh',
              background: '#070707',
              border: 'calc(1 * var(--s)) solid var(--red)',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 0 calc(50 * var(--s)) rgba(200, 27, 28, 0.25)',
              overflow: 'hidden',
            }}
          >
            <div style={{ padding: 'calc(16 * var(--s)) calc(24 * var(--s))', borderBottom: 'calc(1 * var(--s)) solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#000' }}>
              <span className="font-sg" style={{ fontSize: 'calc(14 * var(--s))', fontWeight: 700, letterSpacing: 'calc(1.5 * var(--s))', color: 'var(--ink)' }}>
                PROTOCOL SPECIFICATION &amp; AUDIT SUMMARY
              </span>
              <button
                onClick={() => setActiveModal(null)}
                className="modal-close font-jb"
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--lab)',
                  fontSize: 'calc(13 * var(--s))',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'calc(4 * var(--s))',
                }}
              >
                ESC / ✕
              </button>
            </div>
            <div style={{ padding: 'calc(24 * var(--s))', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 'calc(16 * var(--s))' }}>
              <div className="font-jb" style={{ fontSize: 'calc(11 * var(--s))', lineHeight: 'calc(18 * var(--s))', color: 'var(--sub)' }}>
                <strong>TARGET AUDITING BODY:</strong> ACM Web3 Team Smart Contract Challenge<br />
                <strong>CONTRACT ADDRESS:</strong> {contractAddress || 'Deployed locally'}<br />
                <strong>SOLIDITY VERSION:</strong> ^0.8.20 (EVM Target: Paris / 200 Runs Optimizer)<br />
                <strong>STORAGE MODEL:</strong> O(1) hash table mapping 32-byte cryptographic hashes to structured Document records.<br />
                <strong>SECURITY CHECKS:</strong> Role-based access control, duplicate prevention, and zero database footprint.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MOBILE NAVIGATION DRAWER (Pass 3 Video Overlay) */}
      {mobileMenuOpen && (
        <div
          id="menu"
          className="overlay is-active is-open"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            background: '#000',
            zIndex: 90,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 'calc(24 * var(--s))',
          }}
        >
          {/* Pass 3 Subdued Video Overlay inside menu */}
          <div className="menu-tex">
            <video
              ref={slaveMenuVideoRef}
              className="bg-video"
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
            >
              <source src={VIDEO_URL} type="video/mp4" />
            </video>
          </div>

          <div style={{ position: 'relative', zIndex: 10, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'calc(20 * var(--s))' }}>
            <button
              onClick={() => { setActiveModal('verify'); setMobileMenuOpen(false); }}
              className="font-sg"
              style={{ background: 'none', border: 'none', color: '#fff', fontSize: 'calc(20 * var(--s))', fontWeight: 700, cursor: 'pointer' }}
            >
              01 // VERIFY DOCUMENT
            </button>
            <button
              onClick={() => { setActiveModal('hash'); setMobileMenuOpen(false); }}
              className="font-sg"
              style={{ background: 'none', border: 'none', color: '#fff', fontSize: 'calc(20 * var(--s))', fontWeight: 700, cursor: 'pointer' }}
            >
              02 // CLIENT HASH ENGINE
            </button>
            <button
              onClick={() => { setActiveModal('issuer'); setMobileMenuOpen(false); }}
              className="font-sg"
              style={{ background: 'none', border: 'none', color: '#fff', fontSize: 'calc(20 * var(--s))', fontWeight: 700, cursor: 'pointer' }}
            >
              03 // ISSUER PORTAL
            </button>
            <button
              onClick={() => { setActiveModal('admin'); setMobileMenuOpen(false); }}
              className="font-sg"
              style={{ background: 'none', border: 'none', color: '#fff', fontSize: 'calc(20 * var(--s))', fontWeight: 700, cursor: 'pointer' }}
            >
              04 // ADMIN ROLES
            </button>
            <button
              onClick={() => { setActiveModal('docs'); setMobileMenuOpen(false); }}
              className="font-sg"
              style={{ background: 'none', border: 'none', color: '#fff', fontSize: 'calc(20 * var(--s))', fontWeight: 700, cursor: 'pointer' }}
            >
              05 // PROTOCOL ARCHITECTURE
            </button>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="modal-close font-jb"
              style={{ marginTop: 'calc(20 * var(--s))', background: 'none', border: 'calc(1 * var(--s)) solid var(--red)', color: 'var(--red)', padding: 'calc(6 * var(--s)) calc(16 * var(--s))', fontSize: 'calc(12 * var(--s))', cursor: 'pointer' }}
            >
              ESC / ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
