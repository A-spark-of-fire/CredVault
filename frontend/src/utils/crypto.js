import { ethers } from 'ethers';

/**
 * Computes SHA-256 hash using the native browser Web Crypto API.
 * Guarantees zero data leaves the client memory.
 * @param {File | ArrayBuffer} fileOrBuffer
 * @returns {Promise<{ hexHash: string, bytes32Hash: string, algorithm: string, byteLength: number }>}
 */
export async function computeSHA256(fileOrBuffer) {
  let arrayBuffer;
  if (fileOrBuffer instanceof File || fileOrBuffer instanceof Blob) {
    arrayBuffer = await fileOrBuffer.arrayBuffer();
  } else if (fileOrBuffer instanceof ArrayBuffer) {
    arrayBuffer = fileOrBuffer;
  } else {
    throw new Error('Unsupported input type for SHA-256 calculation');
  }

  // Native Web Crypto API
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', arrayBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const rawHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  const bytes32Hash = '0x' + rawHex;

  return {
    rawHex,
    bytes32Hash,
    algorithm: 'SHA-256',
    byteLength: arrayBuffer.byteLength,
  };
}

/**
 * Computes Keccak-256 hash using ethers.js.
 * @param {File | ArrayBuffer} fileOrBuffer
 * @returns {Promise<{ hexHash: string, bytes32Hash: string, algorithm: string, byteLength: number }>}
 */
export async function computeKeccak256(fileOrBuffer) {
  let arrayBuffer;
  if (fileOrBuffer instanceof File || fileOrBuffer instanceof Blob) {
    arrayBuffer = await fileOrBuffer.arrayBuffer();
  } else if (fileOrBuffer instanceof ArrayBuffer) {
    arrayBuffer = fileOrBuffer;
  } else {
    throw new Error('Unsupported input type for Keccak-256 calculation');
  }

  const uint8Array = new Uint8Array(arrayBuffer);
  const bytes32Hash = ethers.keccak256(uint8Array);
  const rawHex = bytes32Hash.replace(/^0x/, '');

  return {
    rawHex,
    bytes32Hash,
    algorithm: 'Keccak-256',
    byteLength: arrayBuffer.byteLength,
  };
}

/**
 * Validates whether a given string is a valid bytes32 hex string.
 * @param {string} hash
 * @returns {boolean}
 */
export function isValidBytes32(hash) {
  if (!hash || typeof hash !== 'string') return false;
  const trimmed = hash.trim();
  // Can be with or without 0x prefix, must have 64 hex characters
  return /^0x[0-9a-fA-F]{64}$/.test(trimmed) || /^[0-9a-fA-F]{64}$/.test(trimmed);
}

/**
 * Normalizes any valid 64-char hex string to have the 0x prefix.
 * @param {string} hash
 * @returns {string}
 */
export function normalizeBytes32(hash) {
  if (!hash) return '';
  const trimmed = hash.trim();
  return trimmed.startsWith('0x') ? trimmed.toLowerCase() : ('0x' + trimmed).toLowerCase();
}

/**
 * Formats byte size into human readable string.
 * @param {number} bytes
 * @returns {string}
 */
export function formatBytes(bytes, decimals = 2) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}
