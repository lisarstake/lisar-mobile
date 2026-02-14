import AsyncStorage from '@react-native-async-storage/async-storage';
import { env } from '../../config/env';

export type TransactionType =
  | 'deposit'
  | 'withdrawal'
  | 'delegation'
  | 'undelegation'
  | 'mint'
  | 'burn';

export interface TransactionData {
  id: string;
  user_id: string;
  transaction_hash: string;
  transaction_type: TransactionType;
  amount: string;
  token_address: string;
  token_symbol: string;
  wallet_address: string;
  wallet_id: string;
  status: 'pending' | 'confirmed' | 'failed';
  source: string;
  svix_id: string;
  created_at: string;
}

const getToken = async () => AsyncStorage.getItem('auth_token');

export const transactionService = {
  async getUserTransactions(userId: string): Promise<{
    success: boolean;
    data?: TransactionData[];
    message?: string;
  }> {
    const token = await getToken();
    if (!token) return { success: false, message: 'Authentication required' };
    try {
      const res = await fetch(
        `${env.API_BASE_URL}/transactions/user/${userId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const json = await res.json();
      const data = json?.data ?? json;
      const arr = Array.isArray(data) ? data : [];
      const sorted = [...arr].sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      return { success: res.ok, data: sorted };
    } catch {
      return { success: false, message: 'Failed to fetch transactions' };
    }
  },

  async getTransactionById(transactionId: string): Promise<{
    success: boolean;
    data?: TransactionData;
    message?: string;
  }> {
    const token = await getToken();
    if (!token) return { success: false, message: 'Authentication required' };
    try {
      const res = await fetch(
        `${env.API_BASE_URL}/transactions/${transactionId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const json = await res.json();
      const data = json?.data ?? json;
      return {
        success: res.ok,
        data: data?.id ? data : undefined,
        message: json?.message,
      };
    } catch {
      return { success: false, message: 'Failed to fetch transaction' };
    }
  },
};
