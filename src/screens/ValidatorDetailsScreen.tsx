/**
 * Validator Details Screen
 * Matches web ValidatorDetailsPage: chart, actions (Vest, Unvest, Withdraw, Share),
 * drawers (Help, Share, Unstake restriction, Move stake, Withdraw confirm), OTP, Success/Error.
 */
import React, { useMemo, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ChevronLeft, CircleQuestionMark, Share } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RouteProp } from '@react-navigation/native';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/types';
import { useDelegation } from '../contexts/DelegationContext';
import { useOrchestratorsContext } from '../contexts/OrchestratorContext';
import { useAuth } from '../contexts/AuthContext';
import { HelpDrawer } from '../components/ui/HelpDrawer';
import { ActionDrawer } from '../components/ui/ActionDrawer';
import { ShareDrawer } from '../components/ui/ShareDrawer';
import { SuccessDrawer } from '../components/ui/SuccessDrawer';
import { ErrorDrawer } from '../components/ui/ErrorDrawer';
import { OTPVerificationDrawer } from '../components/auth/OTPVerificationDrawer';
import { ValidatorRewardsChart } from '../components/validator/ValidatorRewardsChart';
import { formatEarnings } from '../lib/formatters';
import { getEarliestUnbondingTime } from '../lib/unbondingTime';
import { delegationService } from '../services/delegation/delegationService';
import { totpService } from '../services/totp/totpService';
import { COLORS } from '../theme/colors';

export const ValidatorDetailsScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<RootStackParamList, 'ValidatorDetails'>>();
  const navigation = useNavigation();
  const validatorId = route.params?.validatorId ?? '';

  const [showHelpDrawer, setShowHelpDrawer] = useState(false);
  const [showShareDrawer, setShowShareDrawer] = useState(false);
  const [showUnstakeRestrictionDrawer, setShowUnstakeRestrictionDrawer] = useState(false);
  const [showMoveStakeDrawer, setShowMoveStakeDrawer] = useState(false);
  const [showWithdrawConfirmDrawer, setShowWithdrawConfirmDrawer] = useState(false);
  const [showOTPDrawer, setShowOTPDrawer] = useState(false);
  const [pendingAction, setPendingAction] = useState<'moveStake' | 'rebond' | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showSuccessDrawer, setShowSuccessDrawer] = useState(false);
  const [showErrorDrawer, setShowErrorDrawer] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [rewards, setRewards] = useState<Array<{ round: string; rewardTokens: string; delegate?: string }>>([]);
  const [rewardsLoading, setRewardsLoading] = useState(false);

  const { userDelegation, delegatorTransactions, refetch } = useDelegation();
  const { orchestrators, isLoading: orchestratorsLoading } = useOrchestratorsContext();
  const { state: authState } = useAuth();

  const currentValidator = useMemo(
    () => orchestrators.find((o) => (o.address ?? (o as { id?: string }).id) === validatorId),
    [orchestrators, validatorId]
  );

  const validatorTransactions = useMemo(() => {
    if (!delegatorTransactions) {
      return { pending: [], completed: [], currentRound: 0 };
    }
    const pending =
      delegatorTransactions.pendingStakeTransactions?.filter(
        (tx) => (tx.delegate?.id ?? '') === validatorId
      ) ?? [];
    const completed =
      delegatorTransactions.completedStakeTransactions?.filter(
        (tx) => (tx.delegate?.id ?? '') === validatorId
      ) ?? [];
    const currentRound = parseInt(delegatorTransactions.currentRound || '0', 10);
    return { pending, completed, currentRound };
  }, [delegatorTransactions, validatorId]);

  const hasStakeWithValidator = Boolean(
    userDelegation &&
      userDelegation.delegate?.id === validatorId &&
      parseFloat(userDelegation.bondedAmount || '0') > 0
  );

  const justStaked = useMemo(() => {
    if (!hasStakeWithValidator) return false;
    if (userDelegation && delegatorTransactions) {
      const startRound = parseInt(userDelegation.startRound || '0', 10);
      const currentRound = parseInt(delegatorTransactions.currentRound || '0', 10);
      if (currentRound < startRound) return true;
    }
    return false;
  }, [userDelegation, delegatorTransactions, hasStakeWithValidator]);

  const hasStakeWithDifferentValidator = useMemo(() => {
    if (!userDelegation || !validatorId) return false;
    const delegateId = userDelegation.delegate?.id;
    const bondedAmount = parseFloat(userDelegation.bondedAmount || '0');
    return bondedAmount > 0 && !!delegateId && delegateId !== validatorId;
  }, [userDelegation, validatorId]);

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

  const latestRewards = useMemo(() => {
    if (!rewards.length) return [];
    const filtered = rewards
      .filter((r) => (r.delegate ?? '') === validatorId)
      .sort((a, b) => parseInt(b.round, 10) - parseInt(a.round, 10))
      .slice(0, 4)
      .reverse();
    return filtered;
  }, [rewards, validatorId]);

  const validatorName =
    (currentValidator as { ensIdentity?: { name?: string }; ensName?: string })?.ensIdentity?.name ||
    (currentValidator as { ensName?: string })?.ensName ||
    (validatorId ? `${validatorId.slice(0, 6)}...${validatorId.slice(-4)}` : 'Unknown');

  useEffect(() => {
    if (!validatorId) return;
    let cancelled = false;
    setRewardsLoading(true);
    delegationService
      .getDelegatorRewards(validatorId)
      .then((res) => {
        if (!cancelled && res.success && res.data) setRewards(res.data);
      })
      .finally(() => {
        if (!cancelled) setRewardsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [validatorId]);

  const handleStake = () => {
    if (hasStakeWithDifferentValidator) {
      setShowMoveStakeDrawer(true);
    } else {
      (navigation as any).navigate('Stake', { validatorId });
    }
  };

  const handleUnstake = () => {
    if (justStaked) {
      setShowUnstakeRestrictionDrawer(true);
    } else {
      (navigation as any).navigate('UnstakeAmount', { validatorId });
    }
  };

  const handleWithdraw = () => {
    setShowWithdrawConfirmDrawer(true);
  };

  const handleShare = () => {
    setShowShareDrawer(true);
  };

  const handleRebond = async () => {
    if (isProcessing) return;
    if (!authState.user?.wallet_id || !authState.user?.wallet_address || !validatorId) {
      setErrorMessage('Missing wallet information');
      setShowErrorDrawer(true);
      return;
    }
    const first = validatorTransactions.completed[0];
    if (!first || first.unbondingLockId == null) {
      setErrorMessage('No withdrawable tokens found');
      setShowErrorDrawer(true);
      return;
    }
    setIsProcessing(true);
    try {
      const response = await delegationService.rebond({
        delegatorAddress: authState.user.wallet_address,
        unbondingLockId: first.unbondingLockId,
        newPosPrev: '0',
        newPosNext: '0',
        walletId: authState.user.wallet_id,
      });
      if (response.success) {
        setSuccessMessage('Your tokens have been restaked successfully and will start earning rewards again.');
        setShowSuccessDrawer(true);
        setShowWithdrawConfirmDrawer(false);
        setPendingAction(null);
        await refetch();
      } else {
        setErrorMessage(response.message || response.error || 'Failed to restake tokens');
        setShowErrorDrawer(true);
        setShowWithdrawConfirmDrawer(false);
        setPendingAction(null);
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to restake tokens');
      setShowErrorDrawer(true);
      setShowWithdrawConfirmDrawer(false);
      setPendingAction(null);
    } finally {
      setIsProcessing(false);
      setPendingAction(null);
    }
  };

  const handleMoveStake = async () => {
    if (isProcessing) return;
    if (
      !authState.user?.wallet_id ||
      !authState.user?.wallet_address ||
      !validatorId ||
      !userDelegation?.delegate?.id
    ) {
      setErrorMessage('Missing required information');
      setShowErrorDrawer(true);
      return;
    }
    const bondedAmount = userDelegation.bondedAmount;
    if (!bondedAmount || parseFloat(bondedAmount) <= 0) {
      setErrorMessage('No stake to move');
      setShowErrorDrawer(true);
      return;
    }
    setIsProcessing(true);
    try {
      const response = await delegationService.moveStake({
        walletId: authState.user.wallet_id,
        walletAddress: authState.user.wallet_address,
        oldDelegate: userDelegation.delegate.id,
        newDelegate: validatorId,
        amount: bondedAmount,
      });
      if (response.success) {
        setSuccessMessage('Your stake has been successfully moved to the new validator.');
        setShowSuccessDrawer(true);
        setShowMoveStakeDrawer(false);
        setPendingAction(null);
        await refetch();
      } else {
        setErrorMessage(response.message || response.error || 'Failed to move stake');
        setShowErrorDrawer(true);
        setShowMoveStakeDrawer(false);
        setPendingAction(null);
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to move stake');
      setShowErrorDrawer(true);
      setShowMoveStakeDrawer(false);
      setPendingAction(null);
    } finally {
      setIsProcessing(false);
      setPendingAction(null);
    }
  };

  const handleOTPVerify = async (code: string) => {
    const response = await totpService.verify({ token: code });
    return response;
  };

  const handleOTPSuccess = () => {
    setShowOTPDrawer(false);
    if (!isProcessing) {
      if (pendingAction === 'moveStake') handleMoveStake();
      else if (pendingAction === 'rebond') handleRebond();
    }
  };

  const handleMoveStakeWithOTP = () => {
    setPendingAction('moveStake');
    setShowOTPDrawer(true);
  };

  const handleRebondWithOTP = () => {
    setPendingAction('rebond');
    setShowOTPDrawer(true);
  };

  const withdrawableFirst = validatorTransactions.completed[0];

  if (!validatorId) {
    navigation.goBack();
    return null;
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
            <ChevronLeft size={24} color={COLORS.accent} />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {validatorName.length > 18 ? `${validatorName.slice(0, 16)}..` : validatorName}
          </Text>
          <TouchableOpacity onPress={() => setShowHelpDrawer(true)} style={styles.helpBtn}>
            <CircleQuestionMark size={16} color="#86B3F7" />
          </TouchableOpacity>
        </View>

        <View style={styles.totalStakeSection}>
          <Text style={styles.totalStakeLabel}>Total Stake</Text>
          <Text style={styles.totalStakeValue}>
            {currentValidator?.totalStake
              ? Math.round(parseFloat(String(currentValidator.totalStake))).toLocaleString()
              : '0'}{' '}
            LPT
          </Text>
        </View>

        <ValidatorRewardsChart rewards={latestRewards} isLoading={orchestratorsLoading || rewardsLoading} />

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
            <Text style={[styles.actionLabel, !hasStakeWithValidator && styles.actionLabelDisabled]}>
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
            <Text style={[styles.actionLabel, !hasWithdrawableAmount && styles.actionLabelDisabled]}>
              Withdraw
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionBtn} onPress={handleShare}>
            <Share size={20} color={COLORS.accent} />
            <Text style={styles.actionLabel}>Share</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.aboutSection}>
          {hasStakeWithValidator && (
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Your staked amount</Text>
              <Text style={styles.infoValue}>{formatEarnings(totalStakedAmount)} LPT</Text>
            </View>
          )}
          {hasWithdrawableAmount && (
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Ready to withdraw</Text>
              <Text style={styles.infoValue}>{formatEarnings(totalWithdrawableAmount)} LPT</Text>
            </View>
          )}
          {hasPendingUnbonding && (
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Unbonding in progress</Text>
              <Text style={styles.infoValue}>{formatEarnings(totalPendingAmount)} LPT</Text>
              {unbondingTimeRemaining && (
                <Text style={styles.infoSubtext}>{unbondingTimeRemaining}</Text>
              )}
            </View>
          )}
          {!hasStakeWithValidator && !hasWithdrawableAmount && !hasPendingUnbonding && (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No position with this validator</Text>
              <Text style={styles.emptySubtext}>Stake LPT to start earning rewards</Text>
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
          "APY shows your potential earnings, total stake shows community trust, and fees show the validator's charge.",
          "Click 'Stake' to start earning or 'Unstake' to remove your current stake.",
        ]}
      />

      <ShareDrawer
        isOpen={showShareDrawer}
        onClose={() => setShowShareDrawer(false)}
        validatorName={validatorName}
        validatorId={validatorId}
      />

      <HelpDrawer
        isOpen={showUnstakeRestrictionDrawer}
        onClose={() => setShowUnstakeRestrictionDrawer(false)}
        title="Cannot unstake yet"
        content={[
          'You just staked in this round and cannot unstake until the next round begins.',
          'Please wait for the next round before you can unstake your tokens.',
          'You can see the current round (payout time) in the portfolio page.',
        ]}
      />

      <ActionDrawer
        isOpen={showMoveStakeDrawer}
        onClose={() => !isProcessing && setShowMoveStakeDrawer(false)}
        title="Move your stake?"
        content={[
          "You already have a stake with another validator. You can only stake to one validator at a time.",
          "To stake with this validator, you'll need to move your stake from your current validator.",
        ]}
        actions={[
          {
            label: 'Move stake',
            onClick: handleMoveStakeWithOTP,
            confirmation: {
              title: 'Are you sure?',
              message:
                'Are you sure you want to move your stake? This will move your tokens to this new validator.',
              confirmLabel: 'Yes, move stake',
              cancelLabel: 'Go back',
            },
          },
          { label: 'Got it', onClick: () => setShowMoveStakeDrawer(false), variant: 'secondary' },
        ]}
        isProcessing={isProcessing}
      />

      <ActionDrawer
        isOpen={showWithdrawConfirmDrawer}
        onClose={() => !isProcessing && setShowWithdrawConfirmDrawer(false)}
        title="Withdraw or restake?"
        content={[
          'You have unstaked tokens ready to withdraw.',
          'You can proceed to withdraw them to your wallet, or restake them with this validator to continue earning rewards.',
        ]}
        actions={[
          {
            label: 'Proceed to withdraw',
            onClick: () => {
              setShowWithdrawConfirmDrawer(false);
              if (withdrawableFirst?.unbondingLockId != null && withdrawableFirst?.amount) {
                (navigation as any).navigate('WithdrawStake', {
                  validatorId,
                  unbondingLockId: withdrawableFirst.unbondingLockId,
                  amount: withdrawableFirst.amount,
                });
              }
            },
          },
          {
            label: 'Restake',
            onClick: handleRebondWithOTP,
            variant: 'secondary',
            confirmation: {
              title: 'Are you sure?',
              message:
                'Are you sure you want to restake your tokens with this validator? They will be staked again and start earning rewards.',
              confirmLabel: 'Yes, restake',
              cancelLabel: 'Go back',
            },
          },
        ]}
        isProcessing={isProcessing}
      />

      <SuccessDrawer
        isOpen={showSuccessDrawer}
        onClose={() => setShowSuccessDrawer(false)}
        title="Success!"
        message={successMessage}
      />

      <ErrorDrawer
        isOpen={showErrorDrawer}
        onClose={() => setShowErrorDrawer(false)}
        title="Something went wrong"
        message={errorMessage}
      />

      <OTPVerificationDrawer
        isOpen={showOTPDrawer}
        onClose={() => {
          setShowOTPDrawer(false);
          setPendingAction(null);
        }}
        onVerify={handleOTPVerify}
        onSuccess={handleOTPSuccess}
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
    paddingHorizontal: 0,
    paddingVertical: 16,
  },
  headerBtn: { padding: 8, minWidth: 40 },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
    flex: 1,
    textAlign: 'center',
  },
  helpBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2a2a2a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 24, paddingBottom: 40 },
  totalStakeSection: { alignItems: 'center', paddingVertical: 24 },
  totalStakeLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 14, marginBottom: 8 },
  totalStakeValue: { color: COLORS.text, fontSize: 24, fontWeight: '700' },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 24,
  },
  actionBtn: {
    width: 72,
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
