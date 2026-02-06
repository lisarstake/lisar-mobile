import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../contexts/AuthContext';
import { env } from '../config/env';

interface StablesApy {
  maple: number | null;
  perena: number | null;
  growth: number | null;
  isLoading: boolean;
}

/** Fallback APYs */
const FALLBACK_PERENA = 0.14;
const FALLBACK_GROWTH = 0.68;

export const useStablesApy = (): StablesApy => {
  const { state } = useAuth();
  const [perenaApy, setPerenaApy] = useState<number | null>(null);
  const [growthApy, setGrowthApy] = useState<number | null>(null);
  const [apyLoading, setApyLoading] = useState(true);

  const loadApys = useCallback(async () => {
    if (!state.user?.wallet_address) {
      setPerenaApy(null);
      setGrowthApy(null);
      setApyLoading(false);
      return;
    }
    const token = await AsyncStorage.getItem('auth_token');
    if (!token) {
      setApyLoading(false);
      return;
    }
    try {
      setApyLoading(true);
      const [perenaRes, orchRes] = await Promise.allSettled([
        fetch(`${env.API_BASE_URL}/perena/apy`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(
          `${env.API_BASE_URL}/orchestrator?page=1&limit=12&sortBy=apy&sortOrder=desc&active=true`,
          { headers: { Authorization: `Bearer ${token}` } }
        ),
      ]);

      if (perenaRes.status === 'fulfilled' && perenaRes.value.ok) {
        const data = await perenaRes.value.json();
        const apy = data?.data?.apy ?? data?.apy;
        if (typeof apy === 'number') setPerenaApy(apy / 100);
        else if (typeof apy === 'string') setPerenaApy(parseFloat(apy) / 100);
      }

      if (orchRes.status === 'fulfilled' && orchRes.value.ok) {
        const data = await orchRes.value.json();
        const list = data?.data ?? data;
        const arr = Array.isArray(list) ? list : [];
        const top = arr[0];
        const apyVal = top?.apy;
        if (apyVal != null) {
          const parsed =
            typeof apyVal === 'string'
              ? parseFloat(String(apyVal).replace('%', '')) || 0
              : typeof apyVal === 'number'
                ? apyVal
                : 0;
          setGrowthApy(parsed / 100);
        }
      }
    } catch {
      // Keep null
    } finally {
      setApyLoading(false);
    }
  }, [state.user?.wallet_address]);

  useEffect(() => {
    loadApys();
  }, [loadApys]);

  return {
    maple: null,
    perena: perenaApy,
    growth: growthApy,
    isLoading: apyLoading,
  };
};

export { FALLBACK_PERENA, FALLBACK_GROWTH };
