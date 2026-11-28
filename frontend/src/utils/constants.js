import defaultAddressData from '../contracts/contractAddress.json';
import defaultArtifactData from '../contracts/CredVault.json';

// Contract Address fallback resolution
export const CONTRACT_ADDRESS =
  import.meta.env.VITE_CONTRACT_ADDRESS ||
  defaultAddressData.address ||
  '0x5FbDB2315678afecb367f032d93F642f64180aa3';

export const SEPOLIA_RPC_URL =
  import.meta.env.VITE_SEPOLIA_RPC_URL ||
  'https://rpc.sepolia.org';

export const CONTRACT_ABI = defaultArtifactData.abi || [];

export const CATEGORIES = [
  'Academic',
  'Legal',
  'Medical',
  'Identity',
  'General',
];

export const CATEGORY_COLORS = {
  Academic: {
    bg: 'bg-indigo-500/10',
    border: 'border-indigo-500/30',
    text: 'text-indigo-400',
    badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
  },
  Legal: {
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/30',
    text: 'text-amber-400',
    badge: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  },
  Medical: {
    bg: 'bg-rose-500/10',
    border: 'border-rose-500/30',
    text: 'text-rose-400',
    badge: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
  },
  Identity: {
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/30',
    text: 'text-emerald-400',
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  },
  General: {
    bg: 'bg-sky-500/10',
    border: 'border-sky-500/30',
    text: 'text-sky-400',
    badge: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
  },
};

export const SUPPORTED_NETWORKS = {
  11155111: {
    name: 'Sepolia Testnet',
    currency: 'ETH',
    explorer: 'https://sepolia.etherscan.io',
  },
  31337: {
    name: 'Hardhat Localhost',
    currency: 'ETH',
    explorer: '',
  },
  1: {
    name: 'Ethereum Mainnet',
    currency: 'ETH',
    explorer: 'https://etherscan.io',
  },
};
