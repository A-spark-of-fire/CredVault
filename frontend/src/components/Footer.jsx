import React from 'react';
import { ShieldCheck, Code, Globe, Award, Database, Cpu } from 'lucide-react';
import { CONTRACT_ADDRESS } from '../utils/constants';

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-dark-700/80 bg-dark-900/95 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
          {/* Col 1: Brand Info */}
          <div className="space-y-3 md:col-span-1">
            <div className="flex items-center space-x-2">
              <ShieldCheck className="w-5 h-5 text-teal-400" />
              <span className="font-bold text-white text-base">CredVault</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Universal On-Chain Document & Certificate Verification System. Cryptographically guaranteed integrity using Ethereum smart contracts.
            </p>
          </div>

          {/* Col 2: Challenge Submission */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-teal-400 flex items-center space-x-1.5">
              <Award className="w-3.5 h-3.5" />
              <span>Auditing Body</span>
            </h4>
            <p className="text-xs text-slate-300 font-medium">
              ACM Web3 Team Smart Contract Challenge
            </p>
            <p className="text-[11px] text-slate-500">
              Open-source decentralized document validation with Zero Database footprint.
            </p>
          </div>

          {/* Col 3: Tech Stack */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-teal-400 flex items-center space-x-1.5">
              <Cpu className="w-3.5 h-3.5" />
              <span>Technology Stack</span>
            </h4>
            <ul className="text-xs text-slate-400 space-y-1">
              <li>• Solidity ^0.8.20 & Hardhat</li>
              <li>• Ethers.js (v6) Provider Architecture</li>
              <li>• Client-side Web Crypto API (SHA-256)</li>
              <li>• React (Vite) + Tailwind CSS</li>
            </ul>
          </div>

          {/* Col 4: Zero-Infra Guarantee */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-teal-400 flex items-center space-x-1.5">
              <Database className="w-3.5 h-3.5" />
              <span>Infra Guarantee</span>
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              <span className="text-emerald-400 font-semibold">100% Serverless & Free:</span> Zero backend databases, zero paid third-party API keys, and zero centralized point of failure.
            </p>
          </div>
        </div>

        {/* Bottom copyright & attribution */}
        <div className="pt-8 border-t border-dark-800 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>© 2026 CredVault. Released under MIT Open Source License.</p>
          <div className="flex items-center space-x-6">
            <span className="hover:text-slate-300 transition-colors">Client-Side SHA-256</span>
            <span className="hover:text-slate-300 transition-colors">Sepolia Testnet</span>
            <span className="hover:text-slate-300 transition-colors">Ethereum EVM</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
