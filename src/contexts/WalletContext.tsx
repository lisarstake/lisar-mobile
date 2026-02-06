import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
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

    try {
      setStablesLoading(true);
      setHighyieldLoading(true);

      const [perenaRes, delegationRes] = await Promise.allSettled([
        fetch(`${env.API_BASE_URL}/perena/portfolio`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ wallet: state.user.wallet_address }),
        }),
        fetch(
          `${env.API_BASE_URL}/delegation/stake-profile/${state.user.wallet_address}`,
          { headers }
        ),
      ]);

      if (perenaRes.status === 'fulfilled' && perenaRes.value.ok) {
        const data = await perenaRes.value.json();
        const portfolio = data?.data ?? data;
        const total = portfolio?.netValue ?? portfolio?.usdStarBalance ?? portfolio?.totalBalance ?? 0;
        setStablesBalance(Number(total) || 0);
      } else {
        setStablesBalance(0);
      }

      if (delegationRes.status === 'fulfilled' && delegationRes.value.ok) {
        const data = await delegationRes.value.json();
        const profile = data?.data ?? data;
        const stake = profile?.currentStake ?? profile?.totalStake ?? 0;
        setHighyieldBalance(parseFloat(String(stake)) || 0);
      } else {
        setHighyieldBalance(0);
      }

      setLptLoading(true);
      setUsdcLoading(true);
      try {
        const [lptRes, usdcRes] = await Promise.all([
          fetch(
            `${env.API_BASE_URL}/wallet/balance?walletAddress=${state.user.wallet_address}&token=LPT&chainId=42161`,
            { headers }
          ),
          fetch(
            `${env.API_BASE_URL}/wallet/balance?walletAddress=${state.user.wallet_address}&token=USDC&chainId=1`,
            { headers }
          ),
        ]);
        if (lptRes.ok) {
          const lptData = await lptRes.json();
          const bal = lptData?.balance ?? lptData?.data?.balance ?? '0';
          setBalanceLpt(parseFloat(String(bal)) || 0);
        } else {
          setBalanceLpt(0);
        }
        if (usdcRes.ok) {
          const usdcData = await usdcRes.json();
          const bal = usdcData?.balance ?? usdcData?.data?.balance ?? '0';
          setUsdcBalance(parseFloat(String(bal)) || 0);
        } else {
          setUsdcBalance(0);
        }
      } catch {
        setBalanceLpt(0);
        setUsdcBalance(0);
      } finally {
        setLptLoading(false);
        setUsdcLoading(false);
      }
    } catch {
      setStablesBalance(0);
      setHighyieldBalance(0);
      setBalanceLpt(0);
      setUsdcBalance(0);
    } finally {
      setStablesLoading(false);
      setHighyieldLoading(false);
    }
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
