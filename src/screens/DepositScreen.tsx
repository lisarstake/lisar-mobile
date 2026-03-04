import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Image,
  Linking,
} from 'react-native';
import { ChevronLeft, CircleQuestionMark, ChevronRight, CreditCard, ScanQrCode } from 'lucide-react-native';
import { RampDrawer, RampTransactionDetails } from '../components/general/RampDrawer';
import Highyield1Svg from '../../assets/highyield-1.svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RouteProp } from '@react-navigation/native';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../contexts/AuthContext';
import { usePrices } from '../hooks/usePrices';
import { getCurrencySymbol } from '../hooks/usePrices';
import { useStablesApy } from '../hooks/useStablesApy';
import { formatNumber, parseFormattedNumber } from '../lib/formatters';
import { env } from '../config/env';
import { COLORS } from '../theme/colors';

const PRESET_AMOUNTS = ['18000', '50000', '75000'];

type PaymentMethod = 'fiat' | 'onchain' | null;

export const DepositScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<RootStackParamList, 'Deposit'>>();
  const navigation = useNavigation<import('@react-navigation/native-stack').NativeStackNavigationProp<RootStackParamList>>();
  const walletType = route.params?.walletType ?? 'savings';
  const presetAmount = route.params?.presetAmount;
  const provider = route.params?.provider;
  const tierTitle = route.params?.tierTitle;
  const { state } = useAuth();
  const { prices } = usePrices();
  const { perena: perenaApy, maple: mapleApy, isLoading: apyLoading } = useStablesApy();

  const userCurrency = (state.user?.fiat_type || 'NGN').toUpperCase();
  const currencySymbol = getCurrencySymbol(userCurrency);

  const [fiatAmount, setFiatAmount] = useState(
    presetAmount != null && presetAmount > 0 ? String(presetAmount) : '0'
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(null);
  const [showHelpDrawer, setShowHelpDrawer] = useState(false);
  const [showFiatDrawer, setShowFiatDrawer] = useState(false);

  const isStables = walletType === 'savings';
  const tokenName = isStables ? 'USDC' : 'LPT';

  const numericFiat = parseFloat(parseFormattedNumber(fiatAmount)) || 0;

  const tokenEquivalent = useMemo(() => {
    if (numericFiat <= 0) return 0;
    if (isStables) {
      const ngnRate = prices.ngn || 1;
      const usdValue = userCurrency === 'NGN' ? numericFiat / ngnRate : numericFiat;
      return usdValue;
    }
    const ngnRate = prices.ngn || 1;
    const lptPrice = prices.lpt || 1;
    const usdValue = userCurrency === 'NGN' ? numericFiat / ngnRate : numericFiat;
    return usdValue / lptPrice;
  }, [numericFiat, isStables, userCurrency, prices.ngn, prices.lpt]);

  const handleAmountSelect = (amount: string) => {
    setFiatAmount(parseFormattedNumber(amount));
  };

  const handleProceed = () => {
    if (paymentMethod === 'fiat') {
      setShowFiatDrawer(true);
    } else if (paymentMethod === 'onchain') {
      navigation.navigate('OnchainDeposit', {
        walletType,
        provider: isStables ? (provider || 'perena') : undefined,
      });
    }
  };

  const handleFiatConfirm = () => {
    setShowFiatDrawer(false);
    // After fiat flow is confirmed via the drawer, open the onramp partner
    const params = new URLSearchParams({
      walletType,
      ...(numericFiat > 0 && { presetFiatAmount: String(numericFiat) }),
      ...(isStables && { provider: provider || 'perena' }),
    });
    const url = `${env.WEB_APP_URL}/deposit?${params.toString()}`;
    Linking.openURL(url);
    navigation.goBack();
  };

  const isDisabled = !paymentMethod || !fiatAmount || numericFiat <= 0;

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
          <Text style={styles.headerTitle}>Deposit</Text>
          <TouchableOpacity
            style={styles.helpBtn}
            onPress={() => setShowHelpDrawer(true)}
          >
            <CircleQuestionMark size={16} color="#86B3F7" />
          </TouchableOpacity>
        </View>

        {/* Deposit amount - match web */}
        <View style={styles.amountSection}>
          <Text style={styles.amountLabel}>Deposit amount</Text>
          <View style={styles.inputWrap}>
            <TextInput
              style={styles.input}
              value={fiatAmount ? formatNumber(fiatAmount) : ''}
              onChangeText={(t) => {
                const raw = parseFormattedNumber(t);
                let num = raw.replace(/[^0-9.]/g, '');
                const parts = num.split('.');
                if (parts.length > 2) num = parts[0] + '.' + parts.slice(1).join('');
                setFiatAmount(num);
              }}
              placeholder={currencySymbol}
              placeholderTextColor="#6b7280"
              keyboardType="decimal-pad"
            />
          </View>
          <Text style={styles.tokenHint}>
            ≈ {tokenEquivalent.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {tokenName}
          </Text>
        </View>

        {/* Predefined amounts */}
        <View style={styles.presetRow}>
          {PRESET_AMOUNTS.map((amount) => {
            const isActive =
              fiatAmount === amount || parseFloat(fiatAmount || '0') === parseFloat(amount);
            return (
              <TouchableOpacity
                key={amount}
                style={[styles.presetBtn, isActive && styles.presetBtnActive]}
                onPress={() => handleAmountSelect(amount)}
              >
                <Text style={[styles.presetText, isActive && styles.presetTextActive]}>
                  {currencySymbol}{formatNumber(amount)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Provider indicator
        {isStables && provider && tierTitle && (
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
                <Text style={styles.providerApy}>
                  {provider === 'maple'
                    ? `USD Base - Up to ${apyLoading && mapleApy === null ? '...' : mapleApy ? (mapleApy * 100).toFixed(1) : '6.5'}% APY`
                    : `USD Plus - Up to ${apyLoading && perenaApy === null ? '...' : perenaApy ? (perenaApy * 100).toFixed(1) : '14'}% APY`}
                </Text>
              </View>
            </View>
          </View>
        )} */}

        {/* Preferred method */}
        <Text style={styles.methodLabel}>Preferred method</Text>
        <TouchableOpacity
          style={[styles.methodBtn, paymentMethod === 'fiat' && styles.methodBtnActive]}
          onPress={() => setPaymentMethod('fiat')}
        >
          <CreditCard size={20} color={paymentMethod === 'fiat' ? COLORS.accent : '#86B3F7'} />
          <Text style={[styles.methodText, paymentMethod === 'fiat' && styles.methodTextActive]}>
            Deposit {userCurrency}
          </Text>
          <ChevronRight size={20} color={paymentMethod === 'fiat' ? COLORS.accent : '#636363'} />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.methodBtn, paymentMethod === 'onchain' && styles.methodBtnActive]}
          onPress={() => setPaymentMethod('onchain')}
        >
          <ScanQrCode size={20} color={paymentMethod === 'onchain' ? COLORS.accent : '#86B3F7'} />
          <Text style={[styles.methodText, paymentMethod === 'onchain' && styles.methodTextActive]}>
            Transfer From Wallet
          </Text>
          <ChevronRight size={20} color={paymentMethod === 'onchain' ? COLORS.accent : '#636363'} />
        </TouchableOpacity>
      </ScrollView>

      {/* Proceed button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.primaryBtn, isDisabled && styles.primaryBtnDisabled]}
          onPress={handleProceed}
          disabled={isDisabled}
        >
          <Text style={[styles.primaryBtnText, isDisabled && styles.primaryBtnTextDisabled]}>
            Proceed to Deposit
          </Text>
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
            <Text style={styles.modalTitle}>Deposit Guide</Text>
            <Text style={styles.modalText}>
              Deposit funds to your wallet. Choose an amount and a payment method.
            </Text>
            <Text style={styles.modalText}>
              You can deposit with fiat money or tokens from another wallet or exchange.
            </Text>
            <Text style={styles.modalText}>
              Review all details before confirming your deposit to ensure everything is correct.
            </Text>
            <TouchableOpacity style={styles.modalClose} onPress={() => setShowHelpDrawer(false)}>
              <Text style={styles.modalCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* RampDrawer for fiat deposits */}
      <RampDrawer
        isOpen={showFiatDrawer}
        onClose={() => setShowFiatDrawer(false)}
        onConfirm={handleFiatConfirm}
        details={{
          type: 'buy',
          tokenAmount: tokenEquivalent,
          tokenName,
          fiatAmount: numericFiat,
          fiatSymbol: currencySymbol,
          fiatCurrency: userCurrency,
          exchangeRate: 0,
          processingTime: '2-3mins',
          cryptoAddress: state.user?.wallet_address || '',
          customerEmail: state.user?.email || '',
          customerName: state.user?.full_name || '',
        }}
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
  amountSection: { paddingVertical: 10 },
  amountLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 14, fontWeight: '500', marginLeft: 4, marginBottom: 4 },
  inputWrap: { backgroundColor: '#1a1a1a', borderRadius: 12, padding: 12 },
  input: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '500',
    padding: 0,
  },
  tokenHint: { color: '#9ca3af', fontSize: 12, marginTop: 8, marginLeft: 8 },
  presetRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  presetBtn: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    backgroundColor: '#1a1a1a',
    borderRadius: 10,
    marginTop: 8,
    alignItems: 'center',
  },
  presetBtnActive: { backgroundColor: COLORS.accent },
  presetText: { color: 'rgba(255,255,255,0.8)', fontSize: 14, fontWeight: '500' },
  presetTextActive: { color: '#000' },
  providerCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  providerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  providerImgWrap: { width: 32, height: 32, borderRadius: 8, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
  providerImg: { width: 32, height: 32, borderRadius: 8 },
  providerTitle: { color: 'rgba(255,255,255,0.9)', fontSize: 14, fontWeight: '500' },
  providerApy: { color: '#9ca3af', fontSize: 12, marginTop: 4 },
  methodLabel: { color: 'rgba(255,255,255,0.9)', fontSize: 16, fontWeight: '500', marginBottom: 12, marginTop: 16 },
  methodBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    marginBottom: 12,
    gap: 12,
  },
  methodBtnActive: {
    borderColor: COLORS.accent,
    backgroundColor: 'rgba(199, 239, 107, 0.1)',
  },
  methodText: { flex: 1, color: COLORS.text, fontSize: 16 },
  methodTextActive: { fontWeight: '500' },
  footer: { paddingHorizontal: 24, paddingVertical: 12, paddingBottom: 40, backgroundColor: COLORS.screenBg },
  primaryBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryBtnDisabled: { backgroundColor: '#636363' },
  primaryBtnText: { color: '#000', fontSize: 18, fontWeight: '600' },
  primaryBtnTextDisabled: { color: '#fff' },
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
});
