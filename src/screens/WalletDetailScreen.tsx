import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RouteProp } from '@react-navigation/native';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../contexts/AuthContext';
import { useWallet } from '../contexts/WalletContext';
import { useTransactions } from '../contexts/TransactionContext';
import { usePrices } from '../hooks/usePrices';
import type { TransactionData } from '../services/transactions/transactionService';
import { formatTimeAgo } from '../lib/formatTimeAgo';
import { COLORS } from '../theme/colors';

export const WalletDetailScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<RootStackParamList, 'WalletDetail'>>();
  const navigation = useNavigation<import('@react-navigation/native-stack').NativeStackNavigationProp<RootStackParamList>>();
  const walletType = route.params?.walletType ?? 'savings';
  const { state } = useAuth();
  const { stablesBalance, highyieldBalance, refetch: refetchWallet } = useWallet();
  const { transactions, isLoading: txLoading, refetch: refetchTransactions } = useTransactions();
  const { prices } = usePrices();
  const [refreshing, setRefreshing] = useState(false);
  const [displayCurrency, setDisplayCurrency] = useState<'USD' | 'NGN'>('NGN');

  const balance =
    walletType === 'savings'
      ? stablesBalance ?? 0
      : (highyieldBalance ?? 0) * (prices.lpt || 0);
  const displayBalance =
    displayCurrency === 'NGN' ? balance * (prices.ngn || 0) : balance;
  const symbol = displayCurrency === 'NGN' ? '₦' : '$';
  const title = walletType === 'savings' ? 'Savings' : 'Growth';

  const filteredTransactions = useMemo(() => {
    if (walletType === 'savings') {
      return transactions.filter((tx) => tx.token_symbol?.toUpperCase() !== 'LPT');
    }
    return transactions.filter((tx) => tx.token_symbol?.toUpperCase() === 'LPT');
  }, [transactions, walletType]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetchWallet(), refetchTransactions()]);
    setRefreshing(false);
  };

  const getTxIcon = (tx: TransactionData) => {
    const isIn =
      tx.transaction_type === 'deposit' ||
      tx.transaction_type === 'mint' ||
      tx.transaction_type === 'delegation';
    return isIn ? 'arrow-down' : 'arrow-up';
  };

  const getTxColor = (tx: TransactionData) => {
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
        <Text style={styles.headerTitle}>{title}</Text>
        <View style={styles.headerButton} />
      </View>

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
        {/* Balance Card */}
        <View
          style={[
            styles.balanceCard,
            walletType === 'savings' ? styles.balanceCardSavings : styles.balanceCardGrowth,
          ]}
        >
          <Text style={styles.balanceLabel}>Balance</Text>
          <TouchableOpacity
            onPress={() =>
              setDisplayCurrency((c) => (c === 'USD' ? 'NGN' : 'USD'))
            }
          >
            <Text style={styles.balanceAmount}>
              {symbol}
              {displayBalance.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Action Buttons - Top up, Vest, Portfolio, Withdraw */}
        <View style={styles.actionsRow}>
          <View style={styles.actionCol}>
            <TouchableOpacity
              style={[styles.actionIconBtn, walletType === 'savings' ? styles.actionIconSavings : styles.actionIconGrowth]}
              onPress={() => navigation.navigate('Deposit', { walletType })}
            >
              <Ionicons name="add" size={26} color={walletType === 'savings' ? '#86B3F7' : COLORS.accent} />
            </TouchableOpacity>
            <Text style={styles.actionLabel}>Top up</Text>
          </View>
          <View style={styles.actionCol}>
            <TouchableOpacity
              style={[styles.actionIconBtn, walletType === 'savings' ? styles.actionIconSavings : styles.actionIconGrowth]}
              onPress={() => {
                if (walletType === 'savings') {
                  navigation.navigate('Save', { walletType: 'savings', provider: 'perena' });
                } else {
                  navigation.navigate('Validator' as never);
                }
              }}
            >
              <Ionicons name="wallet-outline" size={24} color={walletType === 'savings' ? '#86B3F7' : COLORS.accent} />
            </TouchableOpacity>
            <Text style={styles.actionLabel}>Vest</Text>
          </View>
          <View style={styles.actionCol}>
            <TouchableOpacity
              style={[styles.actionIconBtn, walletType === 'savings' ? styles.actionIconSavings : styles.actionIconGrowth]}
              onPress={() => navigation.navigate('Portfolio', { walletType })}
            >
              <Ionicons name="pie-chart-outline" size={22} color={walletType === 'savings' ? '#86B3F7' : COLORS.accent} />
            </TouchableOpacity>
            <Text style={styles.actionLabel}>Portfolio</Text>
          </View>
          <View style={styles.actionCol}>
            <TouchableOpacity
              style={[styles.actionIconBtn, walletType === 'savings' ? styles.actionIconSavings : styles.actionIconGrowth]}
              onPress={() => navigation.navigate('Withdraw', { walletType })}
            >
              <Ionicons name="arrow-up-outline" size={22} color={walletType === 'savings' ? '#86B3F7' : COLORS.accent} />
            </TouchableOpacity>
            <Text style={styles.actionLabel}>Withdraw</Text>
          </View>
        </View>

        {/* Recent Transactions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Transactions</Text>
          {txLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color={COLORS.accent} />
            </View>
          ) : filteredTransactions.length === 0 ? (
            <View style={styles.emptyTx}>
              <Text style={styles.emptyTxText}>No transactions yet</Text>
            </View>
          ) : (
            filteredTransactions.slice(0, 10).map((tx) => (
              <View key={tx.id} style={styles.txRow}>
                <View
                  style={[
                    styles.txIcon,
                    { backgroundColor: `${getTxColor(tx)}20` },
                  ]}
                >
                  <Ionicons
                    name={getTxIcon(tx) as any}
                    size={18}
                    color={getTxColor(tx)}
                  />
                </View>
                <View style={styles.txContent}>
                  <Text style={styles.txTitle}>
                    {tx.transaction_type} • {tx.token_symbol}
                  </Text>
                  <Text style={styles.txTime}>
                    {formatTimeAgo(tx.created_at)} • {tx.status}
                  </Text>
                </View>
                <Text style={styles.txAmount}>
                  {tx.amount} {tx.token_symbol}
                </Text>
              </View>
            ))
          )}
        </View>

        <TouchableOpacity
          style={styles.viewAllButton}
          onPress={() => navigation.navigate('Notifications')}
        >
          <Text style={styles.viewAllText}>View all history</Text>
          <Ionicons name="chevron-forward" size={16} color={COLORS.accent} />
        </TouchableOpacity>
      </ScrollView>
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
  headerButton: { padding: 8, minWidth: 40 },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  scrollView: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  balanceCard: {
    borderRadius: 16,
    padding: 24,
    marginTop: 24,
    marginBottom: 24,
  },
  balanceCardSavings: {
    backgroundColor: '#6da7fd',
    borderWidth: 2,
    borderColor: 'rgba(134, 179, 247, 0.3)',
  },
  balanceCardGrowth: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: 'rgba(199, 239, 107, 0.3)',
  },
  balanceLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    marginBottom: 8,
  },
  balanceAmount: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 24,
    paddingVertical: 8,
  },
  actionCol: {
    alignItems: 'center',
  },
  actionIconBtn: {
    width: 56,
    height: 56,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  actionIconSavings: {
    backgroundColor: 'rgba(134, 179, 247, 0.2)',
  },
  actionIconGrowth: {
    backgroundColor: 'rgba(199, 239, 107, 0.2)',
  },
  actionLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
  },
  section: { marginBottom: 24 },
  sectionTitle: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 16,
  },
  loadingContainer: { paddingVertical: 24, alignItems: 'center' },
  emptyTx: {
    paddingVertical: 24,
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  emptyTxText: {
    color: '#9ca3af',
    fontSize: 14,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
  },
  txIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  txContent: { flex: 1 },
  txTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '500',
  },
  txTime: {
    color: '#6b7280',
    fontSize: 12,
    marginTop: 2,
  },
  txAmount: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '600',
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 12,
  },
  viewAllText: {
    color: COLORS.accent,
    fontSize: 14,
    fontWeight: '500',
  },
});
