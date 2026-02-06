/**
 * Environment configuration for mobile app
 */
const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  'https://lisar-api-1.onrender.com/api/v1';

const WEB_APP_URL = process.env.EXPO_PUBLIC_WEB_APP_URL || 'https://lisarstake.com';

export const env = {
  API_BASE_URL,
  WEB_APP_URL,
};
