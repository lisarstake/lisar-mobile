import { useState, useEffect, useCallback, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../contexts/AuthContext';
import { env } from '../config/env';
import { useDelegation } from '../contexts/DelegationContext';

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
  const { userDelegation } = useDelegation();
  const [perenaApy, setPerenaApy] = useState<number | null>(null);
  const [orchestrators, setOrchestrators] = useState<Array<{ address: string; apy: number | string }>>([]);
  const [apyLoading, setApyLoading] = useState(true);

  const loadApys = useCallback(async () => {
    if (!state.user?.wallet_address) {
      setPerenaApy(null);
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
        setOrchestrators(arr);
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

  const calculatedGrowthApy = useMemo(() => {
    if (!userDelegation?.delegate?.id || orchestrators.length === 0) {
      return null;
    }
    const delegateId = userDelegation.delegate.id;
    const orchestrator = orchestrators.find(
      (orch) => orch.address?.toLowerCase() === delegateId?.toLowerCase()
    );
    if (!orchestrator?.apy) return null;
    const apyValue = orchestrator.apy;
    const parsed =
      typeof apyValue === 'string'
        ? parseFloat(String(apyValue).replace('%', '')) || 0
        : typeof apyValue === 'number'
          ? apyValue
          : 0;
    return parsed / 100;
  }, [userDelegation, orchestrators]);

  return {
    maple: null,
    perena: perenaApy,
    growth: calculatedGrowthApy,
    isLoading: apyLoading,
  };
};

export { FALLBACK_PERENA, FALLBACK_GROWTH };
