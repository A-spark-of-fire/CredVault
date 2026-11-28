import React, { useState, useEffect } from 'react';
import { useWeb3 } from '../context/Web3Context';
import { computeSHA256, isValidBytes32, normalizeBytes32 } from '../utils/crypto';
import { CATEGORY_COLORS, SUPPORTED_NETWORKS } from '../utils/constants';
import confetti from 'canvas-confetti';
import {
  Search,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  User,
  FileText,
  Tag,
  ExternalLink,
  Copy,
  Check,
  UploadCloud,
  FileCheck2,
  Sparkles,
} from 'lucide-react';

export default function VerificationHub({ initialHash, onClearInitialHash }) {
  const { readOnlyContract, chainId } = useWeb3();
  const [searchHash, setSearchHash] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [copiedHash, setCopiedHash] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  // If initialHash is passed from another tab (e.g. HashGenerator)
  useEffect(() => {
    if (initialHash) {
      setSearchHash(initialHash);
      handleVerify(initialHash);
      if (onClearInitialHash) onClearInitialHash();
    }
  }, [initialHash]);

  const handleVerify = async (hashToVerify) => {
    const targetHash = (hashToVerify || searchHash).trim();

    if (!targetHash) {
      setErrorMessage('Please enter a document hash or drop a file to verify.');
      return;
    }

    if (!isValidBytes32(targetHash)) {
      setErrorMessage('Invalid hash format. Must be a 64-character hex string (32 bytes).');
      return;
    }

    const normalized = normalizeBytes32(targetHash);
    setSearchHash(normalized);
    setErrorMessage('');
    setIsVerifying(true);
    setVerificationResult(null);

    try {
      if (!readOnlyContract) {
        throw new Error('Smart contract is initializing. Please try again in a few moments.');
      }

      // Call verifyDocument on the smart contract
      const result = await readOnlyContract.verifyDocument(normalized);
      
      const isValid = result.isValid;
      const holderName = result.holderName;
      const docTitle = result.docTitle;
      const category = result.category;
      const issueTimestamp = Number(result.issueTimestamp);
      const issuer = result.issuer;

      const exists = issueTimestamp > 0;

      const resObj = {
        hash: normalized,
        exists,
        isValid,
        holderName,
        docTitle,
        category,
        issueTimestamp: exists ? new Date(issueTimestamp * 1000) : null,
        issuer,
        isRevoked: exists && !isValid,
      };

      setVerificationResult(resObj);

      // Trigger celebratory confetti if document is authentic and valid!
      if (exists && isValid) {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#14b8a6', '#10b981', '#3b82f6', '#06b6d4'],
        });
      }
    } catch (err) {
      console.error('Verification error:', err);
      setErrorMessage(err.reason || err.message || 'Failed to query smart contract.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleFileDrop = async (file) => {
    try {
      setIsVerifying(true);
      setErrorMessage('');
      const { bytes32Hash } = await computeSHA256(file);
      setSearchHash(bytes32Hash);
      await handleVerify(bytes32Hash);
    } catch (err) {
      setErrorMessage('Failed to read and hash dropped file.');
      setIsVerifying(false);
    }
  };

  const copyHashToClipboard = () => {
    if (verificationResult?.hash) {
      navigator.clipboard.writeText(verificationResult.hash);
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 2000);
    }
  };

  const currentNetwork = chainId ? SUPPORTED_NETWORKS[chainId] : null;
  const explorerUrl = currentNetwork?.explorer || 'https://sepolia.etherscan.io';

  const categoryStyle = verificationResult?.category
    ? CATEGORY_COLORS[verificationResult.category] || CATEGORY_COLORS.General
    : null;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-dark-850 border border-dark-700/80 rounded-2xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-teal-500/5 rounded-full blur-3xl -z-0"></div>
        <div className="relative z-10">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Public Trustless Verification</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Universal Document Verification Hub
          </h2>
          <p className="mt-2 text-slate-400 text-sm max-w-3xl leading-relaxed">
            Verify academic degrees, contracts, certificates, or identity proofs directly against the
            Ethereum blockchain. No login, no wallet connection, and no database queries required.
          </p>
        </div>
      </div>

      {/* Verification Query Input */}
      <div className="bg-dark-850 border border-dark-700/80 rounded-2xl p-6 shadow-xl space-y-6">
        <div>
          <label className="text-sm font-semibold text-slate-200 block mb-2">
            Document Hash or Direct File Drop
          </label>
          <div className="relative flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <input
                type="text"
                value={searchHash}
                onChange={(e) => setSearchHash(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
                placeholder="Enter 64-char document hash (0x... or raw hex)"
                className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3.5 pl-11 text-sm font-mono text-slate-200 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 transition-all placeholder:text-slate-500 placeholder:font-sans"
              />
              <Search className="absolute left-3.5 top-4 w-4 h-4 text-slate-500" />
            </div>
            <button
              onClick={() => handleVerify()}
              disabled={isVerifying}
              className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-dark-900 font-bold text-sm tracking-wide transition-all shadow-glow-teal flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              {isVerifying ? (
                <>
                  <div className="w-4 h-4 border-2 border-dark-900 border-t-transparent rounded-full animate-spin"></div>
                  <span>Verifying On-Chain...</span>
                </>
              ) : (
                <>
                  <FileCheck2 className="w-4 h-4" />
                  <span>Verify Authenticity</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Drag-and-drop mini dropzone for direct instant verify */}
        <div
          onDragEnter={(e) => { e.preventDefault(); setDragActive(true); }}
          onDragLeave={(e) => { e.preventDefault(); setDragActive(false); }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            if (e.dataTransfer.files && e.dataTransfer.files[0]) {
              handleFileDrop(e.dataTransfer.files[0]);
            }
          }}
          className={`border border-dashed rounded-xl p-4 text-center cursor-pointer transition-all ${
            dragActive
              ? 'border-teal-400 bg-teal-500/10'
              : 'border-dark-700 hover:border-slate-500 bg-dark-900/40'
          }`}
          onClick={() => {
            const input = document.createElement('input');
            input.type = 'file';
            input.onchange = (e) => {
              if (e.target.files && e.target.files[0]) {
                handleFileDrop(e.target.files[0]);
              }
            };
            input.click();
          }}
        >
          <div className="flex items-center justify-center space-x-2 text-xs text-slate-400">
            <UploadCloud className="w-4 h-4 text-teal-400" />
            <span>Or drag and drop the original document here to automatically calculate hash & verify</span>
          </div>
        </div>

        {/* Error message */}
        {errorMessage && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>

      {/* Verification Result Card */}
      {verificationResult && (
        <div className="bg-dark-850 border border-dark-700 rounded-2xl p-6 sm:p-8 shadow-2xl transition-all animate-fadeIn">
          {/* Status Badge Banner */}
          {verificationResult.exists && verificationResult.isValid && (
            <div className="p-6 rounded-2xl bg-gradient-to-r from-emerald-950/80 to-teal-950/80 border-2 border-emerald-500/40 shadow-glow-emerald space-y-3">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-xl font-extrabold text-white tracking-wide">
                    VERIFIED &amp; AUTHENTIC
                  </h3>
                  <p className="text-xs text-emerald-300">
                    This document is cryptographically verified and active on the Ethereum blockchain.
                  </p>
                </div>
              </div>
            </div>
          )}

          {verificationResult.exists && verificationResult.isRevoked && (
            <div className="p-6 rounded-2xl bg-gradient-to-r from-rose-950/80 to-red-950/80 border-2 border-rose-500/40 shadow-glow-red space-y-3">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-xl bg-rose-500/20 text-rose-400">
                  <XCircle className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-xl font-extrabold text-white tracking-wide">
                    REVOKED / INVALID
                  </h3>
                  <p className="text-xs text-rose-300">
                    Warning: This document was officially issued previously but has been revoked by the issuing authority.
                  </p>
                </div>
              </div>
            </div>
          )}

          {!verificationResult.exists && (
            <div className="p-6 rounded-2xl bg-dark-900 border-2 border-amber-500/30 space-y-3">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
                  <AlertCircle className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-xl font-extrabold text-white tracking-wide">
                    DOCUMENT NOT REGISTERED
                  </h3>
                  <p className="text-xs text-amber-300/80">
                    No matching cryptographic record found on the smart contract for this hash. The document may be forged or not yet issued.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Detailed Metadata Grid */}
          {verificationResult.exists && (
            <div className="mt-8 space-y-6">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-dark-700 pb-2">
                Verified Document Metadata
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Document Title */}
                <div className="bg-dark-900/80 p-4 rounded-xl border border-dark-700/60">
                  <div className="flex items-center space-x-2 text-xs text-slate-400 mb-1">
                    <FileText className="w-3.5 h-3.5 text-teal-400" />
                    <span>Document Title</span>
                  </div>
                  <p className="text-base font-semibold text-white">
                    {verificationResult.docTitle}
                  </p>
                </div>

                {/* Recipient / Holder */}
                <div className="bg-dark-900/80 p-4 rounded-xl border border-dark-700/60">
                  <div className="flex items-center space-x-2 text-xs text-slate-400 mb-1">
                    <User className="w-3.5 h-3.5 text-teal-400" />
                    <span>Recipient / Holder</span>
                  </div>
                  <p className="text-base font-semibold text-white">
                    {verificationResult.holderName}
                  </p>
                </div>

                {/* Category */}
                <div className="bg-dark-900/80 p-4 rounded-xl border border-dark-700/60">
                  <div className="flex items-center space-x-2 text-xs text-slate-400 mb-1">
                    <Tag className="w-3.5 h-3.5 text-teal-400" />
                    <span>Category</span>
                  </div>
                  <div>
                    <span className={`inline-block px-2.5 py-1 rounded-lg text-xs font-semibold border ${categoryStyle?.badge || 'bg-slate-800 text-slate-300'}`}>
                      {verificationResult.category}
                    </span>
                  </div>
                </div>

                {/* Issuance Date */}
                <div className="bg-dark-900/80 p-4 rounded-xl border border-dark-700/60">
                  <div className="flex items-center space-x-2 text-xs text-slate-400 mb-1">
                    <Clock className="w-3.5 h-3.5 text-teal-400" />
                    <span>Issuance Timestamp</span>
                  </div>
                  <p className="text-sm font-semibold text-white">
                    {verificationResult.issueTimestamp?.toLocaleString()}
                  </p>
                  <p className="text-xs text-slate-500 font-mono">
                    UNIX: {Math.floor(verificationResult.issueTimestamp?.getTime() / 1000)}
                  </p>
                </div>
              </div>

              {/* Issuer Authority & Etherscan Link */}
              <div className="bg-dark-900/80 p-4 rounded-xl border border-dark-700/60">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400 font-medium">Issuing Authority Wallet</span>
                  {explorerUrl && (
                    <a
                      href={`${explorerUrl}/address/${verificationResult.issuer}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-teal-400 hover:text-teal-300 flex items-center space-x-1"
                    >
                      <span>View on Etherscan</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <p className="text-xs sm:text-sm font-mono text-teal-300 mt-1 break-all">
                  {verificationResult.issuer}
                </p>
              </div>

              {/* Document Hash Display with Copy */}
              <div className="bg-dark-900/80 p-4 rounded-xl border border-dark-700/60 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <span className="text-xs text-slate-400 block mb-1">Cryptographic Fingerprint (bytes32)</span>
                  <p className="text-xs font-mono text-slate-300 truncate">
                    {verificationResult.hash}
                  </p>
                </div>
                <button
                  onClick={copyHashToClipboard}
                  className="px-3 py-1.5 rounded-lg bg-dark-800 hover:bg-dark-700 text-slate-300 text-xs font-mono flex items-center space-x-1.5 flex-shrink-0 border border-dark-600 transition-colors"
                >
                  {copiedHash ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-teal-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
