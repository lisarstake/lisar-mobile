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

interface CampaignStatus {
  current_tier?: number;
  enrollment?: Record<string, unknown>;
}

interface CampaignContextType {
  campaignStatus: CampaignStatus | null;
  isLoading: boolean;
  refetch: () => Promise<void>;
}

const CampaignContext = createContext<CampaignContextType | undefined>(
  undefined
);

export const CampaignProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const { state } = useAuth();
  const [campaignStatus, setCampaignStatus] = useState<CampaignStatus | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(false);

  const fetchCampaign = useCallback(async () => {
    if (!state.isAuthenticated) return;

    const token = await AsyncStorage.getItem('auth_token');
    if (!token) return;

    try {
      setIsLoading(true);
      const res = await fetch(`${env.API_BASE_URL}/early-savers/status`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setCampaignStatus(data?.data ?? data);
      } else {
        setCampaignStatus(null);
      }
    } catch {
      setCampaignStatus(null);
    } finally {
      setIsLoading(false);
    }
  }, [state.isAuthenticated]);

  useEffect(() => {
    fetchCampaign();
  }, [fetchCampaign]);

  return (
    <CampaignContext.Provider
      value={{ campaignStatus, isLoading, refetch: fetchCampaign }}
    >
      {children}
    </CampaignContext.Provider>
  );
};

export const useCampaign = () => {
  const ctx = useContext(CampaignContext);
  if (!ctx) throw new Error('useCampaign must be used within CampaignProvider');
  return ctx;
};
