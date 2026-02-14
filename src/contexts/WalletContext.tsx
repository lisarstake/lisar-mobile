import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from './AuthContext';
import { env } from '../config/env';

interface WalletContextType {
  stablesBalance: number | null;
  highyieldBalance: number | null;
  balanceLpt: number | null;
  usdcBalance: number | null;
  stablesLoading: boolean;
  highyieldLoading: boolean;
  lptLoading: boolean;
  usdcLoading: boolean;
  isLoading: boolean;
  refetch: () => Promise<void>;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

const getAuthToken = async (): Promise<string | null> => {
  return AsyncStorage.getItem('auth_token');
};

/**
 * Fetches balances to match web AllWalletPage / WalletContext:
 * - Stables: Solana (USDC + USDT + USD*) + Ethereum (USDC + USDT)
 * - High yield: Ethereum wallet LPT balance only (unstaked)
 * Staked LPT is from DelegationContext.delegatorStakeProfile.currentStake.
 */
export const WalletProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const { state } = useAuth();
  const [stablesBalance, setStablesBalance] = useState<number | null>(null);
  const [highyieldBalance, setHighyieldBalance] = useState<number | null>(null);
  const [balanceLpt, setBalanceLpt] = useState<number | null>(null);
  const [usdcBalance, setUsdcBalance] = useState<number | null>(null);
  const [stablesLoading, setStablesLoading] = useState(false);
  const [highyieldLoading, setHighyieldLoading] = useState(false);
  const [lptLoading, setLptLoading] = useState(false);
  const [usdcLoading, setUsdcLoading] = useState(false);
  const stablesLoadingRef = useRef(false);
  const highyieldLoadingRef = useRef(false);

  const fetchBalances = useCallback(async () => {
    if (!state.user?.wallet_address) {
      setStablesBalance(null);
      setHighyieldBalance(null);
      setBalanceLpt(null);
      setUsdcBalance(null);
      return;
    }

    const token = await getAuthToken();
    if (!token) return;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };
    const base = env.API_BASE_URL;

    const loadStables = async () => {
      if (stablesLoadingRef.current) return;
      stablesLoadingRef.current = true;
      setStablesLoading(true);
      try {
        const [solRes, ethRes] = await Promise.allSettled([
          fetch(`${base}/wallet/primary/solana`, { headers }),
          fetch(`${base}/wallet/primary/ethereum`, { headers }),
        ]);

        let solStableBalance = 0;
        let evmStableBalance = 0;

        if (solRes.status === 'fulfilled' && solRes.value.ok) {
          const solData = await solRes.value.json();
          const solWallet = solData?.wallet ?? solData?.data?.wallet;
          const solAddress = solWallet?.wallet_address;
          if (solAddress) {
            const balanceRes = await fetch(
              `${base}/wallet/solana/balance?address=${encodeURIComponent(solAddress)}&token=ALL`,
              { headers }
            );
            if (balanceRes.ok) {
              const balData = await balanceRes.json();
              const balances = balData?.balances ?? balData?.data?.balances ?? {};
              const usdc = balances.usdc ? parseFloat(balances.usdc.balance || '0') : 0;
              const usdt = balances.usdt ? parseFloat(balances.usdt.balance || '0') : 0;
              const usdStar = balances['usd*'] ? parseFloat(balances['usd*'].balance || '0') : 0;
              solStableBalance = usdc + usdt + usdStar;
            }
          }
        }

        if (ethRes.status === 'fulfilled' && ethRes.value.ok) {
          const ethData = await ethRes.value.json();
          const ethWallet = ethData?.wallet ?? ethData?.data?.wallet;
          const ethAddress = ethWallet?.wallet_address;
          if (ethAddress) {
            const [usdcRes, usdtRes] = await Promise.all([
              fetch(`${base}/wallet/balance?walletAddress=${encodeURIComponent(ethAddress)}&token=USDC&chainId=1`, { headers }),
              fetch(`${base}/wallet/balance?walletAddress=${encodeURIComponent(ethAddress)}&token=USDT&chainId=1`, { headers }),
            ]);
            const ethUsdc = usdcRes.ok ? parseFloat((await usdcRes.json())?.balance ?? '0') : 0;
            const ethUsdt = usdtRes.ok ? parseFloat((await usdtRes.json())?.balance ?? '0') : 0;
            evmStableBalance = ethUsdc + ethUsdt;
          }
        }

        setStablesBalance(solStableBalance + evmStableBalance);
      } catch {
        setStablesBalance(0);
      } finally {
        setStablesLoading(false);
        stablesLoadingRef.current = false;
      }
    };

    const loadHighyield = async () => {
      if (highyieldLoadingRef.current) return;
      highyieldLoadingRef.current = true;
      setHighyieldLoading(true);
      try {
        const ethRes = await fetch(`${base}/wallet/primary/ethereum`, { headers });
        if (!ethRes.ok) {
          setHighyieldBalance(0);
          return;
        }
        const ethData = await ethRes.json();
        const ethWallet = ethData?.wallet ?? ethData?.data?.wallet;
        const ethAddress = ethWallet?.wallet_address;
        if (!ethAddress) {
          setHighyieldBalance(0);
          return;
        }
        const lptRes = await fetch(
          `${base}/wallet/balance?walletAddress=${encodeURIComponent(ethAddress)}&token=LPT&chainId=42161`,
          { headers }
        );
        if (lptRes.ok) {
          const lptData = await lptRes.json();
          const bal = lptData?.balance ?? lptData?.data?.balance ?? '0';
          const num = parseFloat(String(bal)) || 0;
          setHighyieldBalance(num);
          setBalanceLpt(num);
        } else {
          setHighyieldBalance(0);
          setBalanceLpt(0);
        }
      } catch {
        setHighyieldBalance(0);
        setBalanceLpt(0);
      } finally {
        setHighyieldLoading(false);
        highyieldLoadingRef.current = false;
      }
    };

    const loadUsdc = async () => {
      setUsdcLoading(true);
      try {
        const usdcRes = await fetch(
          `${base}/wallet/balance?walletAddress=${encodeURIComponent(state.user!.wallet_address)}&token=USDC&chainId=1`,
          { headers }
        );
        if (usdcRes.ok) {
          const data = await usdcRes.json();
          const bal = data?.balance ?? data?.data?.balance ?? '0';
          setUsdcBalance(parseFloat(String(bal)) || 0);
        } else {
          setUsdcBalance(0);
        }
      } catch {
        setUsdcBalance(0);
      } finally {
        setUsdcLoading(false);
      }
    };

    await Promise.all([loadStables(), loadHighyield(), loadUsdc()]);
  }, [state.user?.wallet_address]);

  useEffect(() => {
    if (state.isAuthenticated && state.user) {
      fetchBalances();
    } else {
      setStablesBalance(null);
      setHighyieldBalance(null);
      setBalanceLpt(null);
      setUsdcBalance(null);
    }
  }, [state.isAuthenticated, state.user?.wallet_address, fetchBalances]);

  const isLoading = stablesLoading || highyieldLoading || lptLoading || usdcLoading;

  return (
    <WalletContext.Provider
      value={{
        stablesBalance,
        highyieldBalance,
        balanceLpt,
        usdcBalance,
        stablesLoading,
        highyieldLoading,
        lptLoading,
        usdcLoading,
        isLoading,
        refetch: fetchBalances,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
};

export const useWallet = () => {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('useWallet must be used within WalletProvider');
  return ctx;
};
