import React from 'react';
import { useWeb3 } from '../context/Web3Context';
import { ShieldCheck, Wallet, LogOut, CheckCircle2, ExternalLink, Copy, Check } from 'lucide-react';
import { SUPPORTED_NETWORKS } from '../utils/constants';

export default function Navbar({ activeTab, setActiveTab }) {
  const {
    account,
    chainId,
    networkName,
    isConnecting,
    isAuthorizedIssuer,
    isContractOwner,
    contractAddress,
    connectWallet,
    disconnectWallet,
  } = useWeb3();

  const [copiedAddr, setCopiedAddr] = React.useState(false);

  const formatAddress = (addr) => {
    if (!addr) return '';
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  const copyContractAddress = () => {
    if (contractAddress) {
      navigator.clipboard.writeText(contractAddress);
      setCopiedAddr(true);
      setTimeout(() => setCopiedAddr(false), 2000);
    }
  };

  const currentNetwork = chainId ? SUPPORTED_NETWORKS[chainId] : null;

  return (
    <header className="sticky top-0 z-50 backdrop-blur-md bg-dark-900/80 border-b border-dark-700/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo & Brand */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('verify')}>
            <div className="relative flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-tr from-teal-500 to-emerald-400 p-0.5 shadow-glow-teal">
              <div className="w-full h-full bg-dark-900 rounded-[10px] flex items-center justify-center">
                <ShieldCheck className="w-6 h-6 text-teal-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-teal-400 via-emerald-400 to-cyan-300 bg-clip-text text-transparent">
                  CredVault
                </span>
                <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-400 border border-teal-500/30">
                  On-Chain v1.0
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Decentralized Document & Certificate Integrity
              </p>
            </div>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center space-x-3 sm:space-x-4">
            {/* Contract Address Pill */}
            {contractAddress && (
              <div
                onClick={copyContractAddress}
                title="Click to copy contract address"
                className="hidden md:flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-dark-800/80 border border-dark-700 hover:border-teal-500/40 text-xs text-slate-300 font-mono transition-colors cursor-pointer"
              >
                <span className="w-2 h-2 rounded-full bg-teal-400"></span>
                <span>Contract: {formatAddress(contractAddress)}</span>
                {copiedAddr ? (
                  <Check className="w-3.5 h-3.5 text-teal-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-slate-400 hover:text-white" />
                )}
              </div>
            )}

            {/* Network Badge */}
            <div className="hidden lg:flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-dark-800 border border-dark-700 text-xs font-medium">
              <span className={`w-2 h-2 rounded-full ${account ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`}></span>
              <span className="text-slate-300">{networkName}</span>
            </div>

            {/* Wallet Connect / Account Info */}
            {account ? (
              <div className="flex items-center space-x-2">
                <div className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-dark-800 border border-teal-500/30 text-xs font-mono text-slate-200 shadow-sm">
                  {isContractOwner && (
                    <span className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 font-sans font-semibold text-[10px] border border-purple-500/30">
                      Owner
                    </span>
                  )}
                  {isAuthorizedIssuer && !isContractOwner && (
                    <span className="px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300 font-sans font-semibold text-[10px] border border-teal-500/30">
                      Issuer
                    </span>
                  )}
                  <span className="text-teal-400 font-semibold">{formatAddress(account)}</span>
                </div>
                <button
                  onClick={disconnectWallet}
                  title="Disconnect Wallet"
                  className="p-2 rounded-xl bg-dark-800 border border-dark-700 hover:border-red-500/40 hover:text-red-400 text-slate-400 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={connectWallet}
                disabled={isConnecting}
                className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-dark-900 font-semibold text-xs tracking-wide uppercase transition-all shadow-glow-teal disabled:opacity-50"
              >
                <Wallet className="w-4 h-4" />
                <span>{isConnecting ? 'Connecting...' : 'Connect Wallet'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
