import { useState, useEffect, useCallback } from 'react';
import { perenaService } from '../services/perena/perenaService';

export interface PerenaPortfolioData {
  earnings: number;
  usdStarBalance: number;
  netValue: number;
}

export function usePerenaPortfolio(walletAddress: string | null) {
  const [data, setData] = useState<PerenaPortfolioData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPortfolio = useCallback(async () => {
    if (!walletAddress) {
      setData(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = await perenaService.getPortfolio({ wallet: walletAddress });
      if (result.success && result.data) {
        setData(result.data);
      } else {
        setData(null);
        setError(result.error ?? 'Failed to fetch portfolio');
      }
    } catch (err) {
      setData(null);
      setError(err instanceof Error ? err.message : 'Failed to fetch portfolio');
    } finally {
      setIsLoading(false);
    }
  }, [walletAddress]);

  useEffect(() => {
    fetchPortfolio();
  }, [fetchPortfolio]);

  return { data, isLoading, error, refetch: fetchPortfolio };
}
