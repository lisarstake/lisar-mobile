import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  Image,
} from 'react-native';
import { ChevronLeft, CircleQuestionMark, Wallet2 } from 'lucide-react-native';
import { env } from '../config/env';
import Highyield1Svg from '../../assets/highyield-1.svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RouteProp } from '@react-navigation/native';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../contexts/AuthContext';
import { useWallet } from '../contexts/WalletContext';
import { usePrices } from '../hooks/usePrices';
import { getCurrencySymbol } from '../hooks/usePrices';
import { useStablesApy } from '../hooks/useStablesApy';
import { perenaService } from '../services/perena/perenaService';
import { formatNumber, parseFormattedNumber } from '../lib/formatters';
import { COLORS } from '../theme/colors';

const PRESET_AMOUNTS = ['10', '50', '100'];

export const SaveScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<RootStackParamList, 'Save'>>();
  const navigation = useNavigation<import('@react-navigation/native-stack').NativeStackNavigationProp<RootStackParamList>>();
  const provider = route.params?.provider ?? 'perena';
  const tierTitle = route.params?.tierTitle ?? 'USD Plus';
  const { state } = useAuth();
  const { prices } = usePrices();
  const { perena: perenaApy, maple: mapleApy, isLoading: apyLoading } = useStablesApy();
  const { stablesBalance, refetch: refetchWallet } = useWallet();

  const userCurrency = (state.user?.fiat_type || 'NGN').toUpperCase();
  const currencySymbol = getCurrencySymbol(userCurrency);

  const [usdcAmount, setUsdcAmount] = useState('0');
  const [isSaving, setIsSaving] = useState(false);
  const [showHelpDrawer, setShowHelpDrawer] = useState(false);
  const [showConfirmDrawer, setShowConfirmDrawer] = useState(false);
  const [showErrorDrawer, setShowErrorDrawer] = useState(false);
  const [showSuccessDrawer, setShowSuccessDrawer] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const walletBalance = stablesBalance ?? 0;
  const numericAmount = parseFloat(parseFormattedNumber(usdcAmount)) || 0;
  const hasInsufficientFunds = numericAmount > 0 && numericAmount > walletBalance;

  const fiatEquivalent = useMemo(() => {
    if (numericAmount <= 0) return 0;
    const ngnRate = prices.ngn || 1;
    return userCurrency === 'NGN' ? numericAmount * ngnRate : numericAmount;
  }, [numericAmount, userCurrency, prices.ngn]);

  const handleAmountSelect = (amount: string) => {
    setUsdcAmount(parseFormattedNumber(amount));
  };

  const handleMaxClick = () => {
    const buffer = Math.max(0.001, walletBalance * 0.0001);
    setUsdcAmount(String(Math.max(0, walletBalance - buffer)));
  };

  const handleProceed = () => {
    if (hasInsufficientFunds) {
      navigation.navigate('Deposit', {
        walletType: 'savings',
        presetAmount: numericAmount,
        provider: 'perena',
        tierTitle: 'USD Plus',
      });
      return;
    }
    setShowConfirmDrawer(true);
  };

  const handleVest = async () => {
    setIsSaving(true);
    if (!usdcAmount || numericAmount <= 0) {
      setErrorMessage('Please enter a valid amount to vest.');
      setShowErrorDrawer(true);
      setIsSaving(false);
      return;
    }
    if (!state.user?.wallet_id || !state.user?.wallet_address) {
      setErrorMessage('Wallet not found. Please create a wallet first.');
      setShowErrorDrawer(true);
      setIsSaving(false);
      return;
    }
    try {
      const res = await perenaService.mint({
        walletId: state.user.wallet_id,
        walletAddress: state.user.wallet_address,
        usdcAmount: numericAmount,
      });
      if (res.success) {
        setSuccessMessage('Rewards will begin accruing daily at the current APY.');
        setShowSuccessDrawer(true);
        setShowConfirmDrawer(false);
        await refetchWallet();
      } else {
        setErrorMessage(res.error ?? 'Sorry, something went wrong. Please try again.');
        setShowErrorDrawer(true);
      }
    } catch {
      setErrorMessage('Sorry, something went wrong. Please try again.');
      setShowErrorDrawer(true);
    } finally {
      setIsSaving(false);
    }
  };

  const apyText =
    provider === 'maple'
      ? `USD Base - Up to ${apyLoading && mapleApy === null ? '...' : mapleApy ? (mapleApy * 100).toFixed(1) : '6.5'}% APY`
      : `USD Plus - Up to ${apyLoading && perenaApy === null ? '...' : perenaApy ? (perenaApy * 100).toFixed(1) : '14'}% APY`;

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
            <ChevronLeft size={24} color="#86B3F7" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Vest</Text>
          <TouchableOpacity style={styles.helpBtn} onPress={() => setShowHelpDrawer(true)}>
            <CircleQuestionMark size={16} color="#86B3F7" />
          </TouchableOpacity>
        </View>

        {/* Provider indicator - match web: image perena2.png / maple (highyield-1) */}
        {provider && tierTitle && (
          <View style={styles.providerCard}>
            <View style={styles.providerRow}>
              {provider === 'maple' ? (
                <View style={styles.providerImgWrap}>
                  <Highyield1Svg width={32} height={32} />
                </View>
              ) : (
                <Image
                  source={{ uri: `${env.WEB_APP_URL}/perena2.png` }}
                  style={styles.providerImg}
                  resizeMode="contain"
                />
              )}
              <View>
                <Text style={styles.providerTitle}>{tierTitle}</Text>
                <Text style={styles.providerApy}>{apyText}</Text>
              </View>
            </View>
          </View>
        )}

        {/* Amount input */}
        <View style={styles.amountSection}>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              value={usdcAmount ? formatNumber(usdcAmount) : ''}
              onChangeText={(t) => {
                const raw = parseFormattedNumber(t);
                setUsdcAmount(raw.replace(/[^0-9.]/g, ''));
              }}
              placeholder="USDC"
              placeholderTextColor="#6b7280"
              keyboardType="decimal-pad"
            />
            <TouchableOpacity onPress={handleMaxClick} style={styles.maxBtn}>
              <Text style={styles.maxText}>Max</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.fiatHint}>
            ≈ {currencySymbol}
            {fiatEquivalent.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </Text>
        </View>

        {/* Preset amounts */}
        <View style={styles.presetRow}>
          {PRESET_AMOUNTS.map((amount) => {
            const isActive =
              usdcAmount === amount || parseFloat(usdcAmount || '0') === parseFloat(amount);
            return (
              <TouchableOpacity
                key={amount}
                style={[styles.presetBtn, isActive && styles.presetBtnActive]}
                onPress={() => handleAmountSelect(amount)}
              >
                <Text style={[styles.presetText, isActive && styles.presetTextActive]}>
                  {(amount)} USD
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Wallet balance */}
        <Text style={styles.balanceLabel}>Wallet balance</Text>
        <View style={styles.balanceCard}>
          <Wallet2 size={20} color="#86B3F7" />
          <Text style={styles.balanceValue}>
            {walletBalance.toLocaleString(undefined, { maximumFractionDigits: 4 })} USDC
          </Text>
        </View>
        {hasInsufficientFunds && (
          <Text style={styles.insufficientText}>
            Insufficient funds, please top up your balance to continue
          </Text>
        )}
      </ScrollView>

      {/* Proceed button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[
            styles.primaryBtn,
            (!usdcAmount || numericAmount <= 0 || isSaving) && styles.primaryBtnDisabled,
          ]}
          onPress={handleProceed}
          disabled={!usdcAmount || numericAmount <= 0 || isSaving}
        >
          {isSaving ? (
            <View style={styles.processingRow}>
              <ActivityIndicator size="small" color="#000" />
              <Text style={styles.primaryBtnText}>Processing..</Text>
            </View>
          ) : hasInsufficientFunds ? (
            <Text style={styles.primaryBtnText}>Top up balance</Text>
          ) : (
            <Text style={styles.primaryBtnText}>Vest</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Help Drawer */}
      <Modal visible={showHelpDrawer} transparent animationType="slide">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowHelpDrawer(false)}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Vesting Guide</Text>
            <Text style={styles.modalText}>Vest your funds to start earning rewards.</Text>
            <Text style={styles.modalText}>
              Use your existing wallet balance, or top up your balance
            </Text>
            <Text style={styles.modalText}>
              Review all details before confirming your save to ensure everything is correct.
            </Text>
            <TouchableOpacity style={styles.modalClose} onPress={() => setShowHelpDrawer(false)}>
              <Text style={styles.modalCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Confirm Drawer */}
      <Modal visible={showConfirmDrawer} transparent animationType="slide">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => !isSaving && setShowConfirmDrawer(false)}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Proceed to Vest</Text>
            <Text style={styles.modalText}>
              You are about to vest {formatNumber(usdcAmount.replace(/,/g, ''))} USDC
              {provider ? ` on ${provider === 'maple' ? 'USD Base' : 'USD Plus'}` : ''}.
            </Text>
            <Text style={styles.modalText}>
              Once confirmed you will begin earning rewards daily at the current APY.
            </Text>
            <TouchableOpacity
              style={[styles.confirmBtn, isSaving && styles.confirmBtnDisabled]}
              onPress={handleVest}
              disabled={isSaving}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color="#000" />
              ) : (
                <Text style={styles.confirmBtnText}>Vest</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => !isSaving && setShowConfirmDrawer(false)}
              disabled={isSaving}
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Error Drawer */}
      <Modal visible={showErrorDrawer} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowErrorDrawer(false)}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Something went wrong</Text>
            <Text style={styles.modalText}>{errorMessage}</Text>
            <TouchableOpacity style={styles.modalClose} onPress={() => setShowErrorDrawer(false)}>
              <Text style={styles.modalCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Success Drawer - then navigate to Portfolio */}
      <Modal visible={showSuccessDrawer} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => {
            setShowSuccessDrawer(false);
            navigation.navigate('Portfolio', { walletType: 'savings' });
          }}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Vesting Successful!</Text>
            <Text style={styles.modalText}>{successMessage}</Text>
            <TouchableOpacity
              style={styles.modalClose}
              onPress={() => {
                setShowSuccessDrawer(false);
                navigation.navigate('Portfolio', { walletType: 'savings' });
              }}
            >
              <Text style={styles.modalCloseText}>OK</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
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
  helpBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#2a2a2a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 24, paddingBottom: 24 },
  providerCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  providerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  providerImgWrap: { width: 32, height: 32, borderRadius: 8, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
  providerImg: { width: 32, height: 32, borderRadius: 8 },
  providerTitle: { color: 'rgba(255,255,255,0.9)', fontSize: 14, fontWeight: '500' },
  providerApy: { color: '#9ca3af', fontSize: 12, marginTop: 4 },
  amountSection: { paddingVertical: 20 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 12,
    gap: 12,
  },
  input: { flex: 1, color: COLORS.text, fontSize: 18, fontWeight: '500', padding: 0 },
  maxBtn: { paddingVertical: 4, paddingHorizontal: 8 },
  maxText: { color: '#86B3F7', fontSize: 14, fontWeight: '500' },
  fiatHint: { color: '#9ca3af', fontSize: 12, marginTop: 8, marginLeft: 8 },
  presetRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  presetBtn: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    alignItems: 'center',
  },
  presetBtnActive: { backgroundColor: '#86B3F7' },
  presetText: { color: 'rgba(255,255,255,0.8)', fontSize: 14, fontWeight: '500' },
  presetTextActive: { color: '#000' },
  balanceLabel: { color: 'rgba(255,255,255,0.9)', fontSize: 16, fontWeight: '500', marginVertical: 8 },
  balanceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  balanceValue: { color: '#9ca3af', fontSize: 14 },
  insufficientText: { color: '#9ca3af', fontSize: 12, marginTop: 8, marginLeft: 8 },
  footer: { paddingHorizontal: 24, paddingVertical: 16, paddingBottom: 40, backgroundColor: COLORS.screenBg },
  primaryBtn: {
    backgroundColor: '#86B3F7',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryBtnDisabled: { backgroundColor: '#636363' },
  primaryBtnText: { color: '#000', fontSize: 18, fontWeight: '600' },
  processingRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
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
  modalTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text, marginBottom: 16 },
  modalText: { fontSize: 14, lineHeight: 22, color: '#9ca3af', marginBottom: 12 },
  modalClose: {
    marginTop: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalCloseText: { color: '#000', fontSize: 16, fontWeight: '600' },
  confirmBtn: {
    marginTop: 16,
    paddingVertical: 12,
    backgroundColor: '#86B3F7',
    borderRadius: 12,
    alignItems: 'center',
  },
  confirmBtnDisabled: { opacity: 0.7 },
  confirmBtnText: { color: '#000', fontSize: 16, fontWeight: '600' },
  cancelBtn: { marginTop: 12, paddingVertical: 12, alignItems: 'center' },
  cancelBtnText: { color: '#9ca3af', fontSize: 16 },
});
