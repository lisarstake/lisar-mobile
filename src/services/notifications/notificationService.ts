import AsyncStorage from '@react-native-async-storage/async-storage';
import { env } from '../../config/env';

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: string;
  metadata?: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
  updated_at: string;
}

export interface PaginatedNotificationsResponse {
  notifications: Notification[];
  total: number;
  limit: number;
  offset: number;
}

export interface UnreadCountResponse {
  unread_count: number;
}

export interface SystemNotification {
  id: string;
  title: string;
  message: string;
  type: string;
  metadata?: { severity?: 'warning' | 'error' | 'critical' };
  expires_at?: string;
  created_at?: string;
}

const getToken = async () => AsyncStorage.getItem('auth_token');

export const notificationService = {
  async getNotifications(limit = 50, offset = 0): Promise<{
    success: boolean;
    data?: PaginatedNotificationsResponse;
    message?: string;
  }> {
    const token = await getToken();
    if (!token) return { success: false, message: 'Authentication required' };
    try {
      const res = await fetch(
        `${env.API_BASE_URL}/notifications?limit=${limit}&offset=${offset}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const json = await res.json();
      const raw = json?.data ?? json;
      const notifications = raw?.notifications ?? (Array.isArray(raw) ? raw : []);
      const total = raw?.total ?? notifications.length;
      return {
        success: res.ok,
        data: { notifications, total, limit, offset },
      };
    } catch {
      return { success: false, message: 'Failed to fetch notifications' };
    }
  },

  async getUnreadCount(): Promise<{
    success: boolean;
    data?: UnreadCountResponse;
  }> {
    const token = await getToken();
    if (!token) return { success: false };
    try {
      const res = await fetch(`${env.API_BASE_URL}/notifications/unread-count`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      return {
        success: res.ok,
        data: json?.data ?? json,
      };
    } catch {
      return { success: false };
    }
  },

  async markAsRead(id: string): Promise<{ success: boolean }> {
    const token = await getToken();
    if (!token) return { success: false };
    try {
      const res = await fetch(
        `${env.API_BASE_URL}/notifications/${id}/read`,
        {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      return { success: res.ok };
    } catch {
      return { success: false };
    }
  },

  async markAllAsRead(): Promise<{ success: boolean }> {
    const token = await getToken();
    if (!token) return { success: false };
    try {
      const res = await fetch(`${env.API_BASE_URL}/notifications/read-all`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      return { success: res.ok };
    } catch {
      return { success: false };
    }
  },

  async getSystemNotifications(limit = 10): Promise<{
    success: boolean;
    data?: SystemNotification[];
  }> {
    const token = await getToken();
    if (!token) return { success: false };
    try {
      const res = await fetch(
        `${env.API_BASE_URL}/notifications/system?limit=${limit}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const json = await res.json();
      const data = json?.data ?? (Array.isArray(json) ? json : []);
      return { success: res.ok, data: Array.isArray(data) ? data : [] };
    } catch {
      return { success: false };
    }
  },

  async deleteNotification(id: string): Promise<{ success: boolean }> {
    const token = await getToken();
    if (!token) return { success: false };
    try {
      const res = await fetch(`${env.API_BASE_URL}/notifications/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      return { success: res.ok };
    } catch {
      return { success: false };
    }
  },
};
