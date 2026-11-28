import React, { useState, useEffect } from 'react';
import { useWeb3 } from '../context/Web3Context';
import { computeSHA256, isValidBytes32, normalizeBytes32 } from '../utils/crypto';
import { CATEGORIES, SUPPORTED_NETWORKS } from '../utils/constants';
import {
  FilePlus,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  ShieldAlert,
  Wallet,
  Sparkles,
  ArrowRight,
} from 'lucide-react';

export default function IssuerPortal({ initialHash, initialDocTitle, onClearInitialHash, onGoToVerify }) {
  const {
    account,
    writeContract,
    readOnlyContract,
    isAuthorizedIssuer,
    chainId,
    connectWallet,
  } = useWeb3();

  const [holderName, setHolderName] = useState('');
  const [docTitle, setDocTitle] = useState('');
  const [category, setCategory] = useState('Academic');
  const [docHash, setDocHash] = useState('');
  const [fileName, setFileName] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [txReceipt, setTxReceipt] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    if (initialHash) {
      setDocHash(initialHash);
      if (initialDocTitle) {
        setDocTitle(initialDocTitle.replace(/\.[^/.]+$/, '')); // remove extension
      }
      if (onClearInitialHash) onClearInitialHash();
    }
  }, [initialHash, initialDocTitle]);

  const handleFileDrop = async (file) => {
    try {
      setFileName(file.name);
      if (!docTitle) {
        setDocTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
      const { bytes32Hash } = await computeSHA256(file);
      setDocHash(bytes32Hash);
      setErrorMessage('');
    } catch (err) {
      setErrorMessage('Failed to read and hash file: ' + err.message);
    }
  };

  const handleIssue = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setTxReceipt(null);

    if (!account) {
      setErrorMessage('Please connect your authorized Web3 wallet first.');
      return;
    }

    if (!isAuthorizedIssuer) {
      setErrorMessage('Connected wallet is not authorized to issue documents on this contract.');
      return;
    }

    if (!holderName.trim()) {
      setErrorMessage('Recipient / Holder Name is required.');
      return;
    }

    if (!docTitle.trim()) {
      setErrorMessage('Document Title is required.');
      return;
    }

    if (!docHash.trim() || !isValidBytes32(docHash)) {
      setErrorMessage('A valid 64-character (bytes32) document hash is required.');
      return;
    }

    const normalizedHash = normalizeBytes32(docHash);

    setIsSubmitting(true);

    try {
      // First check if document already exists
      if (readOnlyContract) {
        const exists = await readOnlyContract.documentExists(normalizedHash);
        if (exists) {
          throw new Error('This document hash has already been issued on-chain. Duplicate issuance is rejected.');
        }
      }

      // Execute on-chain transaction
      const tx = await writeContract.issueDocument(
        normalizedHash,
        holderName.trim(),
        docTitle.trim(),
        category
      );

      console.log('Transaction submitted:', tx.hash);
      const receipt = await tx.wait();
      console.log('Transaction confirmed:', receipt);

      setTxReceipt({
        txHash: tx.hash,
        blockNumber: receipt.blockNumber,
        docHash: normalizedHash,
        holderName,
        docTitle,
      });

      // Clear form fields
      setHolderName('');
      setDocTitle('');
      setDocHash('');
      setFileName('');
    } catch (err) {
      console.error('Issuance transaction error:', err);
      // Clean custom error decoding if possible
      let msg = err.reason || err.message;
      if (err.data && writeContract) {
        try {
          const decoded = writeContract.interface.parseError(err.data);
          if (decoded) msg = `Revert: ${decoded.name}`;
        } catch (_) {}
      }
      if (msg.includes('DocumentAlreadyExists')) {
        msg = 'Document already registered on-chain with this exact cryptographic hash.';
      } else if (msg.includes('CallerNotAuthorizedIssuer')) {
        msg = 'Unauthorized: Only designated issuer wallets or the contract owner may issue documents.';
      }
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentNetwork = chainId ? SUPPORTED_NETWORKS[chainId] : null;
  const explorerUrl = currentNetwork?.explorer || 'https://sepolia.etherscan.io';

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-dark-850 border border-dark-700/80 rounded-2xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-teal-500/5 rounded-full blur-3xl -z-0"></div>
        <div className="relative z-10">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/20 text-teal-400 text-xs font-semibold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Authorized Authority Workspace</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            On-Chain Document Issuance Portal
          </h2>
          <p className="mt-2 text-slate-400 text-sm max-w-3xl leading-relaxed">
            Record tamper-proof credentials directly on Ethereum. Each issued record anchors the document’s
            unique cryptographic fingerprint forever with immutable issuer attribution.
          </p>
        </div>
      </div>

      {/* Role Notice Warning if not connected or unauthorized */}
      {!account ? (
        <div className="bg-dark-850 border border-dark-700 rounded-2xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-teal-500/10 text-teal-400 flex items-center justify-center mx-auto">
            <Wallet className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-white">Wallet Connection Required</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Connect an authorized issuer wallet (e.g. university registrar, HR department, or contract deployer) to issue documents.
          </p>
          <button
            onClick={connectWallet}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-dark-900 font-bold text-xs uppercase tracking-wider shadow-glow-teal transition-all"
          >
            Connect Wallet
          </button>
        </div>
      ) : !isAuthorizedIssuer ? (
        <div className="bg-dark-850 border border-amber-500/30 rounded-2xl p-6 space-y-3">
          <div className="flex items-center space-x-3 text-amber-400">
            <ShieldAlert className="w-6 h-6 flex-shrink-0" />
            <div>
              <h4 className="text-base font-bold text-white">Connected Account Is Not Authorized</h4>
              <p className="text-xs text-amber-300/90 mt-0.5">
                Address <span className="font-mono">{account}</span> does not have the authorized issuer role on CredVault. Contact the contract owner to grant issuance privileges.
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {/* Success Notification Card */}
      {txReceipt && (
        <div className="p-6 rounded-2xl bg-gradient-to-r from-emerald-950/80 to-teal-950/80 border-2 border-emerald-500/40 shadow-glow-emerald space-y-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-lg font-bold text-white">Document Successfully Issued On-Chain!</h4>
                <p className="text-xs text-emerald-300">
                  Transaction included in Block #{txReceipt.blockNumber}
                </p>
              </div>
            </div>
            {onGoToVerify && (
              <button
                onClick={() => onGoToVerify(txReceipt.docHash)}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center space-x-1.5 transition-all border border-emerald-500/30"
              >
                <span>Verify Live</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="bg-dark-900/80 rounded-xl p-4 border border-dark-700/80 space-y-2 text-xs font-mono">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between text-slate-300 gap-1">
              <span className="text-slate-500 font-sans">Transaction Hash:</span>
              <a
                href={`${explorerUrl}/tx/${txReceipt.txHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-teal-400 hover:text-teal-300 truncate max-w-sm flex items-center space-x-1"
              >
                <span>{txReceipt.txHash}</span>
                <ExternalLink className="w-3 h-3 flex-shrink-0" />
              </a>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between text-slate-300 gap-1">
              <span className="text-slate-500 font-sans">Document Hash:</span>
              <span className="text-slate-200 truncate max-w-sm">{txReceipt.docHash}</span>
            </div>
          </div>
        </div>
      )}

      {/* Main Issuance Form */}
      <form onSubmit={handleIssue} className="bg-dark-850 border border-dark-700/80 rounded-2xl p-6 sm:p-8 shadow-xl space-y-6">
        <h3 className="text-base font-bold text-white border-b border-dark-700 pb-3 flex items-center space-x-2">
          <FilePlus className="w-4 h-4 text-teal-400" />
          <span>New Document Registration</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Recipient / Holder Name */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Recipient / Holder Full Name <span className="text-teal-400">*</span>
            </label>
            <input
              type="text"
              required
              value={holderName}
              onChange={(e) => setHolderName(e.target.value)}
              placeholder="e.g. Sourasish Mitra"
              className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-slate-200 focus:outline-none focus:border-teal-500 transition-all placeholder:text-slate-500"
            />
          </div>

          {/* Document Category */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Document Category <span className="text-teal-400">*</span>
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-slate-200 focus:outline-none focus:border-teal-500 transition-all"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat} className="bg-dark-900 text-white">
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Document Title */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Official Document Title <span className="text-teal-400">*</span>
          </label>
          <input
            type="text"
            required
            value={docTitle}
            onChange={(e) => setDocTitle(e.target.value)}
            placeholder="e.g. Master of Science Degree Certificate or Employment Verification Letter"
            className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm text-slate-200 focus:outline-none focus:border-teal-500 transition-all placeholder:text-slate-500"
          />
        </div>

        {/* Document Hash & Drag-and-Drop Auto Hash */}
        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center justify-between">
            <span>Cryptographic Document Hash (bytes32) *</span>
            {fileName && <span className="text-teal-400 text-xs font-normal">Hashed: {fileName}</span>}
          </label>

          <input
            type="text"
            required
            value={docHash}
            onChange={(e) => setDocHash(e.target.value)}
            placeholder="0x... (paste 64-char hash or drop file below)"
            className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm font-mono text-teal-300 focus:outline-none focus:border-teal-500 transition-all placeholder:text-slate-500 placeholder:font-sans"
          />

          {/* Quick file dropper to auto-populate hash */}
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
            className={`border border-dashed rounded-xl p-4 text-center cursor-pointer transition-all ${
              dragActive ? 'border-teal-400 bg-teal-500/10' : 'border-dark-700 hover:border-slate-500 bg-dark-900/40'
            }`}
          >
            <div className="flex items-center justify-center space-x-2 text-xs text-slate-400">
              <UploadCloud className="w-4 h-4 text-teal-400" />
              <span>Or click / drop the physical file here to auto-compute hash client-side</span>
            </div>
          </div>
        </div>

        {/* Error notification */}
        {errorMessage && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Submit Button */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={isSubmitting || !account || !isAuthorizedIssuer}
            className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-dark-900 font-bold text-sm tracking-wide uppercase transition-all shadow-glow-teal flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <div className="w-4 h-4 border-2 border-dark-900 border-t-transparent rounded-full animate-spin"></div>
                <span>Submitting On-Chain Transaction...</span>
              </>
            ) : (
              <>
                <FilePlus className="w-4 h-4" />
                <span>Issue &amp; Store On Blockchain</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
