import { useState, useEffect, useCallback } from 'react';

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
  ngn: 1550,
  eur: 0.85,
  gbp: 0.75,
};

export const usePrices = (refreshInterval = 30000) => {
  const [prices, setPrices] = useState<PriceData>(FALLBACK_PRICES);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPrices = useCallback(async () => {
    try {
      setError(null);
      const [cryptoRes, fiatRes] = await Promise.all([
        fetch(
          'https://api.coingecko.com/api/v3/simple/price?ids=solana,livepeer&vs_currencies=usd'
        ),
        fetch('https://api.exchangerate-api.com/v4/latest/USD'),
      ]);

      if (!cryptoRes.ok || !fiatRes.ok) throw new Error('Failed to fetch prices');

      const [cryptoData, fiatData] = await Promise.all([
        cryptoRes.json() as Promise<Record<string, { usd?: number }>>,
        fiatRes.json() as Promise<{ rates?: Record<string, number> }>,
      ]);

      const ngnRate = (fiatData.rates?.NGN || FALLBACK_PRICES.ngn) + 100;

      setPrices({
        sol: cryptoData.solana?.usd || FALLBACK_PRICES.sol,
        lpt: cryptoData.livepeer?.usd || FALLBACK_PRICES.lpt,
        usdc: 1,
        ngn: ngnRate,
        eur: fiatData.rates?.EUR || FALLBACK_PRICES.eur,
        gbp: fiatData.rates?.GBP || FALLBACK_PRICES.gbp,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch prices');
      setPrices(FALLBACK_PRICES);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPrices();
    const interval = setInterval(fetchPrices, refreshInterval);
    return () => clearInterval(interval);
  }, [fetchPrices, refreshInterval]);

  return { prices, loading, error, refetch: fetchPrices };
};

export const getCurrencySymbol = (code: string): string => {
  const map: Record<string, string> = {
    USD: '$',
    NGN: '₦',
    EUR: '€',
    GBP: '£',
  };
  return map[code?.toUpperCase()] || '$';
};
