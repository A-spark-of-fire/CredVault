import React, { useState } from 'react';
import { useWeb3 } from '../context/Web3Context';
import { ethers } from 'ethers';
import {
  ShieldCheck,
  UserPlus,
  UserMinus,
  CheckCircle2,
  AlertTriangle,
  Search,
  ExternalLink,
  Crown,
} from 'lucide-react';
import { SUPPORTED_NETWORKS } from '../utils/constants';

export default function AdminPanel() {
  const {
    account,
    isContractOwner,
    contractOwnerAddress,
    writeContract,
    readOnlyContract,
    chainId,
    refreshRoles,
  } = useWeb3();

  const [targetAddress, setTargetAddress] = useState('');
  const [lookupAddress, setLookupAddress] = useState('');
  const [lookupStatus, setLookupStatus] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isQuerying, setIsQuerying] = useState(false);
  const [actionSuccess, setActionSuccess] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  const handleUpdateStatus = async (status) => {
    setErrorMessage('');
    setActionSuccess(null);

    if (!ethers.isAddress(targetAddress.trim())) {
      setErrorMessage('Please enter a valid Ethereum address (0x...).');
      return;
    }

    if (!isContractOwner) {
      setErrorMessage('Only the smart contract owner can execute setIssuerStatus.');
      return;
    }

    setIsUpdating(true);
    try {
      const tx = await writeContract.setIssuerStatus(targetAddress.trim(), status);
      console.log('setIssuerStatus tx:', tx.hash);
      const receipt = await tx.wait();
      console.log('Confirmed:', receipt);

      setActionSuccess({
        action: status ? 'Authorized' : 'Deauthorized',
        address: targetAddress.trim(),
        txHash: tx.hash,
        blockNumber: receipt.blockNumber,
      });

      setTargetAddress('');
      await refreshRoles();
    } catch (err) {
      console.error('Role update error:', err);
      setErrorMessage(err.reason || err.message || 'Transaction failed');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCheckIssuer = async () => {
    if (!ethers.isAddress(lookupAddress.trim())) {
      setErrorMessage('Please enter a valid address to lookup.');
      return;
    }

    setIsQuerying(true);
    setLookupStatus(null);
    setErrorMessage('');

    try {
      const isAuth = await readOnlyContract.authorizedIssuers(lookupAddress.trim());
      const isOwner = contractOwnerAddress?.toLowerCase() === lookupAddress.trim().toLowerCase();
      setLookupStatus({
        address: lookupAddress.trim(),
        isAuthorized: isAuth || isOwner,
        isOwner,
      });
    } catch (err) {
      setErrorMessage('Lookup failed: ' + err.message);
    } finally {
      setIsQuerying(false);
    }
  };

  const currentNetwork = chainId ? SUPPORTED_NETWORKS[chainId] : null;
  const explorerUrl = currentNetwork?.explorer || 'https://sepolia.etherscan.io';

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-dark-850 border border-dark-700/80 rounded-2xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-purple-500/5 rounded-full blur-3xl -z-0"></div>
        <div className="relative z-10">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xs font-semibold uppercase tracking-wider mb-3">
            <Crown className="w-3.5 h-3.5" />
            <span>Contract Administration</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Issuer Role Management
          </h2>
          <p className="mt-2 text-slate-400 text-sm max-w-3xl leading-relaxed">
            Manage approved institutional issuers on the CredVault smart contract. Only designated authorities may mint and revoke document proofs.
          </p>
        </div>
      </div>

      {/* Contract Owner Card */}
      <div className="bg-dark-850 border border-dark-700/80 rounded-2xl p-6 shadow-xl space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
            Contract Owner Address
          </span>
          {isContractOwner ? (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-500/20 text-purple-300 border border-purple-500/30">
              You are the Owner
            </span>
          ) : (
            <span className="text-xs text-slate-500">Read-Only Mode</span>
          )}
        </div>
        <p className="text-sm font-mono text-purple-300 break-all">
          {contractOwnerAddress || 'Loading contract owner...'}
        </p>
      </div>

      {/* Success Notification */}
      {actionSuccess && (
        <div className="p-6 rounded-2xl bg-gradient-to-r from-emerald-950/80 to-teal-950/80 border-2 border-emerald-500/40 shadow-glow-emerald space-y-2">
          <div className="flex items-center space-x-3 text-emerald-400">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
            <h4 className="text-sm font-bold text-white">
              Successfully {actionSuccess.action} Issuer Address:
            </h4>
          </div>
          <p className="text-xs font-mono text-emerald-300 pl-8">{actionSuccess.address}</p>
          <div className="text-xs text-slate-400 pl-8 pt-1">
            <a
              href={`${explorerUrl}/tx/${actionSuccess.txHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-teal-400 hover:text-teal-300 underline flex items-center space-x-1"
            >
              <span>View On-Chain Tx</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      )}

      {/* Modify Issuer Status (Only available to Owner) */}
      <div className="bg-dark-850 border border-dark-700/80 rounded-2xl p-6 sm:p-8 shadow-xl space-y-6">
        <h3 className="text-base font-bold text-white border-b border-dark-700 pb-3 flex items-center space-x-2">
          <ShieldCheck className="w-4 h-4 text-purple-400" />
          <span>Authorize or Revoke Issuer Permissions</span>
        </h3>

        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block">
            Target Ethereum Address
          </label>
          <input
            type="text"
            value={targetAddress}
            onChange={(e) => setTargetAddress(e.target.value)}
            placeholder="0x..."
            className="w-full bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm font-mono text-slate-200 focus:outline-none focus:border-purple-500 transition-all placeholder:text-slate-500"
          />
        </div>

        {errorMessage && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            onClick={() => handleUpdateStatus(true)}
            disabled={isUpdating || !isContractOwner}
            className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-dark-900 font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-glow-teal"
          >
            <UserPlus className="w-4 h-4" />
            <span>Grant Issuer Authorization</span>
          </button>
          <button
            onClick={() => handleUpdateStatus(false)}
            disabled={isUpdating || !isContractOwner}
            className="flex-1 py-3 px-4 rounded-xl bg-dark-800 hover:bg-dark-700 border border-red-500/40 text-red-400 hover:text-red-300 font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <UserMinus className="w-4 h-4" />
            <span>Revoke Authorization</span>
          </button>
        </div>
      </div>

      {/* Role Lookup Tool */}
      <div className="bg-dark-850 border border-dark-700/80 rounded-2xl p-6 sm:p-8 shadow-xl space-y-4">
        <h3 className="text-base font-bold text-white border-b border-dark-700 pb-3 flex items-center space-x-2">
          <Search className="w-4 h-4 text-teal-400" />
          <span>Query Address Authorization Status</span>
        </h3>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={lookupAddress}
            onChange={(e) => setLookupAddress(e.target.value)}
            placeholder="Check if an address is authorized (0x...)"
            className="flex-1 bg-dark-900 border border-dark-700 rounded-xl px-4 py-3 text-sm font-mono text-slate-200 focus:outline-none focus:border-teal-500 transition-all placeholder:text-slate-500"
          />
          <button
            onClick={handleCheckIssuer}
            disabled={isQuerying}
            className="px-6 py-3 rounded-xl bg-dark-800 hover:bg-dark-700 border border-dark-600 text-slate-200 font-semibold text-xs uppercase tracking-wider transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
          >
            {isQuerying ? (
              <div className="w-4 h-4 border-2 border-slate-300 border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <Search className="w-4 h-4" />
            )}
            <span>Lookup</span>
          </button>
        </div>

        {lookupStatus && (
          <div className="p-4 rounded-xl bg-dark-900 border border-dark-700 flex items-center justify-between text-xs">
            <span className="font-mono text-slate-300">{lookupStatus.address}</span>
            {lookupStatus.isAuthorized ? (
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold">
                ✓ Authorized Issuer {lookupStatus.isOwner && '(Contract Owner)'}
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded-full bg-red-500/20 text-red-300 border border-red-500/30 font-semibold">
                ✗ Not Authorized
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
