import { usePricesContext } from '../contexts/PricesContext';

export type { PriceData } from '../contexts/PricesContext';

/**
 * Single source of truth for prices. Reads from PricesProvider so the app
 * makes only one request to CoinGecko per refresh (2 min), avoiding 429
 * and preventing balance from jumping every 30s.
 */
export const usePrices = () => {
  return usePricesContext();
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
