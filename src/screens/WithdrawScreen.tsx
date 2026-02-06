/**
 * Withdraw Screen - Send idle tokens to external wallet (address + amount).
 * Purely send for both LPT and USDC - no burn. User must unvest first if insufficient.
 */
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Linking,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RouteProp } from '@react-navigation/native';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../contexts/AuthContext';
import { useWallet } from '../contexts/WalletContext';
import { useTransactions } from '../contexts/TransactionContext';
import { usePrices } from '../hooks/usePrices';
import { walletService } from '../services/wallet/walletService';
import { formatNumber, parseFormattedNumber } from '../lib/formatters';
import { getCurrencySymbol } from '../hooks/usePrices';
import { COLORS } from '../theme/colors';

export const WithdrawScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<RootStackParamList, 'Withdraw'>>();
  const navigation = useNavigation();
  const walletType = route.params?.walletType ?? 'savings';
  const { state } = useAuth();
  const { balanceLpt, refetch } = useWallet();
  const { refetch: refetchTransactions } = useTransactions();
  const { prices } = usePrices();

  const isSavings = walletType === 'savings';
  const userCurrency = state.user?.fiat_type || 'NGN';
  const currencySymbol = getCurrencySymbol(userCurrency);

  const [usdcBalance, setUsdcBalance] = useState<number | null>(null);
  const [usdcLoading, setUsdcLoading] = useState(isSavings);

  useEffect(() => {
    if (!isSavings) {
      setUsdcLoading(false);
      return;
    }
    let cancelled = false;
    setUsdcLoading(true);
    const load = async () => {
      const walletResp = await walletService.getPrimaryWallet('solana');
      if (cancelled || !walletResp.success || !walletResp.wallet) {
        if (!cancelled) {
          setUsdcBalance(0);
          setUsdcLoading(false);
        }
        return;
      }
      const balResp = await walletService.getSolanaBalance(walletResp.wallet.wallet_address);
      if (!cancelled) {
        if (balResp.success && balResp.balances?.usdc) {
          setUsdcBalance(parseFloat(balResp.balances.usdc.balance || '0') || 0);
        } else {
          setUsdcBalance(0);
        }
        setUsdcLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [isSavings]);

  const walletBalance = isSavings ? (usdcBalance ?? 0) : (balanceLpt ?? 0);
  const tokenName = isSavings ? 'USDC' : 'LPT';

  const [amount, setAmount] = useState('0');
  const [withdrawalAddress, setWithdrawalAddress] = useState('');
  const [loading, setLoading] = useState(false);

  const numericAmount = parseFloat(parseFormattedNumber(amount)) || 0;
  const usdValue = isSavings ? numericAmount : numericAmount * (prices.lpt || 0);
  const fiatEquivalent =
    userCurrency.toUpperCase() === 'NGN' ? usdValue * (prices.ngn || 0) : usdValue;
  const hasInsufficient = numericAmount > 0 && numericAmount > walletBalance;

  const handleMax = () => setAmount(String(walletBalance));
  const handlePasteAddress = async () => {
    try {
      const text = await Clipboard.getStringAsync();
      setWithdrawalAddress((text || '').trim());
    } catch {
      // ignore
    }
  };

  const handleGetAddress = () => {
    const params = new URLSearchParams({
      appId: '1674103',
      coinCode: isSavings ? 'usdc' : 'lpt',
      network: isSavings ? 'spl' : 'arbitrum',
      coinAmount: '0',
      fiatType: '6',
    });
    const url = `https://onramp.money/main/sell/?${params.toString()}`;
    Linking.openURL(url);
  };

  const handleInsufficient = () => {
    const actionLabel = isSavings ? 'Unvest' : 'Unstake';
    const message = isSavings
      ? 'You don\'t have enough idle tokens. Unvest from your active positions to add funds to your wallet.'
      : 'You don\'t have enough idle LPT. Unstake from your validator to add funds to your wallet.';
    Alert.alert('Insufficient balance', message, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: actionLabel,
        onPress: () => {
          navigation.goBack();
          setTimeout(() => {
            (navigation as any).navigate('PortfolioPositions', { walletType });
          }, 100);
        },
      },
    ]);
  };

  const handleWithdraw = async () => {
    if (numericAmount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount.');
      return;
    }
    if (!withdrawalAddress.trim()) {
      Alert.alert('Error', 'Please enter a withdrawal address.');
      return;
    }
    if (hasInsufficient) {
      handleInsufficient();
      return;
    }
    if (!state.user?.wallet_id || !state.user?.wallet_address) {
      Alert.alert('Error', 'Wallet not found.');
      return;
    }

    setLoading(true);
    try {
      if (isSavings) {
        const walletResp = await walletService.getPrimaryWallet('solana');
        if (!walletResp.success || !walletResp.wallet) {
          Alert.alert('Error', 'Solana wallet not found');
          setLoading(false);
          return;
        }
        const sendRes = await walletService.sendSolana({
          walletId: walletResp.wallet.wallet_id,
          fromAddress: walletResp.wallet.wallet_address,
          toAddress: withdrawalAddress.trim(),
          token: 'USDC',
          amount: numericAmount,
        });
        if (!sendRes.success) {
          const err = (sendRes.error ?? '').toLowerCase();
          if (err.includes('insufficient') || err.includes('balance')) {
            handleInsufficient();
          } else {
            Alert.alert('Error', sendRes.error ?? 'Failed to send');
          }
          setLoading(false);
          return;
        }
      } else {
        const approveRes = await walletService.approveLpt({
          walletId: state.user.wallet_id,
          walletAddress: state.user.wallet_address,
          spender: state.user.wallet_address,
          amount: String(numericAmount),
        });
        if (!approveRes.success) {
          Alert.alert('Error', approveRes.error ?? 'Approval failed');
          setLoading(false);
          return;
        }
        const sendRes = await walletService.sendLpt({
          walletId: state.user.wallet_id,
          walletAddress: state.user.wallet_address,
          to: withdrawalAddress.trim(),
          amount: String(numericAmount),
        });
        if (!sendRes.success) {
          const err = (sendRes.error ?? '').toLowerCase();
          if (err.includes('insufficient') || err.includes('balance')) {
            handleInsufficient();
          } else {
            Alert.alert('Error', sendRes.error ?? 'Failed to send');
          }
          setLoading(false);
          return;
        }
      }
      await Promise.all([refetch(), refetchTransactions()]);
      Alert.alert('Success', 'Withdrawal processed successfully.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Withdrawal failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={COLORS.accent} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Withdraw</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.label}>Withdrawal Address</Text>
        <View style={styles.addressRow}>
          <TextInput
            style={styles.input}
            value={withdrawalAddress}
            onChangeText={setWithdrawalAddress}
            placeholder="0x738....3652 or base58..."
            placeholderTextColor="#6b7280"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TouchableOpacity style={styles.pasteBtn} onPress={handlePasteAddress}>
            <Text style={styles.pasteText}>Paste</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.label}>Amount ({tokenName})</Text>
        <View style={styles.amountRow}>
          <TextInput
            style={styles.input}
            value={amount ? formatNumber(amount) : ''}
            onChangeText={(t) =>
              setAmount(parseFormattedNumber(t).replace(/[^0-9.]/g, ''))
            }
            placeholder="0"
            placeholderTextColor="#6b7280"
            keyboardType="decimal-pad"
          />
          <TouchableOpacity style={styles.maxBtn} onPress={handleMax}>
            <Text style={styles.maxText}>Max</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.fiatHint}>
          ≈ {currencySymbol}
          {fiatEquivalent.toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </Text>

        <View style={styles.balanceCard}>
          <Ionicons name="wallet-outline" size={20} color="#86B3F7" />
          <Text style={styles.balanceText}>
            Available: {isSavings && usdcLoading ? '...' : formatNumber(walletBalance, 2)} {tokenName}
          </Text>
        </View>
        {hasInsufficient && (
          <TouchableOpacity style={styles.insufficientRow} onPress={handleInsufficient}>
            <Text style={styles.errorText}>Insufficient balance</Text>
            <Text style={styles.unvestHint}>Tap to unvest from active positions</Text>
          </TouchableOpacity>
        )}

        <View style={styles.guideBox}>
          <Text style={styles.guideTitle}>To Withdraw:</Text>
          <Text style={styles.guideStep}>1. Click "Get Address" to initiate withdrawal</Text>
          <Text style={styles.guideStep}>2. Complete the details and copy the address provided</Text>
          <Text style={styles.guideStep}>
            3. Paste the address, enter amount and tap Withdraw
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.getAddressBtn}
          onPress={handleGetAddress}
        >
          <Text style={styles.getAddressText}>Get Address</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.withdrawBtn,
            (!amount || numericAmount <= 0 || !withdrawalAddress.trim() || hasInsufficient || loading) &&
              styles.withdrawBtnDisabled,
          ]}
          onPress={handleWithdraw}
          disabled={
            !amount ||
            numericAmount <= 0 ||
            !withdrawalAddress.trim() ||
            hasInsufficient ||
            loading
          }
        >
          {loading ? (
            <ActivityIndicator color="#000" />
          ) : (
            <Text style={styles.withdrawBtnText}>Withdraw</Text>
          )}
        </TouchableOpacity>
      </View>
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
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
  },
  backBtn: { padding: 8, minWidth: 40 },
  headerTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text },
  scroll: { flex: 1 },
  scrollContent: { padding: 24, paddingBottom: 24 },
  label: { color: 'rgba(255,255,255,0.9)', fontSize: 14, fontWeight: '600', marginBottom: 8 },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  input: { flex: 1, color: COLORS.text, fontSize: 16 },
  pasteBtn: { paddingVertical: 8, paddingLeft: 12 },
  pasteText: { color: COLORS.accent, fontSize: 14, fontWeight: '600' },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    gap: 12,
  },
  maxBtn: { paddingVertical: 8 },
  maxText: { color: COLORS.accent, fontSize: 14, fontWeight: '600' },
  fiatHint: { color: '#6b7280', fontSize: 12, marginBottom: 16 },
  balanceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  balanceText: { color: '#9ca3af', fontSize: 14 },
  insufficientRow: {
    flexDirection: 'column',
    marginBottom: 16,
    padding: 12,
    backgroundColor: 'rgba(239,68,68,0.1)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.3)',
  },
  errorText: { color: '#ef4444', fontSize: 14, fontWeight: '500' },
  unvestHint: { color: '#f87171', fontSize: 12, marginTop: 4 },
  guideBox: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  guideTitle: { color: '#9ca3af', fontSize: 12, fontWeight: '600', marginBottom: 8 },
  guideStep: { color: '#9ca3af', fontSize: 12, lineHeight: 20, marginBottom: 4 },
  footer: {
    padding: 24,
    paddingBottom: 40,
    borderTopWidth: 1,
    borderTopColor: '#2a2a2a',
    gap: 12,
  },
  getAddressBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  getAddressText: { color: '#000', fontSize: 16, fontWeight: '600' },
  withdrawBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  withdrawBtnDisabled: { backgroundColor: '#636363', opacity: 0.7 },
  withdrawBtnText: { color: '#000', fontSize: 16, fontWeight: '600' },
});
