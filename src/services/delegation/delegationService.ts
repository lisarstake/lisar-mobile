import AsyncStorage from '@react-native-async-storage/async-storage';
import { env } from '../../config/env';

export interface OrchestratorItem {
  address?: string;
  apy?: number | string;
  [key: string]: unknown;
}

interface CalculateYieldRequest {
  amount: number;
  apy: string;
  period?: string;
  includeCurrencyConversion?: boolean;
  currency?: string;
}

interface ProjectionItem {
  period: string;
  projectedReward: number;
  currency?: string;
}

interface CalculateYieldResponse {
  success: boolean;
  data?: { projections?: ProjectionItem[] | Record<string, ProjectionItem> };
}

export const delegationService = {
  async calculateYield(
    request: CalculateYieldRequest
  ): Promise<CalculateYieldResponse> {
    const token = await AsyncStorage.getItem('auth_token');
    if (!token) {
      return { success: false };
    }
    try {
      const res = await fetch(`${env.API_BASE_URL}/delegation/calculate-yield`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          amount: request.amount,
          apy: request.apy,
          period: request.period ?? '',
          includeCurrencyConversion: request.includeCurrencyConversion ?? true,
          currency: request.currency ?? 'USD',
        }),
      });
      const data = await res.json();
      return {
        success: res.ok,
        data: data?.data ?? data,
      };
    } catch {
      return { success: false };
    }
  },

  async stake(request: {
    walletId: string;
    walletAddress: string;
    orchestratorAddress: string;
    amount: string;
  }): Promise<{ success: boolean; data?: { transactionHash: string }; error?: string }> {
    const token = await AsyncStorage.getItem('auth_token');
    if (!token) return { success: false, error: 'Authentication required' };
    try {
      const res = await fetch(`${env.API_BASE_URL}/delegation/stake`, {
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
        data: data?.transactionHash ? { transactionHash: data.transactionHash } : undefined,
        error: json?.error ?? json?.message,
      };
    } catch (e) {
      return { success: false, error: 'Failed to stake' };
    }
  },

  async unbond(request: {
    walletId: string;
    walletAddress: string;
    amount: string;
  }): Promise<{ success: boolean; txHash?: string; error?: string }> {
    const token = await AsyncStorage.getItem('auth_token');
    if (!token) return { success: false, error: 'Authentication required' };
    try {
      const res = await fetch(`${env.API_BASE_URL}/delegation/unbond`, {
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
        txHash: json?.txHash ?? json?.data?.txHash,
        error: json?.error ?? json?.message,
      };
    } catch (e) {
      return { success: false, error: 'Failed to unbond' };
    }
  },

  async withdrawStake(request: {
    walletId: string;
    walletAddress: string;
    unbondingLockId: number;
  }): Promise<{ success: boolean; txHash?: string; message?: string; error?: string }> {
    const token = await AsyncStorage.getItem('auth_token');
    if (!token) return { success: false, error: 'Authentication required' };
    try {
      const res = await fetch(`${env.API_BASE_URL}/delegation/withdraw-stake`, {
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
        txHash: json?.txHash ?? json?.data?.txHash,
        message: json?.message,
        error: json?.error ?? json?.message,
      };
    } catch (e) {
      return { success: false, error: 'Failed to withdraw stake' };
    }
  },

  async getDelegations(delegatorAddress: string): Promise<{
    success: boolean;
    data?: { bondedAmount: string; delegate: { id: string }; startRound?: string; unbondingLocks?: Array<{ unbondingLockId: number; withdrawRound?: string; amount?: string }> };
  }> {
    const token = await AsyncStorage.getItem('auth_token');
    if (!token) return { success: false };
    try {
      const res = await fetch(
        `${env.API_BASE_URL}/delegation/${delegatorAddress}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) return { success: false };
      const json = await res.json();
      const data = json?.data?.data ?? json?.data ?? json;
      return { success: true, data };
    } catch {
      return { success: false };
    }
  },

  async getDelegatorTransactions(delegatorAddress: string): Promise<{
    success: boolean;
    data?: {
      pendingStakeTransactions?: Array<{ delegate?: { id: string }; unbondingLockId?: number; amount?: string; roundsRemaining?: number }>;
      completedStakeTransactions?: Array<{ delegate?: { id: string }; unbondingLockId?: number; amount?: string }>;
      currentRound?: string;
    };
  }> {
    const token = await AsyncStorage.getItem('auth_token');
    if (!token) return { success: false };
    try {
      const res = await fetch(
        `${env.API_BASE_URL}/delegation/${delegatorAddress}/transactions`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) return { success: false };
      const json = await res.json();
      const data = json?.data?.data ?? json?.data ?? json;
      return { success: true, data };
    } catch {
      return { success: false };
    }
  },

  async getDelegatorStakeProfile(delegatorAddress: string): Promise<{
    success: boolean;
    data?: { currentStake?: string; lifetimeRewards?: string; lifetimeUnbonded?: string };
  }> {
    const token = await AsyncStorage.getItem('auth_token');
    if (!token) return { success: false };
    try {
      const res = await fetch(
        `${env.API_BASE_URL}/delegation/stake-profile/${delegatorAddress}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) return { success: false };
      const json = await res.json();
      const data = json?.data ?? json;
      return {
        success: true,
        data: {
          currentStake: data?.currentStake ?? data?.totalStake,
          lifetimeRewards: data?.lifetimeRewards,
          lifetimeUnbonded: data?.lifetimeUnbonded,
        },
      };
    } catch {
      return { success: false };
    }
  },

  async getOrchestrators(): Promise<{
    success: boolean;
    data?: OrchestratorItem[];
  }> {
    const token = await AsyncStorage.getItem('auth_token');
    if (!token) return { success: false };
    try {
      const res = await fetch(
        `${env.API_BASE_URL}/orchestrator?page=1&limit=12&sortBy=apy&sortOrder=desc&active=true`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (!res.ok) return { success: false };
      const json = await res.json();
      const data = json?.data ?? json;
      const arr = Array.isArray(data) ? data : [];
      return { success: true, data: arr };
    } catch {
      return { success: false };
    }
  },

  async rebond(request: {
    delegatorAddress: string;
    unbondingLockId: number;
    newPosPrev: string;
    newPosNext: string;
    walletId: string;
  }): Promise<{ success: boolean; txHash?: string; message?: string; error?: string }> {
    const token = await AsyncStorage.getItem('auth_token');
    if (!token) return { success: false, error: 'Authentication required' };
    try {
      const res = await fetch(`${env.API_BASE_URL}/delegation/rebond`, {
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
        txHash: json?.txHash ?? json?.data?.txHash,
        message: json?.message,
        error: json?.error ?? json?.message,
      };
    } catch (e) {
      return { success: false, error: 'Failed to rebond' };
    }
  },

  async moveStake(request: {
    walletId: string;
    walletAddress: string;
    oldDelegate: string;
    newDelegate: string;
    amount: string;
  }): Promise<{ success: boolean; txHash?: string; message?: string; error?: string }> {
    const token = await AsyncStorage.getItem('auth_token');
    if (!token) return { success: false, error: 'Authentication required' };
    try {
      const res = await fetch(`${env.API_BASE_URL}/delegation/move-stake`, {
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
        txHash: json?.txHash ?? json?.data?.txHash,
        message: json?.message,
        error: json?.error ?? json?.message,
      };
    } catch (e) {
      return { success: false, error: 'Failed to move stake' };
    }
  },

  async getDelegatorRewards(address: string): Promise<{
    success: boolean;
    data?: Array<{ round: string; rewardTokens: string; delegate?: string }>;
  }> {
    const token = await AsyncStorage.getItem('auth_token');
    if (!token) return { success: false };
    try {
      const res = await fetch(
        `${env.API_BASE_URL}/delegation/${address}/rewards`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) return { success: false };
      const json = await res.json();
      const data = json?.data ?? json;
      const rewards = Array.isArray(data) ? data : data?.rewards ?? [];
      return { success: true, data: rewards };
    } catch {
      return { success: false };
    }
  },
};
