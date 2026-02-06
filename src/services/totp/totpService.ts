import AsyncStorage from '@react-native-async-storage/async-storage';
import { env } from '../../config/env';

const getToken = async () => AsyncStorage.getItem('auth_token');

export const totpService = {
  async verify(request: { token: string }): Promise<{ success: boolean; message?: string; error?: string }> {
    const token = await getToken();
    if (!token) return { success: false, error: 'Authentication required' };
    try {
      const res = await fetch(`${env.API_BASE_URL}/totp/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(request),
      });
      const json = await res.json();
      return {
        success: res.ok,
        message: json?.message,
        error: json?.error ?? json?.message,
      };
    } catch (e) {
      return { success: false, error: 'Failed to verify OTP' };
    }
  },
};
