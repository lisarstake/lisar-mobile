import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
  ReactNode,
} from 'react';
import {
  Notification,
  notificationService,
} from '../services/notifications/notificationService';
import { useAuth } from './AuthContext';

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  total: number;
  isLoading: boolean;
  error: string | null;
  fetchNotifications: (limit?: number, offset?: number) => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  markAllAsRead: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  clearAllNotifications: () => Promise<void>;
  refetch: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

interface NotificationProviderProps {
  children: ReactNode;
}

export const NotificationProvider: React.FC<NotificationProviderProps> = ({ children }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { state } = useAuth();

  const fetchNotifications = useCallback(
    async (limit = 50, offset = 0) => {
      if (!state.isAuthenticated) {
        setNotifications([]);
        setTotal(0);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);

        const response = await notificationService.getNotifications(limit, offset);

        if (response.success && response.data) {
          setNotifications(response.data.notifications ?? []);
          setTotal(response.data.total ?? 0);
        } else {
          setError(response.message ?? 'Failed to fetch notifications');
        }
      } catch (err) {
        setError('Failed to load notifications');
      } finally {
        setIsLoading(false);
      }
    },
    [state.isAuthenticated]
  );

  const fetchUnreadCount = useCallback(async () => {
    if (!state.isAuthenticated) {
      setUnreadCount(0);
      return;
    }

    try {
      const response = await notificationService.getUnreadCount();
      if (response.success && response.data) {
        setUnreadCount(response.data.unread_count ?? 0);
      }
    } catch {
      // Silent fail
    }
  }, [state.isAuthenticated]);

  const markAllAsRead = useCallback(async () => {
    try {
      const response = await notificationService.markAllAsRead();
      if (response.success) {
        setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
        setUnreadCount(0);
        await fetchUnreadCount();
      } else {
        throw new Error('Failed to mark all as read');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to mark all as read');
      throw err;
    }
  }, [fetchUnreadCount]);

  const markAsRead = useCallback(async (id: string) => {
    try {
      const response = await notificationService.markAsRead(id);
      if (response.success) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } else {
        throw new Error('Failed to mark as read');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to mark as read');
      throw err;
    }
  }, []);

  const deleteNotification = useCallback(async (id: string) => {
    try {
      const response = await notificationService.deleteNotification(id);
      if (response.success) {
        const deleted = notifications.find((n) => n.id === id);
        setNotifications((prev) => prev.filter((n) => n.id !== id));
        setTotal((prev) => Math.max(0, prev - 1));
        if (deleted && !deleted.is_read) {
          setUnreadCount((prev) => Math.max(0, prev - 1));
        }
      } else {
        throw new Error('Failed to delete notification');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete');
      throw err;
    }
  }, [notifications]);

  const clearAllNotifications = useCallback(async () => {
    try {
      await Promise.all(
        notifications.map((n) => notificationService.deleteNotification(n.id))
      );
      setNotifications([]);
      setTotal(0);
      setUnreadCount(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clear all');
      throw err;
    }
  }, [notifications]);

  const refetch = useCallback(async () => {
    await Promise.all([fetchNotifications(), fetchUnreadCount()]);
  }, [fetchNotifications, fetchUnreadCount]);

  useEffect(() => {
    if (state.isAuthenticated && !state.isLoading) {
      fetchNotifications();
      fetchUnreadCount();
    } else if (!state.isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      setTotal(0);
    }
  }, [state.isAuthenticated, state.isLoading, fetchNotifications, fetchUnreadCount]);

  const value = useMemo<NotificationContextType>(
    () => ({
      notifications,
      unreadCount,
      total,
      isLoading,
      error,
      fetchNotifications,
      fetchUnreadCount,
      markAllAsRead,
      markAsRead,
      deleteNotification,
      clearAllNotifications,
      refetch,
    }),
    [
      notifications,
      unreadCount,
      total,
      isLoading,
      error,
      fetchNotifications,
      fetchUnreadCount,
      markAllAsRead,
      markAsRead,
      deleteNotification,
      clearAllNotifications,
      refetch,
    ]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotification = (): NotificationContextType => {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
};
