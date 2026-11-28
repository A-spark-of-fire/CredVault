import React, { useState, useRef } from 'react';
import { computeSHA256, computeKeccak256, formatBytes } from '../utils/crypto';
import {
  FileCode2,
  UploadCloud,
  Copy,
  Check,
  Search,
  PlusCircle,
  Cpu,
  ShieldCheck,
  Lock,
} from 'lucide-react';

export default function HashGenerator({ onSendToVerify, onSendToIssue }) {
  const [file, setFile] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [algorithm, setAlgorithm] = useState('SHA-256');
  const [hashResult, setHashResult] = useState(null);
  const [copied, setCopied] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  const processFile = async (selectedFile, algo = algorithm) => {
    if (!selectedFile) return;
    setIsProcessing(true);
    setFile(selectedFile);

    try {
      const startTime = performance.now();
      let res;
      if (algo === 'SHA-256') {
        res = await computeSHA256(selectedFile);
      } else {
        res = await computeKeccak256(selectedFile);
      }
      const endTime = performance.now();

      setHashResult({
        ...res,
        fileName: selectedFile.name,
        fileSize: selectedFile.size,
        fileType: selectedFile.type || 'Unknown document format',
        computationTimeMs: (endTime - startTime).toFixed(2),
      });
    } catch (err) {
      console.error('Hashing error:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0], algorithm);
    }
  };

  const handleFileInput = (e) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0], algorithm);
    }
  };

  const handleAlgoChange = (newAlgo) => {
    setAlgorithm(newAlgo);
    if (file) {
      processFile(file, newAlgo);
    }
  };

  const copyToClipboard = () => {
    if (hashResult) {
      navigator.clipboard.writeText(hashResult.bytes32Hash);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Intro Header */}
      <div className="bg-dark-850 border border-dark-700/80 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-teal-500/5 rounded-full blur-3xl -z-0"></div>
        <div className="relative z-10">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/20 text-teal-400 text-xs font-semibold uppercase tracking-wider mb-3">
            <Lock className="w-3.5 h-3.5" />
            <span>Zero-Knowledge Client-Side Hashing</span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">
            Client-Side Cryptographic Hash Engine
          </h2>
          <p className="mt-2 text-slate-400 text-sm max-w-3xl leading-relaxed">
            Drag and drop any sensitive file (academic degrees, government IDs, clinical trials, business contracts).
            The cryptographic hash is computed completely in-memory inside your browser via the
            <span className="text-teal-400 font-mono"> Web Crypto API</span>.
            <strong className="text-slate-200"> Zero bytes ever leave your device.</strong>
          </p>
        </div>
      </div>

      {/* Algorithm Selector & Dropzone */}
      <div className="bg-dark-850 border border-dark-700/80 rounded-2xl p-6 shadow-xl">
        {/* Toggle Algorithm */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 mb-6 border-b border-dark-700 gap-4">
          <div>
            <label className="text-sm font-semibold text-slate-200 block">
              Cryptographic Algorithm
            </label>
            <p className="text-xs text-slate-400">
              Select standard Web Crypto SHA-256 or native EVM Keccak-256
            </p>
          </div>
          <div className="flex items-center bg-dark-900 p-1 rounded-xl border border-dark-700 self-start sm:self-auto">
            <button
              onClick={() => handleAlgoChange('SHA-256')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold font-mono transition-all ${
                algorithm === 'SHA-256'
                  ? 'bg-teal-500 text-dark-900 shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              SHA-256 (Web Crypto)
            </button>
            <button
              onClick={() => handleAlgoChange('Keccak-256')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold font-mono transition-all ${
                algorithm === 'Keccak-256'
                  ? 'bg-teal-500 text-dark-900 shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Keccak-256 (EVM)
            </button>
          </div>
        </div>

        {/* Dropzone */}
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-8 sm:p-12 text-center cursor-pointer transition-all duration-200 ${
            dragActive
              ? 'border-teal-400 bg-teal-500/10 scale-[1.01]'
              : 'border-dark-600 hover:border-teal-500/50 bg-dark-900/60 hover:bg-dark-900'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            onChange={handleFileInput}
            className="hidden"
          />

          <div className="flex flex-col items-center justify-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 shadow-inner">
              <UploadCloud className="w-8 h-8" />
            </div>
            <div>
              <p className="text-base font-semibold text-white">
                Drag and drop your document here, or <span className="text-teal-400 underline underline-offset-4">browse files</span>
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Supports PDF, DOCX, PNG, JPG, ZIP, JSON, or any file format (Calculated in-memory)
              </p>
            </div>
          </div>
        </div>

        {/* Loading Spinner */}
        {isProcessing && (
          <div className="mt-6 flex items-center justify-center space-x-3 text-teal-400 text-sm font-medium py-4">
            <div className="w-5 h-5 border-2 border-teal-400 border-t-transparent rounded-full animate-spin"></div>
            <span>Computing 256-bit cryptographic digest...</span>
          </div>
        )}

        {/* Hash Output Display */}
        {hashResult && !isProcessing && (
          <div className="mt-6 pt-6 border-t border-dark-700 space-y-4">
            {/* File Info Bar */}
            <div className="flex flex-wrap items-center justify-between text-xs text-slate-400 bg-dark-900/80 px-4 py-3 rounded-xl border border-dark-700/60 gap-2">
              <div className="flex items-center space-x-2 font-mono text-slate-300">
                <FileCode2 className="w-4 h-4 text-teal-400" />
                <span className="font-semibold">{hashResult.fileName}</span>
                <span className="text-slate-500">({formatBytes(hashResult.fileSize)})</span>
              </div>
              <div className="flex items-center space-x-4">
                <span>Algo: <strong className="text-teal-400">{hashResult.algorithm}</strong></span>
                <span>Latency: <strong className="text-emerald-400">{hashResult.computationTimeMs} ms</strong></span>
              </div>
            </div>

            {/* Generated Bytes32 Hash Field */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                <span>On-Chain Document Hash (bytes32 hex format)</span>
                <span className="text-[11px] text-teal-400/80 font-mono">64 hex characters + 0x prefix</span>
              </label>
              <div className="relative flex items-center">
                <input
                  type="text"
                  readOnly
                  value={hashResult.bytes32Hash}
                  className="w-full bg-dark-900 border border-teal-500/30 rounded-xl px-4 py-3.5 pr-28 text-sm font-mono text-teal-300 focus:outline-none focus:border-teal-400 select-all shadow-inner"
                />
                <button
                  onClick={copyToClipboard}
                  className="absolute right-2 px-3.5 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-dark-900 font-semibold text-xs flex items-center space-x-1.5 transition-all shadow-md"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copied!</span>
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

            {/* Action Forwarders */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                onClick={() => onSendToVerify && onSendToVerify(hashResult.bytes32Hash)}
                className="flex-1 flex items-center justify-center space-x-2 px-4 py-3 rounded-xl bg-dark-900 border border-teal-500/40 hover:border-teal-400 text-teal-300 font-semibold text-sm transition-all hover:bg-teal-500/10 shadow-sm"
              >
                <Search className="w-4 h-4 text-teal-400" />
                <span>Verify This Hash On-Chain</span>
              </button>
              <button
                onClick={() => onSendToIssue && onSendToIssue(hashResult.bytes32Hash, hashResult.fileName)}
                className="flex-1 flex items-center justify-center space-x-2 px-4 py-3 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-dark-900 font-bold text-sm transition-all shadow-glow-teal"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Issue This Document</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
