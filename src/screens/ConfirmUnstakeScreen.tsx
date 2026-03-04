import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ChevronLeft } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RouteProp } from '@react-navigation/native';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../contexts/AuthContext';
import { useWallet } from '../contexts/WalletContext';
import { useDelegation } from '../contexts/DelegationContext';
import { delegationService } from '../services/delegation/delegationService';
import { totpService } from '../services/totp/totpService';
import { getCurrencySymbol } from '../hooks/usePrices';
import { usePrices } from '../hooks/usePrices';
import { COLORS } from '../theme/colors';

export const ConfirmUnstakeScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<RootStackParamList, 'ConfirmUnstake'>>();
  const navigation = useNavigation();
  const validatorId = route.params?.validatorId ?? '';
  const amount = route.params?.amount ?? '0';
  const { state } = useAuth();
  const { refetch: refetchWallet } = useWallet();
  const { refetch: refetchDelegation } = useDelegation();
  const { prices } = usePrices();

  const amountNum = parseFloat(amount.replace(/,/g, '')) || 0;
  const fiatValue = amountNum * (prices.lpt || 0);
  const userCurrency = state.user?.fiat_type || 'NGN';
  const currencySymbol = getCurrencySymbol(userCurrency);
  const fiatDisplay = userCurrency.toUpperCase() === 'NGN' ? fiatValue * (prices.ngn || 0) : fiatValue;

  const [isProcessing, setIsProcessing] = useState(false);
  const [showOTPModal, setShowOTPModal] = useState(false);
  const [otpCode, setOtpCode] = useState('');

  const handleProceed = () => {
    doUnstake();
  };

  const handleOTPSubmit = async () => {
    if (otpCode.length < 6) {
      Alert.alert('Error', 'Please enter a valid 6-digit code');
      return;
    }
    const verifyRes = await totpService.verify({ token: otpCode });
    if (verifyRes.success) {
      setShowOTPModal(false);
      setOtpCode('');
      doUnstake();
    } else {
      Alert.alert('Error', verifyRes.error ?? 'Invalid OTP');
    }
  };

  const doUnstake = async () => {
    if (!state.user?.wallet_id || !state.user?.wallet_address) {
      Alert.alert('Error', 'Wallet not found');
      return;
    }
    setIsProcessing(true);
    const res = await delegationService.unbond({
      walletId: state.user.wallet_id,
      walletAddress: state.user.wallet_address,
      amount: amount.replace(/,/g, ''),
    });
    setIsProcessing(false);
    if (res.success) {
      await Promise.all([refetchWallet(), refetchDelegation()]);
      Alert.alert('Success', "You've unstaked successfully. Funds will be available after the unbonding period.", [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } else {
      const err = (res.error ?? '').toLowerCase();
      if (err.includes('otp') || err.includes('totp') || err.includes('2fa') || err.includes('authenticator')) {
        setShowOTPModal(true);
      } else {
        Alert.alert('Error', res.error ?? 'Failed to unstake');
      }
    }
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
          <Text style={styles.headerTitle}>Confirm Unstake</Text>
          <View style={styles.headerBtn} />
        </View>
        <View style={styles.amountSection}>
          <Text style={styles.amountText}>{amount} LPT</Text>
          <Text style={styles.fiatText}>≈ {currencySymbol}{fiatDisplay.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
        </View>

        <View style={styles.detailsCard}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>From</Text>
            <Text style={styles.detailValue}>{validatorId.slice(0, 6)}...{validatorId.slice(-4)}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>To</Text>
            <Text style={styles.detailValue}>{state.user?.wallet_address?.slice(0, 6)}...{state.user?.wallet_address?.slice(-4)}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>You will receive</Text>
            <Text style={[styles.detailValue, { color: COLORS.accent }]}>{amountNum.toLocaleString()} LPT</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.primaryBtn, isProcessing && styles.primaryBtnDisabled]}
          onPress={handleProceed}
          disabled={isProcessing}
        >
          {isProcessing ? (
            <ActivityIndicator color="#000" />
          ) : (
            <Text style={styles.primaryBtnText}>Unstake</Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={showOTPModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Enter OTP</Text>
            <Text style={styles.modalSubtitle}>Enter the 6-digit code from your authenticator app</Text>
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
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => { setShowOTPModal(false); setOtpCode(''); }}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalConfirmBtn} onPress={handleOTPSubmit}>
                <Text style={styles.modalConfirmText}>Verify</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  headerBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 24, paddingBottom: 40 },
  amountSection: { alignItems: 'center', paddingVertical: 24 },
  amountText: { fontSize: 32, fontWeight: '700', color: COLORS.text },
  fiatText: { color: 'rgba(255,255,255,0.7)', fontSize: 16, marginTop: 8 },
  detailsCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#2a2a2a' },
  detailLabel: { color: '#9ca3af', fontSize: 14 },
  detailValue: { color: COLORS.text, fontSize: 14, fontWeight: '500' },
  primaryBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryBtnDisabled: { opacity: 0.5 },
  primaryBtnText: { color: '#000', fontSize: 16, fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 24 },
  modalContent: { backgroundColor: '#1a1a1a', borderRadius: 16, padding: 24, borderWidth: 1, borderColor: '#2a2a2a' },
  modalTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text, marginBottom: 8 },
  modalSubtitle: { color: '#9ca3af', fontSize: 14, marginBottom: 20 },
  otpInput: {
    backgroundColor: '#0a0a0a',
    borderRadius: 12,
    padding: 16,
    color: COLORS.text,
    fontSize: 24,
    letterSpacing: 8,
    textAlign: 'center',
    marginBottom: 24,
  },
  modalButtons: { flexDirection: 'row', gap: 12 },
  modalCancelBtn: { flex: 1, paddingVertical: 14, alignItems: 'center', borderRadius: 12, borderWidth: 1, borderColor: '#2a2a2a' },
  modalCancelText: { color: COLORS.text, fontSize: 16 },
  modalConfirmBtn: { flex: 1, paddingVertical: 14, alignItems: 'center', borderRadius: 12, backgroundColor: COLORS.accent },
  modalConfirmText: { color: '#000', fontSize: 16, fontWeight: '600' },
});
