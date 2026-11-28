import React, { useState } from 'react';
import { useWeb3 } from '../context/Web3Context';
import { computeSHA256, isValidBytes32, normalizeBytes32 } from '../utils/crypto';
import { SUPPORTED_NETWORKS } from '../utils/constants';
import {
  XCircle,
  AlertOctagon,
  Search,
  ExternalLink,
  ShieldAlert,
  Wallet,
  CheckCircle2,
  UploadCloud,
} from 'lucide-react';

export default function RevocationPanel() {
  const {
    account,
    writeContract,
    readOnlyContract,
    isAuthorizedIssuer,
    chainId,
    connectWallet,
  } = useWeb3();

  const [docHash, setDocHash] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [docMetadata, setDocMetadata] = useState(null);
  const [isRevoking, setIsRevoking] = useState(false);
  const [revocationSuccess, setRevocationSuccess] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);

  // Check document status before allowing revocation
  const checkDocument = async (hashToVerify) => {
    const target = (hashToVerify || docHash).trim();
    if (!target || !isValidBytes32(target)) {
      setErrorMessage('Please provide a valid 64-character (bytes32) document hash.');
      return;
    }

    const normalized = normalizeBytes32(target);
    setDocHash(normalized);
    setErrorMessage('');
    setIsChecking(true);
    setDocMetadata(null);
    setRevocationSuccess(null);

    try {
      const res = await readOnlyContract.verifyDocument(normalized);
      const issueTimestamp = Number(res.issueTimestamp);

      if (issueTimestamp === 0) {
        setErrorMessage('Document not found on-chain. Nothing to revoke.');
        return;
      }

      setDocMetadata({
        hash: normalized,
        holderName: res.holderName,
        docTitle: res.docTitle,
        category: res.category,
        issueTimestamp: new Date(issueTimestamp * 1000),
        issuer: res.issuer,
        isValid: res.isValid,
      });
    } catch (err) {
      setErrorMessage(err.message || 'Error querying document.');
    } finally {
      setIsChecking(false);
    }
  };

  const handleRevoke = async () => {
    if (!writeContract || !docMetadata?.hash) return;

    setIsRevoking(true);
    setErrorMessage('');

    try {
      const tx = await writeContract.revokeDocument(docMetadata.hash);
      console.log('Revoke tx submitted:', tx.hash);
      const receipt = await tx.wait();
      console.log('Revoke tx confirmed:', receipt);

      setRevocationSuccess({
        txHash: tx.hash,
        blockNumber: receipt.blockNumber,
        docHash: docMetadata.hash,
      });

      // Update local state
      setDocMetadata((prev) => prev ? { ...prev, isValid: false } : null);
      setConfirmModalOpen(false);
    } catch (err) {
      console.error('Revocation error:', err);
      let msg = err.reason || err.message;
      if (msg.includes('DocumentAlreadyRevoked')) {
        msg = 'This document has already been revoked.';
      } else if (msg.includes('CallerNotAuthorizedIssuer')) {
        msg = 'Unauthorized: Caller must be an authorized issuer or contract owner.';
      }
      setErrorMessage(msg);
    } finally {
      setIsRevoking(false);
    }
  };

  const currentNetwork = chainId ? SUPPORTED_NETWORKS[chainId] : null;
  const explorerUrl = currentNetwork?.explorer || 'https://sepolia.etherscan.io';

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-dark-850 border border-dark-700/80 rounded-2xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-red-500/5 rounded-full blur-3xl -z-0"></div>
        <div className="relative z-10">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold uppercase tracking-wider mb-3">
            <AlertOctagon className="w-3.5 h-3.5" />
            <span>Permanent On-Chain Invalidation</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Document Revocation Panel
          </h2>
          <p className="mt-2 text-slate-400 text-sm max-w-3xl leading-relaxed">
            Revoke compromised, expired, or rescinded credentials on-chain. Once revoked, public verifiers will immediately be alerted that the document is permanently invalid while preserving the audit trail.
          </p>
        </div>
      </div>

      {/* Auth Guard */}
      {!account ? (
        <div className="bg-dark-850 border border-dark-700 rounded-2xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-red-400 flex items-center justify-center mx-auto">
            <Wallet className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-white">Connect Authorized Wallet</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Only authorized issuers and the contract owner may revoke documents.
          </p>
          <button
            onClick={connectWallet}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-400 hover:to-rose-500 text-white font-bold text-xs uppercase tracking-wider shadow-lg transition-all"
          >
            Connect Wallet
          </button>
        </div>
      ) : !isAuthorizedIssuer ? (
        <div className="bg-dark-850 border border-amber-500/30 rounded-2xl p-6 space-y-2">
          <div className="flex items-center space-x-3 text-amber-400">
            <ShieldAlert className="w-6 h-6 flex-shrink-0" />
            <div>
              <h4 className="text-base font-bold text-white">Restricted Access</h4>
              <p className="text-xs text-amber-300/90">
                Connected address {account} is not an authorized issuer on this contract.
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {/* Success Notification */}
      {revocationSuccess && (
        <div className="p-6 rounded-2xl bg-gradient-to-r from-red-950/80 to-rose-950/80 border-2 border-red-500/40 shadow-glow-red space-y-3">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-xl bg-red-500/20 text-red-400">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-lg font-bold text-white">Document Successfully Revoked!</h4>
              <p className="text-xs text-red-300">
                The document status is now flagged as invalid across all verifiers.
              </p>
            </div>
          </div>
          <div className="text-xs font-mono text-slate-300 pt-2 flex items-center space-x-2">
            <span>Tx:</span>
            <a
              href={`${explorerUrl}/tx/${revocationSuccess.txHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-red-400 hover:text-red-300 underline flex items-center space-x-1"
            >
              <span className="truncate max-w-md">{revocationSuccess.txHash}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      )}

      {/* Hash Input Card */}
      <div className="bg-dark-850 border border-dark-700/80 rounded-2xl p-6 sm:p-8 shadow-xl space-y-4">
        <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block">
          Enter Hash of Document to Revoke
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={docHash}
            onChange={(e) => setDocHash(e.target.value)}
            placeholder="0x... (paste 64-character bytes32 hash)"
            className="flex-1 bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm font-mono text-slate-200 focus:outline-none focus:border-red-500 transition-all placeholder:font-sans placeholder:text-slate-500"
          />
          <button
            onClick={() => checkDocument()}
            disabled={isChecking}
            className="px-6 py-3 rounded-xl bg-dark-800 hover:bg-dark-700 border border-dark-600 text-slate-200 font-semibold text-xs uppercase tracking-wider flex items-center justify-center space-x-2 transition-all disabled:opacity-50"
          >
            {isChecking ? (
              <div className="w-4 h-4 border-2 border-slate-300 border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <Search className="w-4 h-4" />
            )}
            <span>Lookup Status</span>
          </button>
        </div>

        {errorMessage && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
            {errorMessage}
          </div>
        )}

        {/* Document Status Inspection Card before confirming */}
        {docMetadata && (
          <div className="mt-6 pt-6 border-t border-dark-700 space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Document Audit Status
            </h4>

            <div className="bg-dark-900/80 p-5 rounded-xl border border-dark-700/60 space-y-3 text-sm">
              <div className="flex justify-between items-center pb-2 border-b border-dark-800">
                <span className="text-slate-400 text-xs">Current Validity:</span>
                {docMetadata.isValid ? (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    Active &amp; Valid
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-500/20 text-red-300 border border-red-500/30">
                    Already Revoked
                  </span>
                )}
              </div>

              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400">Document Title:</span>
                <span className="text-white font-semibold">{docMetadata.docTitle}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400">Recipient / Holder:</span>
                <span className="text-white font-semibold">{docMetadata.holderName}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400">Category:</span>
                <span className="text-slate-300">{docMetadata.category}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400">Original Issuer:</span>
                <span className="text-teal-400 font-mono">{docMetadata.issuer}</span>
              </div>

              {docMetadata.isValid && isAuthorizedIssuer && (
                <div className="pt-4">
                  <button
                    onClick={() => setConfirmModalOpen(true)}
                    className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-bold text-xs uppercase tracking-wider shadow-lg flex items-center justify-center space-x-2 transition-all"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Proceed to Invalidate Document</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Confirmation Safety Modal */}
      {confirmModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-dark-850 border border-red-500/40 rounded-2xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-6">
            <div className="flex items-center space-x-3 text-red-400">
              <div className="p-3 rounded-2xl bg-red-500/20">
                <AlertOctagon className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Confirm Document Revocation</h3>
                <p className="text-xs text-red-300">This action is permanently recorded on-chain.</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed bg-dark-900 p-4 rounded-xl border border-dark-700">
              You are about to revoke <strong className="text-white">"{docMetadata?.docTitle}"</strong> issued to <strong className="text-white">{docMetadata?.holderName}</strong>. Any party verifying this document will see that it has been revoked.
            </p>

            <div className="flex space-x-3 pt-2">
              <button
                onClick={() => setConfirmModalOpen(false)}
                disabled={isRevoking}
                className="flex-1 py-3 rounded-xl bg-dark-800 hover:bg-dark-700 text-slate-300 font-semibold text-xs uppercase transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleRevoke}
                disabled={isRevoking}
                className="flex-1 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs uppercase shadow-glow-red flex items-center justify-center space-x-2 transition-all"
              >
                {isRevoking ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Revoking...</span>
                  </>
                ) : (
                  <span>Confirm Revocation</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
