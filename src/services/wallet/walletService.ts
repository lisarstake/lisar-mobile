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

  async getSolanaBalance(walletAddress: string): Promise<{
    success: boolean;
    balances?: { usdc?: { balance: string }; usdt?: { balance: string }; 'usd*'?: { balance: string } };
    error?: string;
  }> {
    const token = await getToken();
    if (!token) return { success: false, error: 'No authentication token found' };
    try {
      const res = await fetch(
        `${env.API_BASE_URL}/wallet/solana/balance?address=${encodeURIComponent(walletAddress)}&token=ALL`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const json = await res.json();
      const balances = json?.balances ?? json?.data?.balances;
      return { success: res.ok, balances, error: json?.error };
    } catch (e) {
      return { success: false, error: 'Failed to fetch Solana balance' };
    }
  },

  async getPrimaryWallet(chainType: 'ethereum' | 'solana'): Promise<{
    success: boolean;
    wallet?: { wallet_id: string; wallet_address: string };
    error?: string;
  }> {
    const token = await getToken();
    if (!token) return { success: false, error: 'No authentication token found' };
    try {
      const endpoint = chainType === 'solana' ? '/wallet/primary/solana' : '/wallet/primary/ethereum';
      const res = await fetch(`${env.API_BASE_URL}${endpoint}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      const wallet = json?.wallet ?? json?.data?.wallet ?? json?.data;
      return {
        success: res.ok,
        wallet: wallet ? { wallet_id: wallet.wallet_id, wallet_address: wallet.wallet_address } : undefined,
        error: json?.error,
      };
    } catch (e) {
      return { success: false, error: 'Failed to fetch wallet' };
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
