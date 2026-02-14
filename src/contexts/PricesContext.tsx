import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  ReactNode,
} from 'react';
import { useAuth } from './AuthContext';

export interface PriceData {
  sol: number;
  lpt: number;
  usdc: number;
  ngn: number;
  eur: number;
  gbp: number;
}

const FALLBACK_PRICES: PriceData = {
  sol: 140,
  lpt: 5,
  usdc: 1,
  ngn: 1450,
  eur: 0.85,
  gbp: 0.75,
};

type PricesContextValue = {
  prices: PriceData;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
};

const PricesContext = createContext<PricesContextValue | undefined>(undefined);

/** 30 min – refresh on app load, on login, or every 30 min */
const PRICE_REFRESH_MS = 30 * 60 * 1000;
/** After 429, don't hit API again for 5 min */
const RATE_LIMIT_BACKOFF_MS = 300000;

async function fetchPricesFromAPI(): Promise<PriceData> {
  const [cryptoRes, fiatRes] = await Promise.all([
    fetch(
      'https://api.coingecko.com/api/v3/simple/price?ids=solana,livepeer&vs_currencies=usd'
    ),
    fetch('https://api.exchangerate-api.com/v4/latest/USD'),
  ]);

  if (cryptoRes.status === 429) {
    const e = new Error('429');
    (e as any).status = 429;
    throw e;
  }
  if (!cryptoRes.ok || !fiatRes.ok) throw new Error('Failed to fetch prices');

  const [cryptoData, fiatData] = await Promise.all([
    cryptoRes.json() as Promise<Record<string, { usd?: number }>>,
    fiatRes.json() as Promise<{ rates?: Record<string, number> }>,
  ]);

  const ngnRate = (fiatData.rates?.NGN || FALLBACK_PRICES.ngn) + 100;

  return {
    sol: cryptoData.solana?.usd || FALLBACK_PRICES.sol,
    lpt: cryptoData.livepeer?.usd || FALLBACK_PRICES.lpt,
    usdc: 1,
    ngn: ngnRate,
    eur: fiatData.rates?.EUR || FALLBACK_PRICES.eur,
    gbp: fiatData.rates?.GBP || FALLBACK_PRICES.gbp,
  };
}

export const PricesProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [prices, setPrices] = useState<PriceData>(FALLBACK_PRICES);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const rateLimitUntil = useRef<number>(0);
  const prevAuthenticated = useRef<boolean | null>(null);

  const fetchPrices = useCallback(async () => {
    const now = Date.now();
    if (now < rateLimitUntil.current) {
      return;
    }
    try {
      setError(null);
      const data = await fetchPricesFromAPI();
      setPrices(data);
    } catch (err: any) {
      if (err?.status === 429 || (err?.message === '429')) {
        rateLimitUntil.current = Date.now() + RATE_LIMIT_BACKOFF_MS;
      }
      setError(err instanceof Error ? err.message : 'Failed to fetch prices');
      setPrices(FALLBACK_PRICES);
    } finally {
      setLoading(false);
    }
  }, []);

  const { state } = useAuth();

  // Refetch when user logs in (isAuthenticated becomes true)
  useEffect(() => {
    const nowAuth = state.isAuthenticated === true;
    if (prevAuthenticated.current === false && nowAuth) {
      fetchPrices();
    }
    prevAuthenticated.current = nowAuth;
  }, [state.isAuthenticated, fetchPrices]);

  // Initial fetch on app load + interval every 30 min
  useEffect(() => {
    fetchPrices();
    const interval = setInterval(fetchPrices, PRICE_REFRESH_MS);
    return () => clearInterval(interval);
  }, [fetchPrices]);

  const value: PricesContextValue = {
    prices,
    loading,
    error,
    refetch: fetchPrices,
  };

  return (
    <PricesContext.Provider value={value}>{children}</PricesContext.Provider>
  );
};

export const usePricesContext = (): PricesContextValue => {
  const ctx = useContext(PricesContext);
  if (ctx === undefined) {
    throw new Error('usePricesContext must be used within PricesProvider');
  }
  return ctx;
};
