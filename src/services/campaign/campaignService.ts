/**
 * Campaign API Service for React Native
 * Referral code validation and application
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { env } from '../../config/env';

const AUTH_TOKEN_KEY = 'auth_token';

export interface ValidateReferralResponse {
  success: boolean;
  data?: { valid: boolean };
  message?: string;
  error?: string;
}

export interface ApplyReferralResponse {
  success: boolean;
  message?: string;
  data?: { message: string };
  error?: string;
}

// Validate referral code (no auth required)
export async function validateReferralCode(
  code: string
): Promise<ValidateReferralResponse> {
  try {
    const res = await fetch(
      `${env.API_BASE_URL}/referrals/validate/${encodeURIComponent(code)}`
    );
    const data = await res.json();
    if (res.ok) {
      return {
        success: true,
        data: data?.data ?? { valid: data?.valid ?? false },
      };
    }
    return {
      success: false,
      data: { valid: false },
      message: data?.message || 'Invalid referral code',
    };
  } catch {
    return {
      success: false,
      data: { valid: false },
      message: 'Failed to validate code',
    };
  }
}

// Apply referral code (requires auth - user must be logged in)
export async function applyReferralCode(
  code: string
): Promise<ApplyReferralResponse> {
  const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY);
  if (!token) {
    return { success: false, message: 'Not authenticated' };
  }
  try {
    const res = await fetch(`${env.API_BASE_URL}/referrals/apply`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ code }),
    });
    const data = await res.json();
    if (res.ok) {
      return { success: true, data: data?.data ?? { message: data?.message } };
    }
    return {
      success: false,
      message: data?.message || 'Failed to apply referral code',
    };
  } catch {
    return { success: false, message: 'Failed to apply referral code' };
  }
}
