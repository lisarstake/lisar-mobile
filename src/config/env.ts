/**
 * Environment configuration for mobile app
 */
const getApiBaseUrl = (): string => {
  const isProduction = process.env.EXPO_PUBLIC_ENV === "production";
  const isStaging = process.env.EXPO_PUBLIC_ENV === "staging";

  if (isStaging && process.env.EXPO_PUBLIC_API_BASE_URL_STAGING) {
    return process.env.EXPO_PUBLIC_API_BASE_URL_STAGING;
  }

  if (isProduction && process.env.EXPO_PUBLIC_API_BASE_URL) {
    return process.env.EXPO_PUBLIC_API_BASE_URL;
  }

  // Development fallback
  return process.env.EXPO_PUBLIC_API_BASE_URL_STAGING;
};

const getRampApiBaseUrl = (): string => {
  const isProduction = process.env.EXPO_PUBLIC_ENV === "production";
  const isStaging = process.env.EXPO_PUBLIC_ENV === "staging";

  if (isStaging && process.env.EXPO_PUBLIC_RAMP_API_BASE_URL_STAGING) {
    return process.env.EXPO_PUBLIC_RAMP_API_BASE_URL_STAGING;
  }

  if (isProduction && process.env.EXPO_PUBLIC_RAMP_API_BASE_URL) {
    return process.env.EXPO_PUBLIC_RAMP_API_BASE_URL;
  }

  // Development fallback
  return process.env.EXPO_PUBLIC_RAMP_API_BASE_URL || "";
};

const API_BASE_URL = getApiBaseUrl();
const WEB_APP_URL = process.env.EXPO_PUBLIC_WEB_APP_URL;
const RAMP_API_BASE_URL = getRampApiBaseUrl();
const RAMP_API_KEY = process.env.EXPO_PUBLIC_RAMP_API_KEY;

export const env = {
  API_BASE_URL,
  WEB_APP_URL,
  RAMP_API_BASE_URL,
  RAMP_API_KEY,
};
