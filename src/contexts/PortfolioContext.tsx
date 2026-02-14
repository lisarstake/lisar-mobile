import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
  ReactNode,
} from 'react';
import { useDelegation } from './DelegationContext';
import { useOrchestratorsContext } from './OrchestratorContext';
import { useWallet } from './WalletContext';
import { useAuth } from './AuthContext';
import { perenaService } from '../services/perena/perenaService';
import { walletService } from '../services/wallet/walletService';
import { mapleService } from '../services/maple/mapleService';
import { env } from '../config/env';
import { getEarliestUnbondingTime } from '../lib/unbondingTime';
import type { DelegatorTransaction } from './DelegationContext';
import type { OrchestratorItem } from '../services/delegation/delegationService';

export type PortfolioMode = 'staking' | 'savings';

export interface StakeEntry {
  id: string;
  name: string;
  yourStake: number;
  apy: number;
  fee: number;
  isSavings?: boolean;
}

export interface PortfolioSummary {
  totalStake: number;
  currentStake: number;
  lifetimeRewards: number;
  lifetimeUnbonded: number;
  dailyEarnings: number;
  weeklyEarnings: number;
  monthlyEarnings: number;
  averageApy: number;
}

export interface UnbondingInfo {
  pending: { count: number; totalAmount: number; timeRemaining: string | null };
  completed: { count: number; totalAmount: number; validatorId: string | null };
}

export interface PerenaPortfolioData {
  earnings: number;
  usdStarBalance: number;
  netValue: number;
}

interface PortfolioContextValue {
  mode: PortfolioMode;
  setMode: (mode: PortfolioMode) => void;
  summary: PortfolioSummary | null;
  stakeEntries: StakeEntry[];
  unbonding: UnbondingInfo;
  perenaPortfolioData: PerenaPortfolioData | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

const PortfolioContext = createContext<PortfolioContextValue | undefined>(undefined);

interface PortfolioProviderProps {
  children: ReactNode;
}

const PERENA_APY_FALLBACK = 0.149;
const STAKING_APY_FALLBACK = 0.68;

export const PortfolioProvider: React.FC<PortfolioProviderProps> = ({ children }) => {
  const [mode, setMode] = useState<PortfolioMode>('staking');
  const [savingsEntries, setSavingsEntries] = useState<StakeEntry[]>([]);
  const [perenaPortfolioData, setPerenaPortfolioData] = useState<PerenaPortfolioData | null>(null);
  const [savingsLoading, setSavingsLoading] = useState(false);
  const [hasFetchedSavings, setHasFetchedSavings] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { state } = useAuth();
  const { orchestrators } = useOrchestratorsContext();
  const {
    userDelegation,
    delegatorTransactions,
    delegatorStakeProfile,
    isLoading: delegationLoading,
    refetch: refetchDelegation,
  } = useDelegation();
  const {
    stablesBalance,
    refetch: refetchWallet,
  } = useWallet();

  const lptStakeEntries: StakeEntry[] = useMemo(() => {
    const entries: StakeEntry[] = [];
    if (!userDelegation) return entries;

    const bondedAmount = parseFloat(userDelegation.bondedAmount) || 0;
    const delegateId = userDelegation.delegate?.id ?? '';

    const orch = orchestrators.find(
      (o) => (o.address ?? (o as { id?: string }).id) === delegateId
    ) as OrchestratorItem & { ensIdentity?: { name?: string }; ensName?: string } | undefined;

    const name =
      orch?.ensIdentity?.name ?? orch?.ensName ?? userDelegation.delegate?.id ?? 'Unknown';

    let apyVal = 0;
    if (orch?.apy != null) {
      const v = orch.apy;
      apyVal = typeof v === 'string' ? parseFloat(String(v).replace('%', '')) || 0 : Number(v);
    }
    const feeVal = orch?.reward ? parseFloat(String(orch.reward)) / 10000 : 0;

    if (delegateId) {
      entries.push({
        id: delegateId,
        name,
        yourStake: bondedAmount,
        apy: apyVal / 100,
        fee: feeVal,
        isSavings: false,
      });
    }
    return entries;
  }, [userDelegation, orchestrators]);

  const fetchSavingsPositions = useCallback(async () => {
    if (!state.user?.wallet_address) return;

    setSavingsLoading(true);
    setError(null);
    setPerenaPortfolioData(null);

    const entries: StakeEntry[] = [];
    const maplePoolId = env.MAPLE_USDC_POOL_ID;

    try {
      // Maple positions (Ethereum) - match web order
      const ethWalletResp = await walletService.getPrimaryWallet('ethereum');
      if (ethWalletResp.success && ethWalletResp.wallet) {
        const ethAddress = ethWalletResp.wallet.wallet_address;
        const mapleResp = await mapleService.getPositions(ethAddress, maplePoolId);

        if (
          mapleResp.success &&
          mapleResp.data?.hasPositions &&
          mapleResp.data.positions &&
          mapleResp.data.positions.length > 0
        ) {
          const totalAvailable = mapleResp.data.positions.reduce(
            (sum, position) =>
              sum + (parseFloat(position.availableBalance || '0') || 0),
            0
          );
          if (totalAvailable > 0) {
            let mapleApy = 0.065;
            try {
              const apyResp = await mapleService.getPoolApy(maplePoolId);
              if (apyResp.success && apyResp.data?.weeklyApy != null) {
                mapleApy = apyResp.data.weeklyApy / 100;
              }
            } catch {
              // use default
            }
            entries.push({
              id: `maple-${maplePoolId}`,
              name: 'Maple',
              yourStake: totalAvailable,
              apy: mapleApy,
              fee: 0,
              isSavings: true,
            });
          }
        }
      }

      // Perena positions (Solana)
      const solWalletResp = await walletService.getPrimaryWallet('solana');
      if (solWalletResp.success && solWalletResp.wallet) {
        const solAddress = solWalletResp.wallet.wallet_address;

        let perenaBalance = 0;
        const portfolioResp = await perenaService.getPortfolio({ wallet: solAddress });
        if (portfolioResp.success && portfolioResp.data) {
          setPerenaPortfolioData(portfolioResp.data);
          perenaBalance = portfolioResp.data.usdStarBalance ?? 0;
        }

        if (perenaBalance === 0) {
          const balResp = await walletService.getSolanaBalance(solAddress);
          if (balResp.success && balResp.balances?.['usd*']) {
            perenaBalance = parseFloat(balResp.balances['usd*'].balance || '0') || 0;
          }
        }

        if (perenaBalance > 0) {
          entries.push({
            id: 'perena-usd*',
            name: 'Perena',
            yourStake: perenaBalance,
            apy: PERENA_APY_FALLBACK,
            fee: 0,
            isSavings: true,
          });
        }
      }

      setSavingsEntries(entries);
    } catch (err) {
      setError('Failed to fetch savings positions');
      setSavingsEntries([]);
    } finally {
      setSavingsLoading(false);
      setHasFetchedSavings(true);
    }
  }, [state.user?.wallet_address]);

  useEffect(() => {
    if (mode === 'savings' && !hasFetchedSavings) {
      fetchSavingsPositions();
    }
  }, [mode, hasFetchedSavings, fetchSavingsPositions]);

  const stakeEntries = useMemo(
    () => (mode === 'savings' ? savingsEntries : lptStakeEntries),
    [mode, savingsEntries, lptStakeEntries]
  );

  const summary: PortfolioSummary | null = useMemo(() => {
    let totalStake = 0;
    let currentStake = 0;
    let lifetimeRewards = 0;
    let lifetimeUnbonded = 0;
    let dailyEarnings = 0;
    let weeklyEarnings = 0;
    let monthlyEarnings = 0;

    if (mode === 'savings') {
      totalStake = stablesBalance ?? 0;
      currentStake = totalStake;
      lifetimeRewards = perenaPortfolioData?.earnings ?? 0;
      lifetimeUnbonded = 0;
    } else {
      if (delegatorStakeProfile) {
        totalStake = parseFloat(delegatorStakeProfile.currentStake || '0') || 0;
        currentStake = totalStake;
        lifetimeRewards = parseFloat(delegatorStakeProfile.lifetimeRewards || '0') || 0;
        lifetimeUnbonded = parseFloat(delegatorStakeProfile.lifetimeUnbonded || '0') || 0;
      }
      if (userDelegation && orchestrators.length > 0) {
        const bondedAmount = parseFloat(userDelegation.bondedAmount) || 0;
        const delegateId = userDelegation.delegate?.id ?? '';
        const orch = orchestrators.find(
          (o) => (o.address ?? (o as { id?: string }).id) === delegateId
        ) as OrchestratorItem & { apy?: number | string; reward?: string } | undefined;
        let apyPct = 0;
        if (orch?.apy != null) {
          apyPct = typeof orch.apy === 'string' ? parseFloat(String(orch.apy).replace('%', '')) || 0 : Number(orch.apy);
        }
        const feePct = orch?.reward ? parseFloat(String(orch.reward)) / 10000 : 0;
        const feeDec = feePct / 100;
        if (bondedAmount > 0 && apyPct > 0) {
          const grossDaily = (bondedAmount * apyPct) / (100 * 365);
          dailyEarnings = grossDaily * (1 - feeDec);
          weeklyEarnings = dailyEarnings * 7;
          monthlyEarnings = dailyEarnings * 30;
        }
      }
    }

    const averageApy = mode === 'savings' ? PERENA_APY_FALLBACK * 100 : STAKING_APY_FALLBACK * 100;

    return {
      totalStake,
      currentStake,
      lifetimeRewards,
      lifetimeUnbonded,
      dailyEarnings,
      weeklyEarnings,
      monthlyEarnings,
      averageApy,
    };
  }, [
    mode,
    stablesBalance,
    perenaPortfolioData,
    delegatorStakeProfile,
    userDelegation,
    orchestrators,
  ]);

  const unbonding: UnbondingInfo = useMemo(() => {
    if (!delegatorTransactions) {
      return {
        pending: { count: 0, totalAmount: 0, timeRemaining: null },
        completed: { count: 0, totalAmount: 0, validatorId: null },
      };
    }
    const pending = delegatorTransactions.pendingStakeTransactions ?? [];
    const completed = delegatorTransactions.completedStakeTransactions ?? [];

    const pendingTotal = pending.reduce(
      (sum, tx) => sum + (parseFloat(tx.amount || '0') || 0),
      0
    );
    const completedTotal = completed.reduce(
      (sum, tx) => sum + (parseFloat(tx.amount || '0') || 0),
      0
    );
    const earliestTime = getEarliestUnbondingTime(pending as DelegatorTransaction[]);
    const latestCompleted = completed.length > 0 ? completed[completed.length - 1] : null;
    const validatorId = (latestCompleted as { delegate?: { id?: string } })?.delegate?.id ?? null;

    return {
      pending: { count: pending.length, totalAmount: pendingTotal, timeRemaining: earliestTime },
      completed: { count: completed.length, totalAmount: completedTotal, validatorId },
    };
  }, [delegatorTransactions]);

  const isLoading = useMemo(() => {
    if (mode === 'savings') return savingsLoading;
    return delegationLoading && !userDelegation && !delegatorStakeProfile;
  }, [mode, savingsLoading, delegationLoading, userDelegation, delegatorStakeProfile]);

  const refetch = useCallback(async () => {
    if (mode === 'savings') {
      setHasFetchedSavings(false);
      await refetchWallet();
      await fetchSavingsPositions();
    } else {
      await refetchDelegation();
    }
  }, [mode, refetchWallet, refetchDelegation, fetchSavingsPositions]);

  const value = useMemo<PortfolioContextValue>(
    () => ({
      mode,
      setMode,
      summary,
      stakeEntries,
      unbonding,
      perenaPortfolioData,
      isLoading,
      error,
      refetch,
    }),
    [mode, summary, stakeEntries, unbonding, perenaPortfolioData, isLoading, error, refetch]
  );

  return (
    <PortfolioContext.Provider value={value}>
      {children}
    </PortfolioContext.Provider>
  );
};

export const usePortfolio = (): PortfolioContextValue => {
  const ctx = useContext(PortfolioContext);
  if (!ctx) throw new Error('usePortfolio must be used within PortfolioProvider');
  return ctx;
};
