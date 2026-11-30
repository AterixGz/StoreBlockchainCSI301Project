import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import web3Service from "../services/web3Service";

function shortenAddress(address) {
  if (!address) return "";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export default function Navbar({ account, setAccount }) {
  const [balance, setBalance] = useState("");
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const ethereum = typeof window !== "undefined" ? window.ethereum : undefined;
    if (!ethereum) return;

    const handleAccountsChanged = async (accounts) => {
      if (!accounts || accounts.length === 0) {
        setAccount("");
        setBalance("");
        return;
      }

      const nextAccount = accounts[0];
      setAccount(nextAccount);
      try {
        const nextBalance = await web3Service.getWalletBalance(nextAccount);
        setBalance(nextBalance);
      } catch {
        setBalance("");
      }
    };

    const handleChainChanged = async () => {
      if (!account) return;
      try {
        const nextBalance = await web3Service.getWalletBalance(account);
        setBalance(nextBalance);
      } catch {
        setBalance("");
      }
    };

    ethereum.on("accountsChanged", handleAccountsChanged);
    ethereum.on("chainChanged", handleChainChanged);

    return () => {
      ethereum.removeListener("accountsChanged", handleAccountsChanged);
      ethereum.removeListener("chainChanged", handleChainChanged);
    };
  }, [account, setAccount]);

  const handleConnect = async () => {
    setError("");
    setIsConnecting(true);
    try {
      const { address, balance: ethBalance } = await web3Service.connectWallet();
      setAccount(address);
      setBalance(ethBalance);
    } catch (err) {
      setError(err?.message || "Failed to connect wallet");
    } finally {
      setIsConnecting(false);
    }
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive ? "text-gray-950" : "text-gray-500 hover:text-gray-900"
    }`;

  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Link
            to="/"
            className="text-base font-semibold tracking-tight text-gray-950"
          >
            Verity Market
          </Link>

          <nav className="flex items-center gap-6">
            <NavLink to="/" end className={navLinkClass}>
              Storefront
            </NavLink>
            <NavLink to="/create" className={navLinkClass}>
              Sell Item
            </NavLink>
            <NavLink to="/dashboard" className={navLinkClass}>
              My Orders
            </NavLink>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {error && (
            <span className="hidden text-xs text-red-600 sm:inline" role="alert">
              {error}
            </span>
          )}

          <button
            type="button"
            onClick={handleConnect}
            disabled={isConnecting}
            className="inline-flex items-center gap-2 rounded-full border border-gray-200/90 bg-white/70 px-4 py-2 text-sm font-medium text-gray-900 shadow-xs transition hover:border-gray-300 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {account ? (
              <>
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span>{shortenAddress(account)}</span>
                {balance !== "" && (
                  <span className="border-l border-gray-200 pl-2 text-xs text-gray-500">
                    {balance} ETH
                  </span>
                )}
              </>
            ) : isConnecting ? (
              "Connecting..."
            ) : (
              "Connect Wallet"
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
