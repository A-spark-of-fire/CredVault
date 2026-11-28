import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { CONTRACT_ADDRESS, CONTRACT_ABI, SEPOLIA_RPC_URL, SUPPORTED_NETWORKS } from '../utils/constants';

const Web3Context = createContext(null);

export function Web3Provider({ children }) {
  const [account, setAccount] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [networkName, setNetworkName] = useState('Disconnected');
  const [isConnecting, setIsConnecting] = useState(false);
  const [isAuthorizedIssuer, setIsAuthorizedIssuer] = useState(false);
  const [isContractOwner, setIsContractOwner] = useState(false);
  const [contractOwnerAddress, setContractOwnerAddress] = useState(null);
  const [signer, setSigner] = useState(null);
  const [provider, setProvider] = useState(null);
  const [readOnlyContract, setReadOnlyContract] = useState(null);
  const [writeContract, setWriteContract] = useState(null);
  const [error, setError] = useState(null);

  // Initialize Read-Only Provider & Contract instance (works even without MetaMask!)
  useEffect(() => {
    try {
      let readProvider;
      if (window.ethereum) {
        readProvider = new ethers.BrowserProvider(window.ethereum);
      } else {
        // Fallback to Sepolia public RPC if no injected wallet exists
        readProvider = new ethers.JsonRpcProvider(SEPOLIA_RPC_URL);
      }
      setProvider(readProvider);

      if (CONTRACT_ADDRESS && CONTRACT_ABI.length > 0) {
        const roContract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, readProvider);
        setReadOnlyContract(roContract);

        // Fetch contract owner
        roContract.owner().then((ownerAddr) => {
          setContractOwnerAddress(ownerAddr);
        }).catch((err) => {
          console.warn('Could not fetch contract owner:', err.message);
        });
      }
    } catch (err) {
      console.error('Failed to initialize read-only contract:', err);
    }
  }, []);

  // Check roles whenever account or readOnlyContract changes
  const checkRoles = useCallback(async (userAddress, contractInstance) => {
    if (!userAddress || !contractInstance) {
      setIsAuthorizedIssuer(false);
      setIsContractOwner(false);
      return;
    }

    try {
      const [ownerAddr, isAuth] = await Promise.all([
        contractInstance.owner(),
        contractInstance.authorizedIssuers(userAddress),
      ]);

      const isOwner = ownerAddr.toLowerCase() === userAddress.toLowerCase();
      setIsContractOwner(isOwner);
      setIsAuthorizedIssuer(isOwner || isAuth);
      setContractOwnerAddress(ownerAddr);
    } catch (err) {
      console.warn('Failed to query issuer/owner roles:', err.message);
    }
  }, []);

  // Connect Web3 Wallet (MetaMask, Coinbase Wallet, etc.)
  const connectWallet = async () => {
    if (typeof window.ethereum === 'undefined') {
      alert('MetaMask is not installed. Please install MetaMask to use CredVault.');
      setError('MetaMask is not installed. Please install MetaMask to use CredVault.');
      return false;
    }

    setIsConnecting(true);
    setError(null);

    try {
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      const provider = new ethers.BrowserProvider(window.ethereum);
      const userSigner = await provider.getSigner();
      const userAddress = await userSigner.getAddress();
      const network = await provider.getNetwork();

      const shortAddress = `${userAddress.substring(0, 6)}...${userAddress.substring(userAddress.length - 4)}`;
      const walletBtns = document.querySelectorAll('.btn-top, #connectWalletBtn');
      walletBtns.forEach((btn) => {
        btn.innerText = shortAddress;
        btn.classList.add('connected');
      });

      setAccount(userAddress);
      setSigner(userSigner);
      setProvider(provider);
      const currentChainId = Number(network.chainId);
      setChainId(currentChainId);

      const netInfo = SUPPORTED_NETWORKS[currentChainId];
      setNetworkName(netInfo ? netInfo.name : `Chain ID: ${currentChainId}`);

      if (CONTRACT_ADDRESS && CONTRACT_ABI.length > 0) {
        const writable = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, userSigner);
        setWriteContract(writable);
        const roContract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
        setReadOnlyContract(roContract);
        await checkRoles(userAddress, roContract);
      }

      setIsConnecting(false);
      return true;
    } catch (error) {
      console.error("Wallet connection failed:", error);
      setError(error.message || 'Failed to connect wallet');
      setIsConnecting(false);
      return false;
    }
  };

  const disconnectWallet = () => {
    setAccount(null);
    setSigner(null);
    setWriteContract(null);
    setIsAuthorizedIssuer(false);
    setIsContractOwner(false);
    setNetworkName('Disconnected');
    const walletBtns = document.querySelectorAll('.btn-top, #connectWalletBtn');
    walletBtns.forEach((btn) => {
      btn.innerText = 'CONNECT WALLET';
      btn.classList.remove('connected');
    });
  };

  // Listen to account and chain change events from provider
  useEffect(() => {
    if (!window.ethereum) return;

    const handleAccountsChanged = async (accounts) => {
      if (accounts.length === 0) {
        disconnectWallet();
      } else {
        const newAddress = accounts[0];
        setAccount(newAddress);
        if (window.ethereum) {
          const browserProvider = new ethers.BrowserProvider(window.ethereum);
          const newSigner = await browserProvider.getSigner();
          setSigner(newSigner);
          if (CONTRACT_ADDRESS && CONTRACT_ABI.length > 0) {
            const writable = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, newSigner);
            setWriteContract(writable);
            const roContract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, browserProvider);
            setReadOnlyContract(roContract);
            await checkRoles(newAddress, roContract);
          }
        }
      }
    };

    const handleChainChanged = (newChainIdHex) => {
      const numericChainId = parseInt(newChainIdHex, 16);
      setChainId(numericChainId);
      const netInfo = SUPPORTED_NETWORKS[numericChainId];
      setNetworkName(netInfo ? netInfo.name : `Chain ID: ${numericChainId}`);
      window.location.reload();
    };

    window.ethereum.on('accountsChanged', handleAccountsChanged);
    window.ethereum.on('chainChanged', handleChainChanged);

    return () => {
      if (window.ethereum.removeListener) {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        window.ethereum.removeListener('chainChanged', handleChainChanged);
      }
    };
  }, [checkRoles]);

  return (
    <Web3Context.Provider
      value={{
        account,
        chainId,
        networkName,
        isConnecting,
        isAuthorizedIssuer,
        isContractOwner,
        contractOwnerAddress,
        contractAddress: CONTRACT_ADDRESS,
        signer,
        provider,
        readOnlyContract,
        writeContract,
        error,
        connectWallet,
        disconnectWallet,
        refreshRoles: () => checkRoles(account, readOnlyContract),
      }}
    >
      {children}
    </Web3Context.Provider>
  );
}

export function useWeb3() {
  const context = useContext(Web3Context);
  if (!context) {
    throw new Error('useWeb3 must be used within a Web3Provider');
  }
  return context;
}
