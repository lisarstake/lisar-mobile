import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import { delegationService, OrchestratorItem } from '../services/delegation/delegationService';
import { filterOrchestratorsWithoutNames } from '../lib/orchestrators';
import { useAuth } from './AuthContext';

interface OrchestratorContextType {
  orchestrators: OrchestratorItem[];
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

const OrchestratorContext = createContext<OrchestratorContextType | undefined>(undefined);

interface OrchestratorProviderProps {
  children: ReactNode;
}

export const OrchestratorProvider: React.FC<OrchestratorProviderProps> = ({ children }) => {
  const [orchestrators, setOrchestrators] = useState<OrchestratorItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { state } = useAuth();

  const fetchOrchestrators = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await delegationService.getOrchestrators();

      if (response.success && response.data && Array.isArray(response.data)) {
        const filtered = filterOrchestratorsWithoutNames(response.data);
        setOrchestrators(filtered);
      } else {
        setError('Failed to fetch orchestrators');
      }
    } catch {
      setError('An error occurred while fetching orchestrators');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refetch = useCallback(async () => {
    await fetchOrchestrators();
  }, [fetchOrchestrators]);

  useEffect(() => {
    if (state.isAuthenticated && state.user?.wallet_id) {
      fetchOrchestrators();
    } else {
      setOrchestrators([]);
      setIsLoading(false);
    }
  }, [state.isAuthenticated, state.user?.wallet_id, fetchOrchestrators]);

  const value: OrchestratorContextType = {
    orchestrators,
    isLoading,
    error,
    refetch,
  };

  return (
    <OrchestratorContext.Provider value={value}>
      {children}
    </OrchestratorContext.Provider>
  );
};

export const useOrchestratorsContext = (): OrchestratorContextType => {
  const context = useContext(OrchestratorContext);
  if (context === undefined) {
    throw new Error('useOrchestratorsContext must be used within an OrchestratorProvider');
  }
  return context;
};
