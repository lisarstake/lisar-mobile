/**
 * Wallet API Service - matches web walletService
 * Centralized wallet operations for balance, send, etc.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { env } from '../../config/env';

const getToken = async () => AsyncStorage.getItem('auth_token');

export interface BalanceResponse {
  success: boolean;
  balance: string;
  error?: string;
}

// Solana balance types - match web apps/web/src/services/wallet/types.ts
export interface SolanaTokenBalance {
  balance: string;
  balanceLamports?: string;
  decimals?: number;
  tokenAccount?: string;
}

export interface SolanaBalances {
  sol?: SolanaTokenBalance;
  usdc?: SolanaTokenBalance;
  usdt?: SolanaTokenBalance;
  'usd*'?: SolanaTokenBalance;
}

export interface SolanaBalanceResponse {
  success: boolean;
  balances?: SolanaBalances;
  error?: string;
}

export const walletService = {
  async getBalance(
    walletAddress: string,
    token: 'ETH' | 'LPT' | 'USDC' | 'USDT',
    chainId?: number
  ): Promise<BalanceResponse> {
    const tokenAuth = await getToken();
    if (!tokenAuth) {
      return { success: false, balance: '0', error: 'No authentication token found' };
    }
    try {
      let finalChainId = chainId;
      if (!finalChainId) {
        if (token === 'LPT' || token === 'ETH') finalChainId = 42161;
        else if (token === 'USDC' || token === 'USDT') finalChainId = 1;
      }
      const url = `${env.API_BASE_URL}/wallet/balance?walletAddress=${walletAddress}&token=${token}${finalChainId ? `&chainId=${finalChainId}` : ''}`;
      const res = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenAuth}`,
        },
      });
      const json = await res.json();
      const bal = json?.balance ?? json?.data?.balance ?? '0';
      return { success: res.ok, balance: String(bal), error: json?.error };
    } catch (e) {
      return { success: false, balance: '0', error: 'Failed to fetch balance' };
    }
  },

  async getSolanaBalance(walletAddress: string): Promise<SolanaBalanceResponse> {
    const token = await getToken();
    if (!token) {
      return { success: false, error: 'Authentication required' };
    }
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      };
      const url = `${env.API_BASE_URL}/wallet/solana/balance?address=${encodeURIComponent(walletAddress)}&token=ALL`;
      const res = await fetch(url, { method: 'GET', headers });
      const json = (await res.json()) || {};
      const balances = json?.balances ?? json?.data?.balances;
      if (!res.ok) {
        return {
          success: false,
          error:
            json?.error ?? json?.message ?? 'Failed to fetch Solana balance',
        };
      }
      return { success: true, balances };
    } catch (e) {
      return {
        success: false,
        error: (e as Error)?.message ?? 'Failed to fetch Solana balance',
      };
    }
  },

  async getWallets(chainType?: 'ethereum' | 'solana'): Promise<{
    success: boolean;
    wallets: Array<{
      wallet_id: string;
      wallet_address: string;
      is_primary: boolean;
      wallet_index: number | null;
      created_at: string;
    }>;
    error?: string;
  }> {
    const token = await getToken();
    if (!token) return { success: false, wallets: [], error: 'No authentication token found' };
    try {
      let url = `${env.API_BASE_URL}/wallet`;
      if (chainType) url += `?chain_type=${chainType}`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      const raw = json?.wallets ?? json?.data?.wallets ?? [];
      const wallets = raw.map((w: Record<string, unknown>) => ({
        wallet_id: w.wallet_id ?? w.walletId,
        wallet_address: w.wallet_address ?? w.walletAddress,
        is_primary: Boolean(w.is_primary ?? w.isPrimary),
        wallet_index: (w.wallet_index ?? w.walletIndex) as number | null,
        created_at: String(w.created_at ?? w.createdAt ?? ''),
      }));
      return { success: res.ok, wallets, error: json?.error };
    } catch (e) {
      return { success: false, wallets: [], error: 'Failed to fetch wallets' };
    }
  },

  async getPrimaryWallet(chainType: 'ethereum' | 'solana'): Promise<{
    success: boolean;
    wallet?: { wallet_id: string; wallet_address: string };
    error?: string;
  }> {
    const result = await this.getWallets(chainType);
    if (!result.success || !result.wallets?.length) {
      return { success: false, error: result.error };
    }
    const wallets = result.wallets;
    if (chainType === 'solana') {
      const index0 = wallets.find((w) => Number(w.wallet_index) === 0);
      if (index0) return { success: true, wallet: { wallet_id: index0.wallet_id, wallet_address: index0.wallet_address } };
      const withIndex = wallets.filter(
        (w) => w.wallet_index != null && !Number.isNaN(Number(w.wallet_index))
      );
      if (withIndex.length === 0) {
        return { success: false, error: 'No Solana wallet with wallet_index' };
      }
      const byIndex = [...withIndex].sort(
        (a, b) => Number(a.wallet_index) - Number(b.wallet_index)
      );
      const wallet = byIndex[0];
      return { success: true, wallet: { wallet_id: wallet.wallet_id, wallet_address: wallet.wallet_address } };
    }
    const primary = wallets.find((w) => w.is_primary);
    if (primary) return { success: true, wallet: { wallet_id: primary.wallet_id, wallet_address: primary.wallet_address } };
    const first = [...wallets].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())[0];
    return { success: true, wallet: { wallet_id: first.wallet_id, wallet_address: first.wallet_address } };
  },

  async createSolanaWallet(params: { make_primary: boolean }): Promise<{
    success: boolean;
    wallet?: { wallet_id: string; wallet_address: string };
    error?: string;
  }> {
    const token = await getToken();
    if (!token) return { success: false, error: 'No authentication token found' };
    try {
      const res = await fetch(`${env.API_BASE_URL}/wallet/solana`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(params),
      });
      const json = await res.json();
      const wallet = json?.wallet ?? json?.data?.wallet;
      if (!res.ok) {
        return { success: false, error: json?.error ?? json?.message ?? 'Failed to create Solana wallet' };
      }
      return { success: true, wallet: wallet ? { wallet_id: wallet.wallet_id ?? wallet.walletId, wallet_address: wallet.wallet_address ?? wallet.walletAddress } : undefined };
    } catch (e) {
      return { success: false, error: (e as Error)?.message ?? 'Failed to create Solana wallet' };
    }
  },

  async sendLpt(params: {
    walletId: string;
    walletAddress: string;
    to: string;
    amount: string;
  }): Promise<{ success: boolean; error?: string }> {
    const tokenAuth = await getToken();
    if (!tokenAuth) return { success: false, error: 'No authentication token found' };
    try {
      const res = await fetch(`${env.API_BASE_URL}/wallet/send-lpt`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenAuth}`,
        },
        body: JSON.stringify(params),
      });
      const json = await res.json();
      return { success: res.ok, error: json?.error ?? json?.message };
    } catch (e) {
      return { success: false, error: 'Failed to send LPT' };
    }
  },

  async approveLpt(params: {
    walletId: string;
    walletAddress: string;
    spender: string;
    amount: string;
  }): Promise<{ success: boolean; error?: string }> {
    const tokenAuth = await getToken();
    if (!tokenAuth) return { success: false, error: 'No authentication token found' };
    try {
      const res = await fetch(`${env.API_BASE_URL}/wallet/approve-lpt`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenAuth}`,
        },
        body: JSON.stringify(params),
      });
      const json = await res.json();
      return { success: res.ok, error: json?.error ?? json?.message };
    } catch (e) {
      return { success: false, error: 'Failed to approve LPT' };
    }
  },

  async sendSolana(params: {
    walletId: string;
    fromAddress: string;
    toAddress: string;
    token: string;
    amount: number;
  }): Promise<{ success: boolean; error?: string }> {
    const tokenAuth = await getToken();
    if (!tokenAuth) return { success: false, error: 'No authentication token found' };
    try {
      const res = await fetch(`${env.API_BASE_URL}/wallet/solana/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenAuth}`,
        },
        body: JSON.stringify(params),
      });
      const json = await res.json();
      return { success: res.ok, error: json?.error ?? json?.message };
    } catch (e) {
      return { success: false, error: 'Failed to send' };
    }
  },

  async sendToken(
    chainId: number,
    token: string,
    params: { walletId: string; walletAddress: string; to: string; amount: string }
  ): Promise<{ success: boolean; error?: string }> {
    const tokenAuth = await getToken();
    if (!tokenAuth) return { success: false, error: 'No authentication token found' };
    try {
      const res = await fetch(`${env.API_BASE_URL}/wallet/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenAuth}`,
        },
        body: JSON.stringify({ chainId, token, ...params }),
      });
      const json = await res.json();
      return { success: res.ok, error: json?.error ?? json?.message };
    } catch (e) {
      return { success: false, error: 'Failed to send token' };
    }
  },

  async exportWallet(walletId: string): Promise<{ success: boolean; privateKey?: string }> {
    const tokenAuth = await getToken();
    if (!tokenAuth) return { success: false };
    try {
      const res = await fetch(`${env.API_BASE_URL}/wallet/${walletId}/export`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${tokenAuth}` },
      });
      const json = await res.json();
      const privateKey = json?.privateKey ?? json?.data?.privateKey ?? '';
      return { success: res.ok, privateKey };
    } catch (e) {
      return { success: false };
    }
  },
};
