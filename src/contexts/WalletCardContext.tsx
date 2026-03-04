import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useWallet } from './WalletContext';
import { useDelegation } from './DelegationContext';
import { usePrices } from '../hooks/usePrices';
import { useStablesApy } from '../hooks/useStablesApy';
import { usePerenaPortfolio } from '../hooks/usePerenaPortfolio';
import { usePerenaWeeklyYield } from '../hooks/usePerenaWeeklyYield';
import { useAuth } from './AuthContext';

export interface WalletCardData {
  type: 'savings' | 'staking';
  title: string;
  balance: number;
  displayBalanceValue: number;
  projectedInterestUsd: number;
  projectedInterestNgn: number;
  apyPercent: string;
  isLoading: boolean;
}

interface WalletCardContextValue {
  cardData: WalletCardData[];
  displayCurrency: 'USD' | 'NGN';
  setDisplayCurrency: (c: 'USD' | 'NGN') => void;
  showBalance: boolean;
  setShowBalance: (v: boolean) => void;
  displayFiatSymbol: string;
}

const STORAGE_CURRENCY = 'wallet_display_currency';
const STORAGE_SHOW_BALANCE = 'wallet_show_balance';

const WalletCardContext = createContext<WalletCardContextValue | undefined>(undefined);

export const WalletCardProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { state } = useAuth();
  const [displayCurrency, setDisplayCurrency] = useState<'USD' | 'NGN'>('NGN');
  const [showBalance, setShowBalance] = useState(false);

  const {
    stablesBalance,
    highyieldBalance,
    stablesLoading,
    highyieldLoading,
  } = useWallet();
  const { delegatorStakeProfile, isLoading: delegationLoading } = useDelegation();
  const { prices } = usePrices();
  const { perena: perenaApy, growth: growthApy, isLoading: apyLoading } = useStablesApy();
  const { data: perenaPortfolio } = usePerenaPortfolio(state.user?.wallet_address ?? null);
  const { data: perenaWeeklyYield, isLoading: weeklyYieldLoading } = usePerenaWeeklyYield(state.user?.wallet_address ?? null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_CURRENCY).then((saved) => {
      if (saved === 'NGN' || saved === 'USD') setDisplayCurrency(saved);
    });
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_SHOW_BALANCE).then((saved) => {
      if (saved != null) {
        try {
          setShowBalance(JSON.parse(saved));
        } catch {
          // ignore
        }
      }
    });
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(STORAGE_CURRENCY, displayCurrency);
  }, [displayCurrency]);

  useEffect(() => {
    AsyncStorage.setItem(STORAGE_SHOW_BALANCE, JSON.stringify(showBalance));
  }, [showBalance]);

  const savingsBalance = stablesBalance ?? 0;
  const stakingBalance = useMemo(() => {
    return delegatorStakeProfile
      ? parseFloat(delegatorStakeProfile.currentStake || '0')
      : 0;
  }, [delegatorStakeProfile]);

  const cardData = useMemo<WalletCardData[]>(() => {
    const savingsDisplayValue =
      displayCurrency === 'NGN'
        ? savingsBalance * (prices.ngn || 0)
        : savingsBalance;
    const savingsInterestUsd =
      perenaWeeklyYield?.yieldAmount ??
      perenaPortfolio?.earnings ??
      savingsBalance * (perenaApy ?? 0.14) * (7 / 365);
    const savingsInterestNgn = savingsInterestUsd * (prices.ngn || 0);

    const stakingUsdValue = stakingBalance * (prices.lpt || 0);
    const stakingDisplayValue =
      displayCurrency === 'NGN'
        ? stakingUsdValue * (prices.ngn || 0)
        : stakingUsdValue;
    const stakingInterestUsd =
      stakingUsdValue * (growthApy ?? 0.6) * (7 / 365);
    const stakingInterestNgn = stakingInterestUsd * (prices.ngn || 0);

    return [
      {
        type: 'savings',
        title: 'Savings',
        balance: savingsBalance,
        displayBalanceValue: savingsDisplayValue,
        projectedInterestUsd: savingsInterestUsd,
        projectedInterestNgn: savingsInterestNgn,
        apyPercent:
          apyLoading && perenaApy === null
            ? '..'
            : perenaApy
              ? (perenaApy * 100).toFixed(1)
              : '14',
        isLoading: stablesLoading,
      },
      {
        type: 'staking',
        title: 'Growth',
        balance: stakingBalance,
        displayBalanceValue: stakingDisplayValue,
        projectedInterestUsd: stakingInterestUsd,
        projectedInterestNgn: stakingInterestNgn,
        apyPercent: growthApy !== null ? (growthApy * 100).toFixed(1) : '..',
        isLoading: highyieldLoading || delegationLoading,
      },
    ];
  }, [
    savingsBalance,
    stakingBalance,
    displayCurrency,
    prices,
    perenaApy,
    growthApy,
    perenaPortfolio?.earnings,
    perenaWeeklyYield?.yieldAmount,
    apyLoading,
    stablesLoading,
    highyieldLoading,
    delegationLoading,
    weeklyYieldLoading,
  ]);

  const displayFiatSymbol = displayCurrency === 'NGN' ? '₦' : '$';

  const value = useMemo<WalletCardContextValue>(
    () => ({
      cardData,
      displayCurrency,
      setDisplayCurrency,
      showBalance,
      setShowBalance,
      displayFiatSymbol,
    }),
    [cardData, displayCurrency, showBalance, displayFiatSymbol]
  );

  return (
    <WalletCardContext.Provider value={value}>
      {children}
    </WalletCardContext.Provider>
  );
};

export const useWalletCard = (): WalletCardContextValue => {
  const ctx = useContext(WalletCardContext);
  if (!ctx) throw new Error('useWalletCard must be used within WalletCardProvider');
  return ctx;
};
