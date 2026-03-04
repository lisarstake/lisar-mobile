import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/types';
import { ChevronLeft, CircleQuestionMark, AlertCircle, RefreshCw, ExternalLink } from 'lucide-react-native';
import { transactionService } from '../services/transactions/transactionService';
import type { TransactionData, TransactionType } from '../services/transactions/transactionService';
import { getArbitrumScanUrl } from '../lib/utils';
import { COLORS } from '../theme/colors';

export const TransactionDetailScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<RootStackParamList, 'TransactionDetail'>>();
  const navigation = useNavigation();
  const transactionId = route.params?.id;
  const [transaction, setTransaction] = useState<TransactionData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    const fetchTransaction = async () => {
      if (!transactionId) return;
      try {
        setIsLoading(true);
        setError(null);
        const response = await transactionService.getTransactionById(transactionId);
        if (response.success && response.data) {
          setTransaction(response.data);
        } else {
          setError(response.message || 'Failed to fetch transaction');
        }
      } catch {
        setError('An error occurred while fetching transaction');
      } finally {
        setIsLoading(false);
      }
    };
    fetchTransaction();
  }, [transactionId]);

  const getTransactionTitle = (type: TransactionType): string => {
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
  };

  const getAmountColor = (type: TransactionType) =>
    type === 'deposit' || type === 'delegation' || type === 'mint' ? '#C7EF6B' : '#FF6B6B';
  const getAmountPrefix = (type: TransactionType) =>
    type === 'deposit' || type === 'delegation' || type === 'mint' ? '+' : '-';

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });

  const handleRetry = async () => {
    if (!transactionId) return;
    try {
      setIsLoading(true);
      setError(null);
      const response = await transactionService.getTransactionById(transactionId);
      if (response.success && response.data) setTransaction(response.data);
      else setError(response.message || 'Failed to fetch transaction');
    } catch {
      setError('An error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const openTxLink = () => {
    if (transaction?.transaction_hash) {
      Linking.openURL(getArbitrumScanUrl(transaction.transaction_hash));
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={COLORS.accent} />
        <Text style={styles.loadingText}>Loading transaction..</Text>
      </View>
    );
  }

  if (error || !transaction) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.headerBtn} onPress={() => navigation.goBack()}>
            <ChevronLeft size={24} color={COLORS.accent} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Transaction Details</Text>
          <View style={styles.headerBtn} />
        </View>
        <View style={styles.errorBox}>
          <View style={styles.errorIconWrap}>
            <AlertCircle size={24} color="#9ca3af" />
          </View>
          <Text style={styles.errorTitle}>Error</Text>
          <Text style={styles.errorMessage}>{error || 'Transaction not found'}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={handleRetry}>
            <RefreshCw size={16} color="#000" />
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <TouchableOpacity style={styles.headerBtn} onPress={() => navigation.goBack()}>
            <ChevronLeft size={24} color={COLORS.accent} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{getTransactionTitle(transaction.transaction_type)}</Text>
          <TouchableOpacity style={styles.helpBtn} onPress={() => setShowHelp(true)}>
            <CircleQuestionMark size={16} color="#86B3F7" />
          </TouchableOpacity>
        </View>

        <View style={styles.amountSection}>
          <Text
            style={[styles.amountText, { color: getAmountColor(transaction.transaction_type) }]}
          >
            {getAmountPrefix(transaction.transaction_type)}
            {parseFloat(transaction.amount).toFixed(2)} {transaction.token_symbol}
          </Text>
        </View>

        <View style={styles.detailsCard}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Date</Text>
            <Text style={styles.detailValue}>{formatDate(transaction.created_at)}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Status</Text>
            <Text style={styles.detailValue}>{transaction.status}</Text>
          </View>
          {transaction.transaction_hash ? (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Transaction Hash</Text>
              <View style={styles.hashRow}>
                <Text style={styles.hashText}>
                  {transaction.transaction_hash.slice(0, 8)}...{transaction.transaction_hash.slice(-8)}
                </Text>
                <TouchableOpacity onPress={openTxLink}>
                  <ExternalLink size={16} color="#86B3F7" />
                </TouchableOpacity>
              </View>
            </View>
          ) : null}
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Wallet Address</Text>
            <Text style={styles.detailValueSmall}>
              {transaction.wallet_address.slice(0, 8)}...{transaction.wallet_address.slice(-8)}
            </Text>
          </View>
        </View>
      </ScrollView>

      <Modal visible={showHelp} transparent animationType="slide">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowHelp(false)}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Transaction Guide</Text>
            <Text style={styles.modalText}>
              View detailed information about your transaction including amount, date, status, and
              fees.
            </Text>
            <Text style={styles.modalText}>
              Status shows if your transaction succeeded, failed, or is pending.
            </Text>
            <TouchableOpacity style={styles.modalClose} onPress={() => setShowHelp(false)}>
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
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.screenBg,
  },
  loadingText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    marginTop: 12,
  },
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 0,
  },
  headerBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  helpBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#2a2a2a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  amountSection: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  amountText: {
    fontSize: 28,
    fontWeight: '700',
  },
  detailsCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 24,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
  },
  detailLabel: {
    color: '#9ca3af',
    fontSize: 14,
  },
  detailValue: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '500',
  },
  detailValueSmall: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '500',
  },
  hashRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  hashText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '500',
  },
  errorBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  errorIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  errorMessage: {
    color: '#9ca3af',
    textAlign: 'center',
    marginBottom: 24,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#d1d5db',
    borderRadius: 8,
  },
  retryText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '500',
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
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 16,
  },
  modalText: {
    color: '#9ca3af',
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 12,
  },
  modalClose: {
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
