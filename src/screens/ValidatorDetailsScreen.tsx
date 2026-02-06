/**
 * Validator Details Screen
 * Unstake (staked → unbonding), Withdraw (unbonded → external), Stake
 * Matches web ValidatorDetailsPage
 */
import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RouteProp } from '@react-navigation/native';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/types';
import { useDelegation } from '../contexts/DelegationContext';
import { useOrchestratorsContext } from '../contexts/OrchestratorContext';
import { HelpDrawer } from '../components/ui/HelpDrawer';
import { formatEarnings } from '../lib/formatters';
import { getEarliestUnbondingTime } from '../lib/unbondingTime';
import { COLORS } from '../theme/colors';

export const ValidatorDetailsScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<RootStackParamList, 'ValidatorDetails'>>();
  const navigation = useNavigation();
  const validatorId = route.params?.validatorId ?? '';

  const [showHelpDrawer, setShowHelpDrawer] = React.useState(false);

  const { userDelegation, delegatorTransactions } = useDelegation();
  const { orchestrators } = useOrchestratorsContext();

  const currentValidator = useMemo(
    () => orchestrators.find((o) => (o.address ?? (o as { id?: string }).id) === validatorId),
    [orchestrators, validatorId]
  );

  const validatorTransactions = useMemo(() => {
    if (!delegatorTransactions) {
      return { pending: [], completed: [] };
    }
    const pending =
      delegatorTransactions.pendingStakeTransactions?.filter(
        (tx) => (tx.delegate?.id ?? '') === validatorId
      ) ?? [];
    const completed =
      delegatorTransactions.completedStakeTransactions?.filter(
        (tx) => (tx.delegate?.id ?? '') === validatorId
      ) ?? [];
    return { pending, completed };
  }, [delegatorTransactions, validatorId]);

  const hasStakeWithValidator = Boolean(
    userDelegation &&
      userDelegation.delegate?.id === validatorId &&
      parseFloat(userDelegation.bondedAmount || '0') > 0
  );

  const hasWithdrawableAmount = validatorTransactions.completed.length > 0;
  const hasPendingUnbonding = validatorTransactions.pending.length > 0;

  const totalStakedAmount = hasStakeWithValidator
    ? parseFloat(userDelegation?.bondedAmount || '0')
    : 0;
  const totalWithdrawableAmount = validatorTransactions.completed.reduce(
    (sum, tx) => sum + parseFloat(tx.amount || '0'),
    0
  );
  const totalPendingAmount = validatorTransactions.pending.reduce(
    (sum, tx) => sum + parseFloat(tx.amount || '0'),
    0
  );
  const unbondingTimeRemaining = getEarliestUnbondingTime(validatorTransactions.pending);

  const validatorName =
    (currentValidator as { ensIdentity?: { name?: string }; ensName?: string })?.ensIdentity
      ?.name ||
    (currentValidator as { ensName?: string })?.ensName ||
    (validatorId ? `${validatorId.slice(0, 6)}...${validatorId.slice(-4)}` : 'Unknown');

  const handleStake = () => {
    (navigation as any).navigate('Stake', { validatorId });
  };

  const handleUnstake = () => {
    (navigation as any).navigate('UnstakeAmount', { validatorId });
  };

  const handleWithdraw = () => {
    const first = validatorTransactions.completed[0];
    if (first?.unbondingLockId != null && first?.amount) {
      (navigation as any).navigate('WithdrawStake', {
        validatorId,
        unbondingLockId: first.unbondingLockId,
        amount: first.amount,
      });
    }
  };

  if (!validatorId) {
    navigation.goBack();
    return null;
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
          <Ionicons name="chevron-back" size={24} color={COLORS.accent} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {validatorName.length > 18 ? `${validatorName.slice(0, 16)}..` : validatorName}
        </Text>
        <TouchableOpacity
          onPress={() => setShowHelpDrawer(true)}
          style={styles.helpBtn}
        >
          <Ionicons name="help-circle-outline" size={20} color="#86B3F7" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.totalStakeSection}>
          <Text style={styles.totalStakeLabel}>Total Stake</Text>
          <Text style={styles.totalStakeValue}>
            {currentValidator?.totalStake
              ? Math.round(parseFloat(String(currentValidator.totalStake))).toLocaleString()
              : '0'}{' '}
            LPT
          </Text>
        </View>

        <View style={styles.actionsRow}>
          <TouchableOpacity style={styles.actionBtn} onPress={handleStake}>
            <Ionicons name="wallet-outline" size={24} color={COLORS.accent} />
            <Text style={styles.actionLabel}>Vest</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, !hasStakeWithValidator && styles.actionBtnDisabled]}
            onPress={handleUnstake}
            disabled={!hasStakeWithValidator}
          >
            <Ionicons
              name="remove-circle-outline"
              size={20}
              color={hasStakeWithValidator ? COLORS.accent : '#666'}
            />
            <Text
              style={[
                styles.actionLabel,
                !hasStakeWithValidator && styles.actionLabelDisabled,
              ]}
            >
              Unvest
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, !hasWithdrawableAmount && styles.actionBtnDisabled]}
            onPress={handleWithdraw}
            disabled={!hasWithdrawableAmount}
          >
            <Ionicons
              name="arrow-up-outline"
              size={20}
              color={hasWithdrawableAmount ? COLORS.accent : '#666'}
            />
            <Text
              style={[
                styles.actionLabel,
                !hasWithdrawableAmount && styles.actionLabelDisabled,
              ]}
            >
              Withdraw
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.aboutSection}>
          {hasStakeWithValidator && (
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Your staked amount</Text>
              <Text style={styles.infoValue}>
                {formatEarnings(totalStakedAmount)} LPT
              </Text>
            </View>
          )}

          {hasWithdrawableAmount && (
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Ready to withdraw</Text>
              <Text style={styles.infoValue}>
                {formatEarnings(totalWithdrawableAmount)} LPT
              </Text>
            </View>
          )}

          {hasPendingUnbonding && (
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Unbonding in progress</Text>
              <Text style={styles.infoValue}>
                {formatEarnings(totalPendingAmount)} LPT
              </Text>
              {unbondingTimeRemaining && (
                <Text style={styles.infoSubtext}>{unbondingTimeRemaining}</Text>
              )}
            </View>
          )}

          {!hasStakeWithValidator && !hasWithdrawableAmount && !hasPendingUnbonding && (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No position with this validator</Text>
              <Text style={styles.emptySubtext}>
                Stake LPT to start earning rewards
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      <HelpDrawer
        isOpen={showHelpDrawer}
        onClose={() => setShowHelpDrawer(false)}
        title="Validator Guide"
        content={[
          "Review this validator's performance, APY, total stake, and fees before staking.",
          "APY shows your potential earnings, total stake shows community trust.",
          "Unvest moves staked LPT to unbonding. Withdraw sends unbonded LPT to your wallet.",
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.screenBg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  headerBtn: { padding: 8, minWidth: 40 },
  headerTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text, flex: 1, textAlign: 'center' },
  helpBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2a2a2a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { flex: 1 },
  scrollContent: { padding: 24, paddingBottom: 40 },
  totalStakeSection: { alignItems: 'center', paddingVertical: 24 },
  totalStakeLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 14, marginBottom: 8 },
  totalStakeValue: { color: COLORS.text, fontSize: 24, fontWeight: '700' },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 24,
  },
  actionBtn: {
    width: 80,
    height: 80,
    borderRadius: 12,
    backgroundColor: '#2a2a2a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnDisabled: { backgroundColor: '#1a1a1a', opacity: 0.7 },
  actionLabel: { color: '#d1d5db', fontSize: 12, marginTop: 8 },
  actionLabelDisabled: { color: '#6b7280' },
  aboutSection: { gap: 12 },
  infoCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  infoLabel: { color: '#9ca3af', fontSize: 14, marginBottom: 4 },
  infoValue: { color: COLORS.text, fontSize: 16, fontWeight: '600' },
  infoSubtext: { color: '#f59e0b', fontSize: 12, marginTop: 4 },
  emptyCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  emptyText: { color: COLORS.text, fontSize: 16, fontWeight: '600' },
  emptySubtext: { color: '#9ca3af', fontSize: 14, marginTop: 8 },
});
