/**
 * Maple API Service - matches web mapleService for positions and redeem
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { env } from '../../config/env';

const getToken = async () => AsyncStorage.getItem('auth_token');

export interface MaplePosition {
  id: string;
  availableBalance: string;
  availableBalanceRaw: string;
  redeemableSharesRaw: string;
  [key: string]: unknown;
}

export interface GetPositionsResponse {
  success: boolean;
  data?: {
    walletAddress: string;
    poolId: string;
    positions: MaplePosition[];
    hasPositions: boolean;
    message?: string;
  };
  error?: string;
}

export interface GetPoolApyResponse {
  success: boolean;
  data?: { weeklyApy: number; [key: string]: unknown };
  error?: string;
}

export interface RequestRedeemRequest {
  walletId: string;
  walletAddress: string;
  poolAddress: string;
  shares: string;
}

export const mapleService = {
  async getPositions(
    walletAddress: string,
    poolId: string
  ): Promise<GetPositionsResponse> {
    const token = await getToken();
    if (!token) {
      return {
        success: false,
        data: {
          walletAddress,
          poolId,
          positions: [],
          hasPositions: false,
          message: 'Authentication required',
        },
        error: 'Authentication required',
      };
    }
    try {
      const res = await fetch(
        `${env.API_BASE_URL}/maple/syrup/positions/${encodeURIComponent(walletAddress)}/${encodeURIComponent(poolId)}`,
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        }
      );
      const json = await res.json();
      const data = json?.data ?? json;
      return {
        success: res.ok,
        data: {
          walletAddress,
          poolId,
          positions: data?.positions ?? [],
          hasPositions: !!(data?.hasPositions && data?.positions?.length),
          message: data?.message,
        },
        error: json?.error ?? json?.message,
      };
    } catch (e) {
      return {
        success: false,
        data: {
          walletAddress,
          poolId,
          positions: [],
          hasPositions: false,
          message: 'Failed to fetch positions',
        },
        error: e instanceof Error ? e.message : 'Failed to fetch positions',
      };
    }
  },

  async getPoolApy(poolId: string): Promise<GetPoolApyResponse> {
    try {
      const res = await fetch(
        `${env.API_BASE_URL}/maple/syrup/pools/${encodeURIComponent(poolId)}/apy`,
        { headers: { 'Content-Type': 'application/json' } }
      );
      const json = await res.json();
      const data = json?.data ?? json;
      return {
        success: res.ok,
        data: data ? { weeklyApy: data.weeklyApy ?? 0, ...data } : undefined,
        error: json?.error ?? json?.message,
      };
    } catch (e) {
      return {
        success: false,
        error: e instanceof Error ? e.message : 'Failed to fetch APY',
      };
    }
  },

  async requestRedeem(
    request: RequestRedeemRequest
  ): Promise<{ success: boolean; data?: unknown; error?: string }> {
    const token = await getToken();
    if (!token) {
      return { success: false, error: 'Authentication required' };
    }
    try {
      const res = await fetch(`${env.API_BASE_URL}/maple/syrup/request-redeem`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(request),
      });
      const json = await res.json();
      const data = json?.data ?? json;
      return {
        success: res.ok,
        data,
        error: json?.error ?? json?.message,
      };
    } catch (e) {
      return {
        success: false,
        error: e instanceof Error ? e.message : 'Failed to request redeem',
      };
    }
  },
};
