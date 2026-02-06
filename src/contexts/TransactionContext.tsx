import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import {
  TransactionData,
  TransactionType,
} from '../services/transactions/transactionService';
import { transactionService } from '../services/transactions/transactionService';
import { useAuth } from './AuthContext';

interface TransactionContextType {
  transactions: TransactionData[];
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  getTransactionsByType: (type: TransactionType) => TransactionData[];
}

const TransactionContext = createContext<TransactionContextType | undefined>(undefined);

interface TransactionProviderProps {
  children: ReactNode;
}

export const TransactionProvider: React.FC<TransactionProviderProps> = ({ children }) => {
  const [transactions, setTransactions] = useState<TransactionData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { state } = useAuth();

  const fetchTransactions = useCallback(async () => {
    if (!state.user?.user_id) {
      setTransactions([]);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const response = await transactionService.getUserTransactions(state.user.user_id);

      if (response.success && response.data) {
        const sorted = [...response.data].sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        setTransactions(sorted);
      } else {
        setError(response.message ?? 'Failed to fetch transactions');
      }
    } catch {
      setError('An error occurred while fetching transactions');
    } finally {
      setIsLoading(false);
    }
  }, [state.user?.user_id]);

  const refetch = useCallback(async () => {
    await fetchTransactions();
  }, [fetchTransactions]);

  const getTransactionsByType = useCallback(
    (type: TransactionType) =>
      transactions.filter((tx) => tx.transaction_type === type),
    [transactions]
  );

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  const value: TransactionContextType = {
    transactions,
    isLoading,
    error,
    refetch,
    getTransactionsByType,
  };

  return (
    <TransactionContext.Provider value={value}>
      {children}
    </TransactionContext.Provider>
  );
};

export const useTransactions = (): TransactionContextType => {
  const context = useContext(TransactionContext);
  if (context === undefined) {
    throw new Error('useTransactions must be used within a TransactionProvider');
  }
  return context;
};
