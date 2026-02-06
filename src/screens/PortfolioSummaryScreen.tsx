import React, { useEffect, useState } from 'react';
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
import { usePortfolio } from '../contexts/PortfolioContext';
import { useDelegation } from '../contexts/DelegationContext';
import { useStablesApy } from '../hooks/useStablesApy';
import { HelpDrawer } from '../components/ui/HelpDrawer';
import { formatEarnings, formatLifetime, formatStables } from '../lib/formatters';
import { COLORS } from '../theme/colors';

type Params = { walletType?: 'savings' | 'staking' };

export const PortfolioSummaryScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<{ PortfolioSummary: Params }, 'PortfolioSummary'>>();
  const navigation = useNavigation();
  const walletType = route.params?.walletType ?? 'staking';
  const isSavings = walletType === 'savings';

  const [showHelpDrawer, setShowHelpDrawer] = useState(false);

  const { setMode, summary, unbonding } = usePortfolio();
  const { delegatorTransactions } = useDelegation();
  const { perena: perenaApy, isLoading: apyLoading } = useStablesApy();

  useEffect(() => {
    setMode(isSavings ? 'savings' : 'staking');
  }, [isSavings, setMode]);

  const currentStake = summary?.currentStake ?? 0;
  const lifetimeRewards = summary?.lifetimeRewards ?? 0;
  const totalBalance = summary?.totalStake ?? 0;
  const idleBalance = Math.max(0, totalBalance - currentStake);

  const pendingUnbondingData = {
    count: unbonding.pending.count,
    totalAmount: unbonding.pending.totalAmount,
    timeRemaining: unbonding.pending.timeRemaining,
  };

  const completedUnbondingData = (() => {
    const first = delegatorTransactions?.completedStakeTransactions?.find(
      (tx) => tx?.delegate?.id && tx?.unbondingLockId != null
    );
    return {
      count: unbonding.completed.count,
      totalAmount: unbonding.completed.totalAmount,
      validatorId: unbonding.completed.validatorId,
      firstTx:
        first && first.unbondingLockId != null && first.amount
          ? { unbondingLockId: first.unbondingLockId, amount: first.amount }
          : null,
    };
  })();

  const handleWithdraw = () => {
    if (completedUnbondingData.firstTx && completedUnbondingData.validatorId) {
      (navigation as any).navigate('WithdrawStake', {
        validatorId: completedUnbondingData.validatorId,
        unbondingLockId: completedUnbondingData.firstTx.unbondingLockId,
        amount: completedUnbondingData.firstTx.amount,
      });
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
          <Ionicons
            name="chevron-back"
            size={24}
            color={isSavings ? '#86B3F7' : COLORS.accent}
          />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Summary</Text>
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
        {isSavings ? (
          <>
            <View style={[styles.activeCard, styles.activeCardSavings]}>
              <Text style={styles.activeLabel}>Active vest</Text>
              <Text style={styles.activeDesc}>Your balance currently earning interest</Text>
              <Text style={styles.activeAmount}>
                {formatStables(currentStake)} <Text style={styles.activeUnit}>USD</Text>
              </Text>
            </View>

            {idleBalance > 0 && (
              <View style={styles.idleCard}>
                <Text style={styles.idleLabel}>Idle balance</Text>
                <Text style={styles.idleAmount}>
                  {formatStables(idleBalance)} USD
                </Text>
              </View>
            )}

            <View style={styles.statsCard}>
              <Text style={styles.statsLabel}>Interest earned</Text>
              <Text style={[styles.statsValue, { color: '#86B3F7' }]}>
                {lifetimeRewards.toFixed(4)} <Text style={styles.statsUnit}>USD</Text>
              </Text>
            </View>

            <View style={styles.infoCard}>
              <Text style={styles.infoText}>
                Your savings earn daily interest at up to{' '}
                <Text style={styles.infoHighlight}>
                  {apyLoading && perenaApy === null
                    ? '...'
                    : perenaApy
                      ? `${(perenaApy * 100).toFixed(1)}%`
                      : '14%'}
                </Text>{' '}
                APY.
              </Text>
            </View>
          </>
        ) : (
          <>
            <View style={[styles.activeCard, styles.activeCardGrowth]}>
              <Text style={styles.activeLabel}>Active vest</Text>
              <Text style={styles.activeDesc}>Your balance currently earning interest</Text>
              <Text style={styles.activeAmount}>
                {formatEarnings(currentStake)} <Text style={styles.activeUnit}>LPT</Text>
              </Text>
            </View>

            {idleBalance > 0 && (
              <View style={styles.idleCard}>
                <Text style={styles.idleLabel}>Idle balance</Text>
                <Text style={styles.idleAmount}>
                  {formatEarnings(idleBalance)} LPT
                </Text>
              </View>
            )}

            <View style={styles.statsCard}>
              <Text style={styles.statsLabel}>Interest earned</Text>
              <Text style={[styles.statsValue, { color: COLORS.accent }]}>
                {formatLifetime(lifetimeRewards)} <Text style={styles.statsUnit}>LPT</Text>
              </Text>
            </View>

            {completedUnbondingData.count > 0 && (
              <View style={styles.withdrawCard}>
                <View style={styles.withdrawHeader}>
                  <View style={styles.withdrawIconWrap}>
                    <Ionicons name="checkmark-circle" size={20} color={COLORS.accent} />
                  </View>
                  <View>
                    <Text style={styles.withdrawTitle}>Ready to withdraw</Text>
                    <Text style={styles.withdrawDesc}>Your unbonding period is complete</Text>
                  </View>
                </View>
                <View style={styles.withdrawRow}>
                  <Text style={styles.withdrawLabel}>Amount</Text>
                  <Text style={styles.withdrawAmount}>
                    {formatEarnings(completedUnbondingData.totalAmount)} LPT
                  </Text>
                </View>
                <TouchableOpacity style={styles.withdrawBtn} onPress={handleWithdraw}>
                  <Text style={styles.withdrawBtnText}>Withdraw now</Text>
                </TouchableOpacity>
              </View>
            )}

            {pendingUnbondingData.count > 0 && (
              <View style={styles.pendingCard}>
                <View style={styles.withdrawHeader}>
                  <View style={[styles.withdrawIconWrap, { backgroundColor: 'rgba(245,158,11,0.15)' }]}>
                    <Ionicons name="time" size={20} color="#f59e0b" />
                  </View>
                  <View>
                    <Text style={styles.withdrawTitle}>Unbonding in progress</Text>
                    <Text style={styles.withdrawDesc}>Funds will be available soon</Text>
                  </View>
                </View>
                <View style={styles.withdrawRow}>
                  <Text style={styles.withdrawLabel}>Amount</Text>
                  <Text style={styles.withdrawAmount}>
                    {formatEarnings(pendingUnbondingData.totalAmount)} LPT
                  </Text>
                </View>
                {pendingUnbondingData.timeRemaining && (
                  <View style={styles.withdrawRow}>
                    <Text style={styles.withdrawLabel}>Time remaining</Text>
                    <Text style={[styles.withdrawAmount, { color: '#f59e0b' }]}>
                      {pendingUnbondingData.timeRemaining}
                    </Text>
                  </View>
                )}
              </View>
            )}

            {completedUnbondingData.count === 0 && pendingUnbondingData.count === 0 && (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>No pending withdrawals at this time</Text>
              </View>
            )}
          </>
        )}
      </ScrollView>

      <HelpDrawer
        isOpen={showHelpDrawer}
        onClose={() => setShowHelpDrawer(false)}
        title={isSavings ? 'Stables Summary' : 'High Yield Summary'}
        content={
          isSavings
            ? [
                'View your stables portfolio performance.',
                'Total Rewards displays your lifetime earnings from stable savings.',
                'Withdrawals are instant with no waiting periods.',
              ]
            : [
                'Lifetime Rewards shows your total earnings from staking since you started.',
                "Lifetime Withdrawn displays the total amount you've withdrawn from your portfolio.",
                'Withdrawal in Progress indicates funds currently in the unbonding period.',
              ]
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050505' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  headerBtn: { padding: 8, minWidth: 40 },
  headerTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text },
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
  activeCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  activeCardSavings: {
    backgroundColor: '#6da7fd',
    borderWidth: 1,
    borderColor: 'rgba(134, 179, 247, 0.3)',
  },
  activeCardGrowth: {
    backgroundColor: '#0f0f0f',
    borderWidth: 1,
    borderColor: 'rgba(199, 239, 107, 0.3)',
  },
  activeLabel: { color: 'rgba(255,255,255,0.9)', fontSize: 14, marginBottom: 4 },
  activeDesc: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginBottom: 8 },
  activeAmount: { color: '#fff', fontSize: 20, fontWeight: '700' },
  activeUnit: { fontSize: 18, fontWeight: '600' },
  idleCard: {
    backgroundColor: '#0f0f0f',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  idleLabel: { color: '#9ca3af', fontSize: 14, marginBottom: 4 },
  idleAmount: { color: COLORS.text, fontSize: 16, fontWeight: '600' },
  statsCard: {
    backgroundColor: '#0f0f0f',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  statsLabel: { color: '#9ca3af', fontSize: 14, marginBottom: 8 },
  statsValue: { fontSize: 20, fontWeight: '600' },
  statsUnit: { fontSize: 14, fontWeight: '400', color: 'rgba(255,255,255,0.7)' },
  infoCard: {
    backgroundColor: '#0f0f0f',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  infoText: { color: '#9ca3af', fontSize: 12, lineHeight: 20 },
  infoHighlight: { color: 'rgba(255,255,255,0.9)', fontWeight: '500' },
  withdrawCard: {
    backgroundColor: '#0f0f0f',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(199, 239, 107, 0.2)',
  },
  withdrawHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  withdrawIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(199, 239, 107, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  withdrawTitle: { color: COLORS.text, fontSize: 16, fontWeight: '500' },
  withdrawDesc: { color: '#6b7280', fontSize: 12 },
  withdrawRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#050505',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  withdrawLabel: { color: '#9ca3af', fontSize: 14 },
  withdrawAmount: { color: COLORS.text, fontSize: 16, fontWeight: '600' },
  withdrawBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  withdrawBtnText: { color: '#000', fontSize: 16, fontWeight: '600' },
  pendingCard: {
    backgroundColor: '#0f0f0f',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  emptyCard: {
    backgroundColor: '#0f0f0f',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    alignItems: 'center',
  },
  emptyText: { color: '#9ca3af', fontSize: 14 },
});
