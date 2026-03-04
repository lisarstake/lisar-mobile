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
import { walletService } from '../services/wallet/walletService';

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

    const loadStables = async () => {
      if (stablesLoadingRef.current) return;
      stablesLoadingRef.current = true;
      setStablesLoading(true);
      try {
        const [solWalletResult, ethWalletResult] = await Promise.allSettled([
          walletService.getPrimaryWallet('solana'),
          walletService.getPrimaryWallet('ethereum'),
        ]);

        let solStableBalance = 0;
        let evmStableBalance = 0;

        if (
          solWalletResult.status === 'fulfilled' &&
          solWalletResult.value.success &&
          solWalletResult.value.wallet
        ) {
          const solWallet = solWalletResult.value.wallet;
          const balanceResp = await walletService.getSolanaBalance(
            solWallet.wallet_address
          );
          if (balanceResp.success && balanceResp.balances) {
            const { usdc, usdt, ['usd*']: usdStar } = balanceResp.balances;
            const solUsdc = usdc ? parseFloat(usdc.balance || '0') : 0;
            const solUsdt = usdt ? parseFloat(usdt.balance || '0') : 0;
            const solUsdStar = usdStar ? parseFloat(usdStar.balance || '0') : 0;
            solStableBalance = solUsdc + solUsdt + solUsdStar;
          }
        }

        if (
          ethWalletResult.status === 'fulfilled' &&
          ethWalletResult.value.success &&
          ethWalletResult.value.wallet
        ) {
          const ethWallet = ethWalletResult.value.wallet;
          const [usdcResp, usdtResp] = await Promise.all([
            walletService.getBalance(ethWallet.wallet_address, 'USDC', 1),
            walletService.getBalance(ethWallet.wallet_address, 'USDT', 1),
          ]);
          const ethUsdc = usdcResp.success
            ? parseFloat(usdcResp.balance || '0')
            : 0;
          const ethUsdt = usdtResp.success
            ? parseFloat(usdtResp.balance || '0')
            : 0;
          evmStableBalance = ethUsdc + ethUsdt;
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
        const walletResp = await walletService.getPrimaryWallet('ethereum');
        if (!walletResp.success || !walletResp.wallet) {
          setHighyieldBalance(0);
          setBalanceLpt(0);
          return;
        }
        const lptResp = await walletService.getBalance(
          walletResp.wallet.wallet_address,
          'LPT',
          42161
        );
        if (lptResp.success) {
          const num = parseFloat(lptResp.balance || '0') || 0;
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
      if (!state.user?.wallet_address) {
        setUsdcBalance(0);
        return;
      }
      setUsdcLoading(true);
      try {
        const usdcResp = await walletService.getBalance(
          state.user.wallet_address,
          'USDC',
          1
        );
        if (usdcResp.success) {
          setUsdcBalance(parseFloat(usdcResp.balance || '0') || 0);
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
