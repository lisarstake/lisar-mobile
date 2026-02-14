/**
 * Environment configuration for mobile app
 */
const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  'https://lisar-api-1.onrender.com/api/v1';

const WEB_APP_URL = process.env.EXPO_PUBLIC_WEB_APP_URL || 'https://lisarstake.com';

const MAPLE_USDC_POOL_ID =
  process.env.EXPO_PUBLIC_MAPLE_USDC_POOL_ID || '0x80ac24aA929eaF5013f6436cdA2a7ba190f5Cc0b';

export const env = {
  API_BASE_URL,
  WEB_APP_URL,
  MAPLE_USDC_POOL_ID,
};
