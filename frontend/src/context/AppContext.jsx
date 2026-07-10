import React, { createContext, useContext, useState, useEffect } from 'react';
import { ethers } from 'ethers';

const AppContext = createContext(null);

// Sepolia Chain ID (Decimal: 11155111, Hex: 0xaa36a7)
const SEPOLIA_CHAIN_ID = '0xaa36a7';

export const AppProvider = ({ children }) => {
  const [token, setToken] = useState(localStorage.getItem('admin_token') || '');
  const [adminUser, setAdminUser] = useState(localStorage.getItem('admin_user') || '');
  const [walletAddress, setWalletAddress] = useState(localStorage.getItem('issuer_wallet') || '');
  const [isConnected, setIsConnected] = useState(false);
  const [networkOk, setNetworkOk] = useState(false);
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);

  // Periksa koneksi wallet saat start
  useEffect(() => {
    if (window.ethereum) {
      const initWeb3 = async () => {
        try {
          const web3Provider = new ethers.BrowserProvider(window.ethereum);
          setProvider(web3Provider);

          const accounts = await web3Provider.listAccounts();
          if (accounts.length > 0) {
            const currentAddress = accounts[0].address;
            setWalletAddress(currentAddress);
            setIsConnected(true);
            const currentSigner = await web3Provider.getSigner();
            setSigner(currentSigner);
            localStorage.setItem('issuer_wallet', currentAddress);
          }

          // Cek network
          const network = await web3Provider.getNetwork();
          const chainIdHex = '0x' + network.chainId.toString(16);
          setNetworkOk(chainIdHex === SEPOLIA_CHAIN_ID);
        } catch (err) {
          console.error("Gagal mendeteksi wallet:", err);
        }
      };
      initWeb3();

      // Setup Listeners
      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', handleChainChanged);
    }
    return () => {
      if (window.ethereum) {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        window.ethereum.removeListener('chainChanged', handleChainChanged);
      }
    };
  }, []);

  const handleAccountsChanged = async (accounts) => {
    if (accounts.length > 0) {
      setWalletAddress(accounts[0]);
      setIsConnected(true);
      localStorage.setItem('issuer_wallet', accounts[0]);
      if (provider) {
        const currentSigner = await provider.getSigner();
        setSigner(currentSigner);
      }
    } else {
      setWalletAddress('');
      setIsConnected(false);
      setSigner(null);
      localStorage.removeItem('issuer_wallet');
    }
  };

  const handleChainChanged = (chainId) => {
    setNetworkOk(chainId === SEPOLIA_CHAIN_ID);
    window.location.reload();
  };

  const connectWallet = async () => {
    if (!window.ethereum) {
      alert("Ekstensi MetaMask tidak ditemukan di browser Anda. Harap pasang terlebih dahulu!");
      return false;
    }

    try {
      const web3Provider = new ethers.BrowserProvider(window.ethereum);
      const accounts = await web3Provider.send("eth_requestAccounts", []);
      
      if (accounts.length > 0) {
        const address = accounts[0];
        setWalletAddress(address);
        setIsConnected(true);
        localStorage.setItem('issuer_wallet', address);
        
        const currentSigner = await web3Provider.getSigner();
        setSigner(currentSigner);

        // Cek Network
        const network = await web3Provider.getNetwork();
        const chainIdHex = '0x' + network.chainId.toString(16);
        
        if (chainIdHex !== SEPOLIA_CHAIN_ID) {
          // Minta ganti ke Sepolia
          try {
            await window.ethereum.request({
              method: 'wallet_switchEthereumChain',
              params: [{ chainId: SEPOLIA_CHAIN_ID }],
            });
            setNetworkOk(true);
          } catch (switchError) {
            // Jika chain Sepolia belum ada di metamask (jarang terjadi)
            if (switchError.code === 4902) {
              try {
                await window.ethereum.request({
                  method: 'wallet_addEthereumChain',
                  params: [{
                    chainId: SEPOLIA_CHAIN_ID,
                    chainName: 'Sepolia Test Network',
                    nativeCurrency: { name: 'Sepolia Ether', symbol: 'ETH', decimals: 18 },
                    rpcUrls: ['https://ethereum-sepolia-rpc.publicnode.com'],
                    blockExplorerUrls: ['https://sepolia.etherscan.io'],
                  }],
                });
                setNetworkOk(true);
              } catch (addError) {
                console.error("Gagal menambahkan jaringan Sepolia:", addError);
              }
            } else {
              console.error("Gagal mengganti jaringan:", switchError);
            }
          }
        } else {
          setNetworkOk(true);
        }
        return true;
      }
      return false;
    } catch (err) {
      console.error("Error connect wallet:", err);
      return false;
    }
  };

  const loginAdmin = (tokenStr, userStr) => {
    setToken(tokenStr);
    setAdminUser(userStr);
    localStorage.setItem('admin_token', tokenStr);
    localStorage.setItem('admin_user', userStr);
  };

  const logoutAdmin = () => {
    setToken('');
    setAdminUser('');
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
  };

  return (
    <AppContext.Provider value={{
      token,
      adminUser,
      walletAddress,
      isConnected,
      networkOk,
      signer,
      provider,
      connectWallet,
      loginAdmin,
      logoutAdmin
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
export const SEPOLIA_CONTRACT_ADDRESS = "0x6AD03Fd6d65C258151E893998c5D2c316C8d633A";
