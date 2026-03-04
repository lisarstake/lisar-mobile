import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import { ChevronLeft, CircleQuestionMark, Info } from 'lucide-react-native';
import Highyield1Svg from '../../assets/highyield-1.svg';
import { env } from '../config/env';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RouteProp } from '@react-navigation/native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { usePortfolio, type StakeEntry } from '../contexts/PortfolioContext';
import { useWallet } from '../contexts/WalletContext';
import { useTransactions } from '../contexts/TransactionContext';
import { HelpDrawer } from '../components/ui/HelpDrawer';
import { ErrorDrawer } from '../components/ui/ErrorDrawer';
import { SuccessDrawer } from '../components/ui/SuccessDrawer';
import { formatEarnings, formatStables } from '../lib/formatters';
import { perenaService } from '../services/perena/perenaService';
import { mapleService } from '../services/maple/mapleService';
import { totpService } from '../services/totp/totpService';
import { walletService } from '../services/wallet/walletService';
import { COLORS } from '../theme/colors';

type Params = { walletType?: 'savings' | 'staking' };

export const PortfolioPositionsScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<{ PortfolioPositions: Params }, 'PortfolioPositions'>>();
  const navigation = useNavigation();
  const walletType = route.params?.walletType ?? 'staking';
  const isSavings = walletType === 'savings';

  const [showHelpDrawer, setShowHelpDrawer] = useState(false);
  const [showPositionDrawer, setShowPositionDrawer] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<StakeEntry | null>(null);
  const [showOTPModal, setShowOTPModal] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showErrorDrawer, setShowErrorDrawer] = useState(false);
  const [showSuccessDrawer, setShowSuccessDrawer] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const { stakeEntries, isLoading, setMode, refetch: refetchPortfolio } = usePortfolio();
  const { refetch: refetchWallet } = useWallet();
  const { refetch: refetchTransactions } = useTransactions();

  useEffect(() => {
    setMode(isSavings ? 'savings' : 'staking');
  }, [isSavings, setMode]);

  const handleEntryPress = (entry: StakeEntry) => {
    if (entry.isSavings) {
      setSelectedEntry(entry);
      setShowPositionDrawer(true);
    } else {
      (navigation as any).navigate('ValidatorDetails', { validatorId: entry.id });
    }
  };

  const handleRedeemPress = () => {
    setShowOTPModal(true);
    setOtpCode('');
  };

  const handleOTPSubmit = async () => {
    if (otpCode.length < 6) {
      Alert.alert('Error', 'Please enter a valid 6-digit code');
      return;
    }
    const verifyRes = await totpService.verify({ token: otpCode });
    if (!verifyRes.success) {
      Alert.alert('Error', verifyRes.error ?? 'Invalid OTP');
      return;
    }
    setShowOTPModal(false);
    setOtpCode('');
    await doRedeem();
  };

  const doRedeem = async () => {
    if (!selectedEntry) return;
    const isMaple = selectedEntry.name.toLowerCase().includes('maple');
    setIsProcessing(true);
    try {
      if (isMaple) {
        const ethWalletResp = await walletService.getPrimaryWallet('ethereum');
        if (!ethWalletResp.success || !ethWalletResp.wallet) {
          setErrorMessage('Ethereum wallet not found. Please create a wallet first.');
          setShowErrorDrawer(true);
          return;
        }
        const { wallet_address: ethAddress, wallet_id: ethWalletId } = ethWalletResp.wallet;
        const maplePoolId = env.MAPLE_USDC_POOL_ID;
        const positionsResp = await mapleService.getPositions(ethAddress, maplePoolId);

        if (
          !positionsResp.success ||
          !positionsResp.data?.hasPositions ||
          !positionsResp.data.positions ||
          positionsResp.data.positions.length === 0
        ) {
          setErrorMessage('No positions found. Please try again.');
          setShowErrorDrawer(true);
          return;
        }

        const totalShares = positionsResp.data.positions.reduce(
          (sum, position) =>
            sum + (parseFloat(position.redeemableSharesRaw || '0') || 0),
          0
        );
        if (totalShares <= 0) {
          setErrorMessage('No shares available for withdrawal.');
          setShowErrorDrawer(true);
          return;
        }

        const redeemResp = await mapleService.requestRedeem({
          walletId: ethWalletId,
          walletAddress: ethAddress,
          poolAddress: maplePoolId,
          shares: totalShares.toString(),
        });

        if (redeemResp.success) {
          setSuccessMessage(
            'Withdrawal request submitted successfully. Your funds will be available after processing.'
          );
          setShowSuccessDrawer(true);
          await Promise.all([refetchWallet(), refetchPortfolio(), refetchTransactions()]);
        } else {
          setErrorMessage(redeemResp.error ?? 'Failed to request withdrawal. Please try again.');
          setShowErrorDrawer(true);
        }
      } else {
        const walletResp = await walletService.getPrimaryWallet('solana');
        if (!walletResp.success || !walletResp.wallet) {
          setErrorMessage('Solana wallet not found. Please create a wallet first.');
          setShowErrorDrawer(true);
          return;
        }
        const burnRes = await perenaService.burn({
          walletId: walletResp.wallet.wallet_id,
          walletAddress: walletResp.wallet.wallet_address,
          usdStarAmount: selectedEntry.yourStake,
        });
        if (burnRes.success) {
          setSuccessMessage('Withdrawal successful! Your USDC will be available in your wallet shortly.');
          setShowSuccessDrawer(true);
          await Promise.all([refetchWallet(), refetchPortfolio(), refetchTransactions()]);
        } else {
          setErrorMessage(burnRes.error ?? 'Failed to withdraw. Please try again.');
          setShowErrorDrawer(true);
        }
      }
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : 'An error occurred. Please try again.');
      setShowErrorDrawer(true);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClosePositionDrawer = () => {
    if (!isProcessing) {
      setShowPositionDrawer(false);
      setSelectedEntry(null);
    }
  };

  const handleSuccessClose = () => {
    setShowSuccessDrawer(false);
    setShowPositionDrawer(false);
    setSelectedEntry(null);
  };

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
          <Text style={styles.headerTitle}>My Vest</Text>
          <TouchableOpacity
            onPress={() => setShowHelpDrawer(true)}
            style={styles.helpBtn}
          >
            <CircleQuestionMark size={16} color="#86B3F7" />
          </TouchableOpacity>
        </View>
        <Text style={styles.sectionTitle}>Active vests</Text>

        {isLoading ? (
          <View style={styles.skeletonCard}>
            <View style={styles.skeletonAvatar} />
            <View style={styles.skeletonText} />
          </View>
        ) : stakeEntries.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconWrap}>
              <Info size={48} color="#86B3F7" />
            </View>
            <Text style={styles.emptyTitle}>No active positions</Text>
            <Text style={styles.emptyDesc}>
              You don't have any active positions yet.
            </Text>
          </View>
        ) : (
          stakeEntries.map((entry) => {
            const isPerena = entry.name.toLowerCase().includes('perena');
            const isMaple = entry.name.toLowerCase().includes('maple');
            const displayName = isMaple
              ? 'USD Base'
              : isPerena
                ? 'USD Plus'
                : entry.name.length > 20
                  ? `${entry.name.substring(0, 16)}..`
                  : entry.name;
            return (
              <TouchableOpacity
                key={entry.id}
                style={styles.entryCard}
                onPress={() => handleEntryPress(entry)}
                activeOpacity={0.7}
              >
                <View style={styles.entryRow}>
                  <View style={styles.entryLeft}>
                    <View style={styles.entryAvatar}>
                      {isPerena ? (
                        <Image
                          source={{ uri: `${env.WEB_APP_URL}/perena2.png` }}
                          style={styles.entryAvatarImg}
                          resizeMode="contain"
                        />
                      ) : isMaple ? (
                        <Image
                          source={{ uri: `${env.WEB_APP_URL}/maple.svg` }}
                          style={styles.entryAvatarImg}
                          resizeMode="contain"
                        />
                      ) : (
                        <Highyield1Svg width={40} height={40} />
                      )}
                    </View>
                    <View>
                      <Text style={styles.entryName} numberOfLines={1}>
                        {displayName}
                      </Text>
                      <Text style={styles.entryStake}>
                        {entry.isSavings
                          ? formatStables(entry.yourStake)
                          : formatEarnings(entry.yourStake)}{' '}
                        {entry.isSavings ? 'USDC' : 'LPT'}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.entryRight}>
                    <Text
                      style={[
                        styles.entryApy,
                        { color: entry.isSavings ? '#86B3F7' : COLORS.accent },
                      ]}
                    >
                      {(entry.apy * 100).toFixed(1)}% APY
                    </Text>
                    <Text style={styles.entryFee}>{(entry.fee * 100).toFixed(1)}% fee</Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      <HelpDrawer
        isOpen={showHelpDrawer}
        onClose={() => setShowHelpDrawer(false)}
        title="My Vests"
        content={[
          'View all your active vests across different validators.',
          'Each position shows the validator name, your staked amount, APY, and fee.',
          'Tap to view detailed information and manage your vest.',
        ]}
      />

      {/* Position Drawer - Unvesting (burn USD* → USDC in wallet) */}
      {selectedEntry && (
        <Modal
          visible={showPositionDrawer}
          transparent
          animationType="slide"
          onRequestClose={handleClosePositionDrawer}
        >
          <View style={styles.drawerOverlay}>
            <TouchableOpacity
              style={styles.drawerBackdrop}
              activeOpacity={1}
              onPress={handleClosePositionDrawer}
            />
            <View style={styles.drawerContent}>
              <View style={styles.drawerHandle} />
              <Text style={styles.drawerTitle}>
                {selectedEntry.name.toLowerCase().includes('perena') ? 'USD Plus' : 'USD Base'}
              </Text>
              <View style={styles.drawerInfo}>
                <View style={styles.drawerRow}>
                  <Text style={styles.drawerLabel}>Vested Amount</Text>
                  <Text style={styles.drawerValue}>
                    {formatStables(selectedEntry.yourStake)} USDC
                  </Text>
                </View>
                <View style={styles.drawerRow}>
                  <Text style={styles.drawerLabel}>APY</Text>
                  <Text style={styles.drawerValue}>
                    {(selectedEntry.apy * 100).toFixed(1)}%
                  </Text>
                </View>
                <View style={styles.drawerRow}>
                  <Text style={styles.drawerLabel}>Fee</Text>
                  <Text style={styles.drawerValue}>
                    {(selectedEntry.fee * 100).toFixed(1)}%
                  </Text>
                </View>
                <Text style={styles.drawerHint}>
                  Withdrawals are processed instantly within minutes
                </Text>
              </View>
              <TouchableOpacity
                style={[
                  styles.redeemBtn,
                  isProcessing && styles.redeemBtnDisabled,
                ]}
                onPress={handleRedeemPress}
                disabled={isProcessing}
              >
                {isProcessing ? (
                  <ActivityIndicator color="#000" />
                ) : (
                  <Text style={styles.redeemBtnText}>Redeem</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* OTP Modal */}
      <Modal visible={showOTPModal} transparent animationType="fade">
        <View style={styles.otpOverlay}>
          <View style={styles.otpContent}>
            <Text style={styles.otpTitle}>Secure Withdrawal</Text>
            <Text style={styles.otpDesc}>
              Enter the 6-digit code from your Authenticator App to proceed.
            </Text>
            <TextInput
              style={styles.otpInput}
              value={otpCode}
              onChangeText={setOtpCode}
              placeholder="000000"
              placeholderTextColor="#6b7280"
              keyboardType="number-pad"
              maxLength={6}
              autoFocus
            />
            <View style={styles.otpButtons}>
              <TouchableOpacity
                style={styles.otpCancelBtn}
                onPress={() => {
                  setShowOTPModal(false);
                  setOtpCode('');
                }}
              >
                <Text style={styles.otpCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.otpConfirmBtn}
                onPress={handleOTPSubmit}
              >
                <Text style={styles.otpConfirmText}>Verify</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <ErrorDrawer
        isOpen={showErrorDrawer}
        onClose={() => setShowErrorDrawer(false)}
        message={errorMessage}
      />

      <SuccessDrawer
        isOpen={showSuccessDrawer}
        onClose={handleSuccessClose}
        title="Withdrawal Successful!"
        message={successMessage}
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
    paddingHorizontal: 0,
    paddingVertical: 16,
  },
  headerBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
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
  sectionTitle: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 16,
    paddingHorizontal: 8,
  },
  entryCard: {
    backgroundColor: '#0f0f0f',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  entryLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  entryAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2a2a2a',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  entryAvatarImg: { width: 40, height: 40 },
  entryAvatarText: { color: COLORS.accent, fontSize: 16, fontWeight: '600' },
  entryName: { color: '#f3f4f6', fontSize: 16, fontWeight: '500', maxWidth: 140 },
  entryStake: { color: '#9ca3af', fontSize: 12, marginTop: 2 },
  entryRight: { alignItems: 'flex-end' },
  entryApy: { fontSize: 14, fontWeight: '500' },
  entryFee: { color: '#9ca3af', fontSize: 12, marginTop: 2 },
  skeletonCard: {
    backgroundColor: '#0f0f0f',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  skeletonAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2a2a2a',
  },
  skeletonText: {
    flex: 1,
    height: 24,
    backgroundColor: '#2a2a2a',
    borderRadius: 4,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyIconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#2a2a2a',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: { color: COLORS.text, fontSize: 18, fontWeight: '600', marginBottom: 8 },
  emptyDesc: { color: '#9ca3af', fontSize: 14, textAlign: 'center' },
  drawerOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  drawerBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  drawerContent: {
    backgroundColor: '#1a1a1a',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 40,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  drawerHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#4b5563',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  drawerTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 20,
  },
  drawerInfo: {
    backgroundColor: '#0f0f0f',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  drawerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  drawerLabel: { color: '#9ca3af', fontSize: 14 },
  drawerValue: { color: COLORS.text, fontSize: 16, fontWeight: '600' },
  drawerHint: {
    color: '#6b7280',
    fontSize: 12,
    marginTop: 8,
  },
  redeemBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  redeemBtnDisabled: {
    backgroundColor: '#636363',
    opacity: 0.7,
  },
  redeemBtnText: { color: '#000', fontSize: 18, fontWeight: '600' },
  otpOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    padding: 24,
  },
  otpContent: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  otpTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  otpDesc: {
    color: '#9ca3af',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
  },
  otpInput: {
    backgroundColor: '#0f0f0f',
    borderRadius: 12,
    padding: 16,
    fontSize: 24,
    letterSpacing: 8,
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  otpButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  otpCancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.accent,
    alignItems: 'center',
  },
  otpCancelText: { color: COLORS.accent, fontSize: 16, fontWeight: '600' },
  otpConfirmBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
  },
  otpConfirmText: { color: '#000', fontSize: 16, fontWeight: '600' },
});
