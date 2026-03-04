import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Pressable,
  Animated,
  PanResponder,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { Gift, Bell, ArrowDown, ArrowUp, SquareMinus, PiggyBank, Info, ChevronLeft } from 'lucide-react-native';
import { useNotification } from '../contexts/NotificationContext';
import { useOverlay } from '../contexts/OverlayContext';
import { useIntentionalRefresh } from '../hooks/useRefresh';
import { formatTimeAgo, getNotificationIcon } from '../lib/notifications';
import { COLORS } from '../theme/colors';

const SWIPE_THRESHOLD = 60;

export const NotificationsScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { showDrawer, hideDrawer } = useOverlay();
  const [deleteConfirm, setDeleteConfirm] = useState<{
    id: string | null;
    title: string;
  }>({ id: null, title: '' });
  const [clearAllConfirm, setClearAllConfirm] = useState(false);

  const {
    notifications,
    isLoading: loadingNotif,
    markAllAsRead,
    deleteNotification,
    clearAllNotifications,
    refetch: refetchNotifications,
  } = useNotification();

  const onRefresh = async () => {
    await refetchNotifications();
  };
  const { refreshControl, onScrollForRefresh } = useIntentionalRefresh(onRefresh);

  const hasUnread = notifications.some((n) => !n.is_read);

  const handleMarkAllAsRead = async () => {
    try {
      await markAllAsRead();
    } catch {
      // silent
    }
  };

  const handleDeleteConfirm = async () => {
    if (deleteConfirm.id) {
      try {
        await deleteNotification(deleteConfirm.id);
        setDeleteConfirm({ id: null, title: '' });
      } catch {
        // silent
      }
    }
  };

  const handleClearAllConfirm = async () => {
    try {
      await clearAllNotifications();
      setClearAllConfirm(false);
      hideDrawer();
    } catch {
      // silent
    }
  };

  useEffect(() => {
    if (deleteConfirm.id !== null) {
      showDrawer(
        <Pressable onPress={(e) => e.stopPropagation()}>
          <View style={styles.drawerHandle} />
          <Text style={styles.confirmTitle}>Delete Notification</Text>
          <Text style={styles.confirmMessage}>
            Are you sure you want to delete? This action cannot be undone.
          </Text>
          <View style={styles.confirmButtons}>
            <TouchableOpacity
              style={styles.confirmCancelBtn}
              onPress={() => {
                setDeleteConfirm({ id: null, title: '' });
                hideDrawer();
              }}
            >
              <Text style={styles.confirmCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.confirmDeleteBtn}
              onPress={async () => {
                await handleDeleteConfirm();
                hideDrawer();
              }}
            >
              <Text style={styles.confirmDeleteText}>Delete</Text>
            </TouchableOpacity>
          </View>
        </Pressable>,
        { onClose: () => setDeleteConfirm({ id: null, title: '' }) }
      );
      return () => hideDrawer();
    }
  }, [deleteConfirm.id]);

  useEffect(() => {
    if (clearAllConfirm) {
      showDrawer(
        <Pressable onPress={(e) => e.stopPropagation()}>
          <View style={styles.drawerHandle} />
          <Text style={styles.confirmTitle}>Clear All Notifications</Text>
          <Text style={styles.confirmMessage}>
            Are you sure you want to delete all notifications? This action cannot be undone.
          </Text>
          <View style={styles.confirmButtons}>
            <TouchableOpacity
              style={styles.confirmCancelBtn}
              onPress={() => {
                setClearAllConfirm(false);
                hideDrawer();
              }}
            >
              <Text style={styles.confirmCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.confirmDeleteBtn}
              onPress={() => handleClearAllConfirm()}
            >
              <Text style={styles.confirmDeleteText}>Clear All</Text>
            </TouchableOpacity>
          </View>
        </Pressable>,
        { onClose: () => setClearAllConfirm(false) }
      );
      return () => hideDrawer();
    }
  }, [clearAllConfirm]);

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <TouchableOpacity  
          onPress={() => navigation.goBack()}
        >
          <ChevronLeft size={24} color={COLORS.accent} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>
        <View style={styles.headerRight}>
          {!loadingNotif &&
            notifications.length > 0 &&
            (hasUnread ? (
              <TouchableOpacity onPress={handleMarkAllAsRead}>
                <Text style={styles.readAllText}>Read all</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={() => setClearAllConfirm(true)}>
                <Text style={styles.clearAllText}>Clear all</Text>
              </TouchableOpacity>
            ))}
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
        onScroll={onScrollForRefresh}
        scrollEventThrottle={16}
      >
        {loadingNotif ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.accent} />
          </View>
        ) : notifications.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconWrap}>
              <Info size={48} color="#86B3F7" />
            </View>
            <Text style={styles.emptyTitle}>No notifications</Text>
            <Text style={styles.emptyText}>
              You'll see notifications here when you have activity on your account.
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {notifications.map((n) => (
              <SwipeableNotificationRow
                key={n.id}
                notification={n}
                getNotificationIcon={getNotificationIcon}
                formatTimeAgo={formatTimeAgo}
                onSwipeDelete={() => setDeleteConfirm({ id: n.id, title: n.title })}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

interface SwipeableNotificationRowProps {
  notification: { id: string; title: string; message: string; type: string; is_read: boolean; created_at: string };
  getNotificationIcon: (type: string) => React.ReactElement;
  formatTimeAgo: (date: string) => string;
  onSwipeDelete: () => void;
}

function SwipeableNotificationRow({
  notification,
  getNotificationIcon,
  formatTimeAgo,
  onSwipeDelete,
}: SwipeableNotificationRowProps) {
  const translateX = useRef(new Animated.Value(0)).current;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) => g.dx > 10 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderMove: (_, g) => {
        if (g.dx > 0) {
          translateX.setValue(Math.min(g.dx, 80));
        }
      },
      onPanResponderRelease: (_, g) => {
        if (g.dx > SWIPE_THRESHOLD) {
          onSwipeDelete();
        }
        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
          speed: 12,
          bounciness: 0,
        }).start();
      },
    })
  ).current;

  return (
    <Animated.View
      style={[
        styles.notifCard,
        !notification.is_read && styles.notifCardUnread,
        { transform: [{ translateX }] },
      ]}
      {...panResponder.panHandlers}
    >
      <View style={styles.notifIconWrap}>
        {getNotificationIcon(notification.type)}
      </View>
      <View style={styles.notifContent}>
        <Text
          style={[
            styles.notifTitle,
            !notification.is_read && styles.notifTitleUnread,
          ]}
        >
          {notification.title}
        </Text>
        <Text style={styles.notifMessage}>{notification.message}</Text>
        <Text style={styles.notifTime}>{formatTimeAgo(notification.created_at)}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.screenBg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingBottom: 16,
    marginTop: 10,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  headerRight: { minWidth: 0, alignItems: 'flex-end' },
  readAllText: {
    color: COLORS.accent,
    fontSize: 14,
    fontWeight: '500',
  },
  clearAllText: {
    color: '#f87171',
    fontSize: 14,
    fontWeight: '500',
  },
  scrollView: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 24,
  },
  loadingContainer: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  emptyContainer: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#2a2a2a',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  emptyText: {
    color: '#9ca3af',
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 24,
  },
  list: { gap: 12,
    paddingVertical: 10,
   },
  notifCard: {
    flexDirection: 'row',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    marginBottom: 12,
    alignItems: 'flex-start',
  },
  notifCardUnread: {
    borderColor: 'rgba(199, 239, 107, 0.3)',
  },
  notifIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2a2a2a',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  notifContent: { flex: 1 },
  notifTitle: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  notifTitleUnread: { color: COLORS.text },
  notifMessage: {
    color: '#9ca3af',
    fontSize: 13,
    marginBottom: 4,
  },
  notifTime: {
    color: '#6b7280',
    fontSize: 12,
  },
  drawerHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#4b5563',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
  },
  confirmTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  confirmMessage: {
    color: '#9ca3af',
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 24,
  },
  confirmButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  confirmCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#2a2a2a',
    alignItems: 'center',
  },
  confirmCancelText: { color: COLORS.text, fontSize: 16, fontWeight: '600' },
  confirmDeleteBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#ef4444',
    alignItems: 'center',
  },
  confirmDeleteText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
