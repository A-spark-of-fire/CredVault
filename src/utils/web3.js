import { ethers } from 'ethers';
import defaultAddressData from '../contracts/contractAddress.json';
import defaultArtifactData from '../contracts/CredVault.json';

// Contract Address & RPC URL Resolution
export const CONTRACT_ADDRESS =
  import.meta.env?.VITE_CONTRACT_ADDRESS ||
  defaultAddressData?.address ||
  '0x5FbDB2315678afecb367f032d93F642f64180aa3';

export const PUBLIC_RPC_URL =
  import.meta.env?.VITE_PUBLIC_RPC_URL ||
  import.meta.env?.VITE_SEPOLIA_RPC_URL ||
  'https://rpc.sepolia.org';

export const CONTRACT_ABI = defaultArtifactData?.abi || [];

/**
 * Returns an Ethers provider:
 * 1. If window.ethereum exists, uses ethers.BrowserProvider.
 * 2. If window.ethereum is undefined (no MetaMask), gracefully falls back
 *    to ethers.JsonRpcProvider using the public RPC endpoint so public visitors
 *    can verify documents without installing MetaMask.
 */
export function getProvider() {
  if (typeof window !== 'undefined' && typeof window.ethereum !== 'undefined') {
    return new ethers.BrowserProvider(window.ethereum);
  }
  return new ethers.JsonRpcProvider(PUBLIC_RPC_URL);
}

/**
 * Returns a read-only instance of the CredVault smart contract.
 * Works universally on any browser with zero wallet extension requirements.
 */
export function getReadOnlyContract() {
  const provider = getProvider();
  return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
}

/**
 * Executes public verifyDocument query on-chain.
 * Can be called freely by anyone without connecting a wallet.
 * @param {string} docHash 32-byte hex hash string
 * @returns {Promise<{ isValid: boolean, holderName: string, docTitle: string, category: string, issueTimestamp: Date | null, issuer: string, exists: boolean }>}
 */
export async function verifyDocumentOnChain(docHash) {
  const contract = getReadOnlyContract();
  const res = await contract.verifyDocument(docHash);
  const timestampNum = Number(res.issueTimestamp);
  const exists = timestampNum > 0;

  return {
    isValid: res.isValid,
    holderName: res.holderName,
    docTitle: res.docTitle,
    category: res.category,
    issueTimestamp: exists ? new Date(timestampNum * 1000) : null,
    issuer: res.issuer,
    exists,
  };
}

/**
 * Asynchronous wallet connector using Ethers v6.
 * Requests account access and updates UI buttons to truncated address.
 */
export async function connectWallet() {
  if (typeof window === 'undefined' || typeof window.ethereum === 'undefined') {
    alert('MetaMask is not installed. Please install MetaMask to issue or revoke credentials on CredVault.');
    return null;
  }

  try {
    const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
    const provider = new ethers.BrowserProvider(window.ethereum);
    const signer = await provider.getSigner();
    const userAddress = await signer.getAddress();

    const shortAddress = `${userAddress.substring(0, 6)}...${userAddress.substring(userAddress.length - 4)}`;
    const walletBtns = document.querySelectorAll('.btn-top, #connectWalletBtn');
    walletBtns.forEach((btn) => {
      btn.innerText = shortAddress;
      btn.classList.add('connected');
    });

    return {
      userAddress,
      signer,
      provider,
      shortAddress,
    };
  } catch (error) {
    console.error('Wallet connection failed:', error);
    return null;
  }
}
