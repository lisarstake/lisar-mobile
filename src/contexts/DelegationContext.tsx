import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import { useAuth } from './AuthContext';
import { delegationService } from '../services/delegation/delegationService';

export interface DelegationData {
  bondedAmount: string;
  delegate: { id: string; ensName?: string };
  startRound?: string;
  unbondingLocks?: Array<{ unbondingLockId: number; withdrawRound?: string; amount?: string }>;
}

export interface DelegatorTransaction {
  unbondingLockId?: number;
  amount?: string;
  roundsRemaining?: number;
  delegate?: { id: string };
}

export interface DelegatorTransactionsData {
  pendingStakeTransactions?: DelegatorTransaction[];
  completedStakeTransactions?: DelegatorTransaction[];
  currentRound?: string;
}

export interface DelegatorStakeProfile {
  currentStake?: string;
  lifetimeRewards?: string;
  lifetimeUnbonded?: string;
}

interface DelegationContextType {
  userDelegation: DelegationData | null;
  delegatorTransactions: DelegatorTransactionsData | null;
  delegatorStakeProfile: DelegatorStakeProfile | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

const DelegationContext = createContext<DelegationContextType | undefined>(undefined);

export const DelegationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { state } = useAuth();
  const [userDelegation, setUserDelegation] = useState<DelegationData | null>(null);
  const [delegatorTransactions, setDelegatorTransactions] = useState<DelegatorTransactionsData | null>(null);
  const [delegatorStakeProfile, setDelegatorStakeProfile] = useState<DelegatorStakeProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDelegationData = useCallback(async () => {
    if (!state.user?.wallet_address) {
      setUserDelegation(null);
      setDelegatorTransactions(null);
      setDelegatorStakeProfile(null);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const [delegationRes, transactionsRes, stakeProfileRes] = await Promise.all([
        delegationService.getDelegations(state.user.wallet_address),
        delegationService.getDelegatorTransactions(state.user.wallet_address),
        delegationService.getDelegatorStakeProfile(state.user.wallet_address),
      ]);

      if (delegationRes.success && delegationRes.data) {
        setUserDelegation(delegationRes.data as DelegationData);
      } else {
        setUserDelegation(null);
      }

      if (transactionsRes.success && transactionsRes.data) {
        setDelegatorTransactions(transactionsRes.data);
      } else {
        setDelegatorTransactions(null);
      }

      if (stakeProfileRes.success && stakeProfileRes.data) {
        setDelegatorStakeProfile(stakeProfileRes.data);
      } else {
        setDelegatorStakeProfile(null);
      }
    } catch (err) {
      setError('Failed to fetch delegation data');
      setUserDelegation(null);
      setDelegatorTransactions(null);
      setDelegatorStakeProfile(null);
    } finally {
      setIsLoading(false);
    }
  }, [state.user?.wallet_address]);

  useEffect(() => {
    if (state.isAuthenticated && state.user?.wallet_address) {
      fetchDelegationData();
    } else {
      setUserDelegation(null);
      setDelegatorTransactions(null);
      setDelegatorStakeProfile(null);
      setIsLoading(false);
    }
  }, [state.isAuthenticated, state.user?.wallet_address, fetchDelegationData]);

  return (
    <DelegationContext.Provider
      value={{
        userDelegation,
        delegatorTransactions,
        delegatorStakeProfile,
        isLoading,
        error,
        refetch: fetchDelegationData,
      }}
    >
      {children}
    </DelegationContext.Provider>
  );
};

export const useDelegation = (): DelegationContextType => {
  const ctx = useContext(DelegationContext);
  if (!ctx) throw new Error('useDelegation must be used within DelegationProvider');
  return ctx;
};
