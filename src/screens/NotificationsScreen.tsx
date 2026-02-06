import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useNotification } from '../contexts/NotificationContext';
import { useTransactions } from '../contexts/TransactionContext';
import type { TransactionData } from '../services/transactions/transactionService';
import { formatTimeAgo } from '../lib/formatTimeAgo';
import { COLORS } from '../theme/colors';

type ViewMode = 'notifications' | 'history';

export const NotificationsScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const [viewMode, setViewMode] = useState<ViewMode>('notifications');
  const [refreshing, setRefreshing] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  const {
    notifications,
    isLoading: loadingNotif,
    markAllAsRead,
    refetch: refetchNotifications,
  } = useNotification();
  const { transactions, isLoading: loadingTx, refetch: refetchTransactions } = useTransactions();

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetchNotifications(), refetchTransactions()]);
    setRefreshing(false);
  };

  const handleMarkAllAsRead = async () => {
    await markAllAsRead();
  };

  const hasUnread = notifications.some((n) => !n.is_read);

  const getTransactionIcon = (tx: TransactionData) => {
    const isIn =
      tx.transaction_type === 'deposit' ||
      tx.transaction_type === 'mint' ||
      tx.transaction_type === 'delegation';
    return isIn ? 'arrow-down' : 'arrow-up';
  };

  const getTransactionColor = (tx: TransactionData) => {
    const isIn =
      tx.transaction_type === 'deposit' ||
      tx.transaction_type === 'mint' ||
      tx.transaction_type === 'delegation';
    return isIn ? COLORS.accent : '#ef4444';
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="chevron-back" size={24} color={COLORS.accent} />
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
            ) : null)}
          {viewMode === 'history' && (
            <TouchableOpacity
              style={styles.helpButton}
              onPress={() => setShowHelp(true)}
            >
              <Ionicons name="help-circle-outline" size={20} color="#86B3F7" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.accent}
          />
        }
      >
        {viewMode === 'notifications' ? (
          loadingNotif ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={COLORS.accent} />
            </View>
          ) : notifications.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons
                name="notifications-outline"
                size={48}
                color="#86B3F7"
                style={styles.emptyIcon}
              />
              <Text style={styles.emptyTitle}>No notifications</Text>
              <Text style={styles.emptyText}>
                You'll see notifications here when you have activity on your
                account.
              </Text>
            </View>
          ) : (
            <View style={styles.list}>
              {notifications.map((n) => (
                <View
                  key={n.id}
                  style={[
                    styles.notifCard,
                    !n.is_read && styles.notifCardUnread,
                  ]}
                >
                  <View style={styles.notifIcon}>
                    <Ionicons
                      name="notifications-outline"
                      size={20}
                      color="#86B3F7"
                    />
                  </View>
                  <View style={styles.notifContent}>
                    <Text
                      style={[
                        styles.notifTitle,
                        !n.is_read && styles.notifTitleUnread,
                      ]}
                    >
                      {n.title}
                    </Text>
                    <Text style={styles.notifMessage}>{n.message}</Text>
                    <Text style={styles.notifTime}>
                      {formatTimeAgo(n.created_at)}
                    </Text>
                  </View>
                  {!n.is_read && <View style={styles.unreadDot} />}
                </View>
              ))}
            </View>
          )
        ) : (
          <>
            {loadingTx ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.accent} />
              </View>
            ) : transactions.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons
                  name="time-outline"
                  size={48}
                  color="#86B3F7"
                  style={styles.emptyIcon}
                />
                <Text style={styles.emptyTitle}>No transactions</Text>
                <Text style={styles.emptyText}>
                  Your transaction history will appear here.
                </Text>
              </View>
            ) : (
              <View style={styles.list}>
                {transactions.map((tx) => (
                  <TouchableOpacity
                    key={tx.id}
                    style={styles.txCard}
                    activeOpacity={0.8}
                  >
                    <View
                      style={[
                        styles.txIcon,
                        { backgroundColor: `${getTransactionColor(tx)}20` },
                      ]}
                    >
                      <Ionicons
                        name={getTransactionIcon(tx) as any}
                        size={20}
                        color={getTransactionColor(tx)}
                      />
                    </View>
                    <View style={styles.txContent}>
                      <Text style={styles.txTitle}>
                        {tx.transaction_type} • {tx.token_symbol}
                      </Text>
                      <Text style={styles.txAmount}>
                        {tx.amount} {tx.token_symbol}
                      </Text>
                      <Text style={styles.txTime}>
                        {formatTimeAgo(tx.created_at)} • {tx.status}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* Toggle */}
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

      {/* Help Modal */}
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
            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setShowHelp(false)}
            >
              <Text style={styles.modalCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.screenBg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
  },
  headerButton: { padding: 8 },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  headerRight: { minWidth: 80, alignItems: 'flex-end' },
  readAllText: {
    color: COLORS.accent,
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
  emptyIcon: { marginBottom: 16 },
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
  list: { gap: 12 },
  notifCard: {
    flexDirection: 'row',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    marginBottom: 12,
  },
  notifCardUnread: {
    borderColor: 'rgba(199, 239, 107, 0.3)',
  },
  notifIcon: {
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
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ef4444',
    marginLeft: 8,
    alignSelf: 'center',
  },
  txCard: {
    flexDirection: 'row',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    marginBottom: 12,
  },
  txIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  txContent: { flex: 1 },
  txTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  txAmount: {
    color: '#9ca3af',
    fontSize: 13,
    marginBottom: 4,
  },
  txTime: {
    color: '#6b7280',
    fontSize: 12,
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
});
