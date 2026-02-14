import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Animated,
  PanResponder,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { Gift, Bell, ArrowDown, ArrowUp, SquareMinus, PiggyBank, Info, ChevronLeft, CircleQuestionMark } from 'lucide-react-native';
import { useNotification } from '../contexts/NotificationContext';
import { useTransactions } from '../contexts/TransactionContext';
import { useIntentionalRefresh } from '../hooks/useRefresh';
import type { TransactionData } from '../services/transactions/transactionService';
import type { TransactionType } from '../services/transactions/transactionService';
import { formatTimeAgo, getNotificationIcon } from '../lib/notifications';
import { COLORS } from '../theme/colors';

const SWIPE_THRESHOLD = 60;

type ViewMode = 'notifications' | 'history';

function getTransactionIcon(type: TransactionType) {
  switch (type) {
    case 'deposit':
      return <ArrowDown size={20} color="#C7EF6B" />;
    case 'withdrawal':
      return <ArrowUp size={20} color="#FF6B6B" />;
    case 'delegation':
      return <PiggyBank size={20} color="#C7EF6B" />;
    case 'undelegation':
      return <SquareMinus size={20} color="#FF6B6B" />;
    case 'mint':
      return <PiggyBank size={20} color="#C7EF6B" />;
    case 'burn':
      return <SquareMinus size={20} color="#FF6B6B" />;
    default:
      return <PiggyBank size={20} color="#C7EF6B" />;
  }
}

function getTransactionTitle(type: TransactionType): string {
  switch (type) {
    case 'deposit':
      return 'Deposit';
    case 'withdrawal':
      return 'Send';
    case 'delegation':
      return 'Vest';
    case 'undelegation':
      return 'Redeem';
    case 'mint':
      return 'Vest';
    case 'burn':
      return 'Redeem';
    default:
      return 'Transaction';
  }
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export const NotificationsScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'Notifications'>>();
  const [viewMode, setViewMode] = useState<ViewMode>(() =>
    route.params?.initialTab === 'history' ? 'history' : 'notifications'
  );

  React.useEffect(() => {
    if (route.params?.initialTab === 'history') {
      setViewMode('history');
    }
  }, [route.params?.initialTab]);
  const [showHelp, setShowHelp] = useState(false);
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
  const {
    transactions,
    isLoading: loadingTx,
    error: transactionError,
    refetch: refetchTransactions,
  } = useTransactions();

  const onRefresh = async () => {
    await Promise.all([refetchNotifications(), refetchTransactions()]);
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
    } catch {
      // silent
    }
  };

  const handleTransactionClick = (tx: TransactionData) => {
    navigation.navigate('TransactionDetail', { id: tx.id });
  };

  const transactionGroups = React.useMemo(() => {
    const groups: Record<string, TransactionData[]> = {};
    transactions.forEach((tx) => {
      const date = new Date(tx.created_at).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
      if (!groups[date]) groups[date] = [];
      groups[date].push(tx);
    });
    return Object.entries(groups).map(([date, items]) => ({ date, transactions: items }));
  }, [transactions]);

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top }]}
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
        onScroll={onScrollForRefresh}
        scrollEventThrottle={16}
      >
        <View style={styles.header}>
          <TouchableOpacity  
            onPress={() => navigation.goBack()}
          >
            <ChevronLeft size={24} color={COLORS.accent} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {viewMode === 'notifications' ? 'Notifications' : 'History'}
          </Text>
          <View style={styles.headerRight}>
            {viewMode === 'notifications' &&
              !loadingNotif &&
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
            {viewMode === 'history' && (
              <TouchableOpacity
                style={styles.helpButton}
                onPress={() => setShowHelp(true)}
              >
                <CircleQuestionMark size={16} color="#86B3F7" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {viewMode === 'notifications' ? (
          loadingNotif ? (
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
          )
        ) : (
          <>
            {loadingTx ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.accent} />
              </View>
            ) : transactionError ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyTitle}>Error</Text>
                <Text style={styles.emptyText}>{transactionError}</Text>
              </View>
            ) : transactionGroups.length === 0 ? (
              <View style={styles.emptyContainer}>
                <View style={styles.emptyIconWrap}>
                  <Info size={48} color="#86B3F7" />
                </View>
                <Text style={styles.emptyTitle}>No transactions</Text>
                <Text style={styles.emptyText}>You haven't made any transactions yet.</Text>
              </View>
            ) : (
              <View style={styles.historyList}>
                {transactionGroups.map((group, groupIndex) => (
                  <View key={groupIndex} style={styles.historyGroup}>
                    <Text style={styles.historyDateLabel}>{group.date}</Text>
                    {group.transactions.map((tx) => {
                      const isIn =
                        tx.transaction_type === 'deposit' ||
                        tx.transaction_type === 'delegation' ||
                        tx.transaction_type === 'mint';
                      const amountColor = isIn ? '#C7EF6B' : '#FF6B6B';
                      const prefix = isIn ? '+' : '-';
                      return (
                        <TouchableOpacity
                          key={tx.id}
                          style={styles.txCard}
                          activeOpacity={0.8}
                          onPress={() => handleTransactionClick(tx)}
                        >
                          <View style={styles.txIconWrap}>
                            {getTransactionIcon(tx.transaction_type)}
                          </View>
                          <View style={styles.txContent}>
                            <Text style={styles.txTitle}>
                              {getTransactionTitle(tx.transaction_type)}
                            </Text>
                            <Text style={styles.txDate}>{formatDate(tx.created_at)}</Text>
                          </View>
                          <Text style={[styles.txAmount, { color: amountColor }]}>
                            {prefix}
                            {parseFloat(tx.amount).toFixed(2)} {tx.token_symbol}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>

      <View style={[styles.toggleContainer, { bottom: 88 }]}>
        <View style={styles.togglePill}>
          <TouchableOpacity
            style={[
              styles.toggleButton,
              viewMode === 'notifications' && styles.toggleButtonActive,
            ]}
            onPress={() => setViewMode('notifications')}
          >
            <Text
              style={[
                styles.toggleText,
                viewMode === 'notifications' && styles.toggleTextActive,
              ]}
            >
              Notifications
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.toggleButton,
              viewMode === 'history' && styles.toggleButtonActive,
            ]}
            onPress={() => setViewMode('history')}
          >
            <Text
              style={[
                styles.toggleText,
                viewMode === 'history' && styles.toggleTextActive,
              ]}
            >
              History
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <Modal
        visible={showHelp}
        transparent
        animationType="slide"
        onRequestClose={() => setShowHelp(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowHelp(false)}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>History Guide</Text>
            <Text style={styles.modalText}>
              View all your staking activities and transactions in one place.
            </Text>
            <Text style={styles.modalText}>
              Green arrows show money coming in, red arrows show money going out.
            </Text>
            <Text style={styles.modalText}>
              Click any transaction to see details like date, amount, and status.
            </Text>
            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setShowHelp(false)}
            >
              <Text style={styles.modalCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal
        visible={deleteConfirm.id !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteConfirm({ id: null, title: '' })}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setDeleteConfirm({ id: null, title: '' })}
        >
          <View style={styles.confirmBox}>
            <Text style={styles.confirmTitle}>Delete Notification</Text>
            <Text style={styles.confirmMessage}>
              Are you sure you want to delete? This action cannot be undone.
            </Text>
            <View style={styles.confirmButtons}>
              <TouchableOpacity
                style={styles.confirmCancelBtn}
                onPress={() => setDeleteConfirm({ id: null, title: '' })}
              >
                <Text style={styles.confirmCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmDeleteBtn}
                onPress={handleDeleteConfirm}
              >
                <Text style={styles.confirmDeleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal
        visible={clearAllConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => setClearAllConfirm(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setClearAllConfirm(false)}
        >
          <View style={styles.confirmBox}>
            <Text style={styles.confirmTitle}>Clear All Notifications</Text>
            <Text style={styles.confirmMessage}>
              Are you sure you want to delete all notifications? This action cannot be undone.
            </Text>
            <View style={styles.confirmButtons}>
              <TouchableOpacity
                style={styles.confirmCancelBtn}
                onPress={() => setClearAllConfirm(false)}
              >
                <Text style={styles.confirmCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmDeleteBtn}
                onPress={handleClearAllConfirm}
              >
                <Text style={styles.confirmDeleteText}>Clear All</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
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
    paddingHorizontal: 0,
    paddingVertical: 16,
  },
 
  headerTitle: {
    fontSize: 18,
    fontWeight: '500',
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
  helpButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#2a2a2a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 120,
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
  historyList: { marginBottom: 24 },
  historyGroup: { marginBottom: 24 },
  historyDateLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 12,
  },
  txCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    marginBottom: 12,
  },
  txIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2a2a2a',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  txContent: { flex: 1 },
  txTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  txDate: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 12,
  },
  txAmount: {
    fontSize: 14,
    fontWeight: '600',
  },
  toggleContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  togglePill: {
    flexDirection: 'row',
    backgroundColor: '#1a1a1a',
    borderRadius: 999,
    padding: 4,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  toggleButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 999,
  },
  toggleButtonActive: {
    backgroundColor: COLORS.accent,
  },
  toggleText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '500',
  },
  toggleTextActive: {
    color: '#000',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#1a1a1a',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 40,
  },
  modalTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  modalText: {
    color: '#9ca3af',
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 12,
  },
  modalCloseButton: {
    marginTop: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalCloseText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '600',
  },
  confirmBox: {
    margin: 24,
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#2a2a2a',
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
