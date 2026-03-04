import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { ArrowDown, ArrowUp, SquareMinus, PiggyBank, Info, ChevronLeft, CircleQuestionMark } from 'lucide-react-native';
import { useTransactions } from '../contexts/TransactionContext';
import { useIntentionalRefresh } from '../hooks/useRefresh';
import type { TransactionData } from '../services/transactions/transactionService';
import type { TransactionType } from '../services/transactions/transactionService';
import { COLORS } from '../theme/colors';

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

export const TransactionHistoryScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [showHelp, setShowHelp] = React.useState(false);

  const {
    transactions,
    isLoading: loadingTx,
    error: transactionError,
    refetch: refetchTransactions,
  } = useTransactions();

  const onRefresh = async () => {
    await refetchTransactions();
  };
  const { refreshControl, onScrollForRefresh } = useIntentionalRefresh(onRefresh);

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
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <TouchableOpacity  
          onPress={() => navigation.goBack()}
        >
          <ChevronLeft size={24} color={COLORS.accent} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>History</Text>
        <TouchableOpacity
          style={styles.helpButton}
          onPress={() => setShowHelp(true)}
        >
          <CircleQuestionMark size={16} color="#86B3F7" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
        onScroll={onScrollForRefresh}
        scrollEventThrottle={16}
      >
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
      </ScrollView>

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
    paddingHorizontal: 24,
    paddingBottom: 16,
    marginTop: 10,
    backgroundColor: COLORS.screenBg,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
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
