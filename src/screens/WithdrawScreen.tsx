/**
 * Withdraw Screen 
 * Integrates RampDrawer for fiat (NGN) withdrawals.
 */
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Linking,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import {
  ChevronLeft,
  ChevronRight,
  CircleQuestionMark,
  LoaderCircle,
  Wallet2,
  CreditCard,
  ScanQrCode,
} from 'lucide-react-native';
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
import { HelpDrawer } from '../components/ui/HelpDrawer';
import { ErrorDrawer } from '../components/ui/ErrorDrawer';
import { SuccessDrawer } from '../components/ui/SuccessDrawer';
import { RampDrawer } from '../components/general/RampDrawer';
import { AccountNotLinkedDrawer } from '../components/ui/AccountNotLinkedDrawer';

export const WithdrawScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<RootStackParamList, 'Withdraw'>>();
  const navigation = useNavigation();
  const params = route.params ?? {};
  const walletType = params.walletType ?? 'savings';
  const selectedProvider = params.provider;
  const initialAmount = params.amount ?? '0';

  const { state } = useAuth();
  const { stablesBalance, balanceLpt, refetch } = useWallet();
  const { refetch: refetchTransactions } = useTransactions();
  const { prices } = usePrices();

  const isSavings = walletType === 'savings';
  const userCurrency = state.user?.fiat_type || 'NGN';
  const currencySymbol = getCurrencySymbol(userCurrency);

  const coinCode = isSavings ? 'usdc' : 'lpt';
  const network = isSavings
    ? selectedProvider === 'maple'
      ? 'ethereum'
      : 'solana'
    : 'arbitrum';
  const tokenName = isSavings ? 'USDC' : 'LPT';

  const walletBalance = isSavings ? (stablesBalance ?? 0) : (balanceLpt ?? 0);

  const [amount, setAmount] = useState(initialAmount);
  const [withdrawalAddress, setWithdrawalAddress] = useState('');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string | null>(null);
  const [step, setStep] = useState<1 | 2>(1);
  const [showHelpDrawer, setShowHelpDrawer] = useState(false);
  const [showFiatDrawer, setShowFiatDrawer] = useState(false);
  const [showBankLinkedDrawer, setShowBankLinkedDrawer] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [showErrorDrawer, setShowErrorDrawer] = useState(false);
  const [showSuccessDrawer, setShowSuccessDrawer] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [fiatEquivalent, setFiatEquivalent] = useState(0);

  useEffect(() => {
    if (params.amount != null) setAmount(params.amount);
  }, [params.amount]);

  useEffect(() => {
    const num = parseFloat(parseFormattedNumber(amount)) || 0;
    if (num > 0) {
      const usd = isSavings ? num : num * (prices.lpt || 0);
      const fiat = userCurrency.toUpperCase() === 'NGN' ? usd * (prices.ngn || 0) : usd;
      setFiatEquivalent(fiat);
    } else {
      setFiatEquivalent(0);
    }
  }, [amount, userCurrency, prices.lpt, prices.ngn, isSavings]);

  const numericAmount = parseFloat(parseFormattedNumber(amount)) || 0;
  const hasInsufficientFunds = numericAmount > 0 && numericAmount > walletBalance;

  const handleBack = () => {
    if (step === 2) {
      setStep(1);
    } else {
      navigation.goBack();
    }
  };

  const handleAmountChange = (raw: string) => {
    const parsed = parseFormattedNumber(raw);
    let num = parsed.replace(/[^0-9.]/g, '');
    const parts = num.split('.');
    if (parts.length > 2) num = parts[0] + '.' + parts.slice(1).join('');
    setAmount(num);
  };

  const handleAmountSelect = (amount: string) => {
    setAmount(parseFormattedNumber(amount));
  };

  const handlePasteAddress = async () => {
    try {
      const text = await Clipboard.getStringAsync();
      setWithdrawalAddress((text || '').trim());
    } catch {
      // ignore
    }
  };

  /** Step 1 → proceed */
  const handleProceed = () => {

    if (selectedPaymentMethod === 'fiat') {
      if (userCurrency.toUpperCase() === 'NGN') {
        const linked = state.user?.linked_account;
        const hasLinkedAccount = !!(linked?.account_number && linked?.bank_code);
        if (!hasLinkedAccount) {
          setShowBankLinkedDrawer(true);
          return;
        }
      }
      setShowFiatDrawer(true);
      return;
    }


    if (selectedPaymentMethod === "onchain") {
      setStep(2);
      return;
    }

  };

  /** Fiat confirmed */
  const handleFiatConfirm = () => {
    setShowFiatDrawer(false);
  };

 
  const handleConfirmTransfer = () => {
    if (!withdrawalAddress || withdrawalAddress.trim() === '') {
      setErrorMessage('Please enter a withdrawal address.');
      setShowErrorDrawer(true);
      return;
    }
    handleWithdraw();
  };


  const handleWithdraw = async () => {
    if (!amount || numericAmount <= 0) {
      setErrorMessage('Please enter a valid amount to withdraw.');
      setShowErrorDrawer(true);
      return;
    }
    if (!withdrawalAddress.trim()) {
      setErrorMessage('Please enter a receiving address.');
      setShowErrorDrawer(true);
      return;
    }
    if (!state.user) {
      setErrorMessage('User not authenticated. Please log in and try again.');
      setShowErrorDrawer(true);
      return;
    }
    if (isSavings && !selectedProvider) {
      setErrorMessage('Please select a provider (USD Base or USD Plus).');
      setShowErrorDrawer(true);
      return;
    }
    if (hasInsufficientFunds) {
      setErrorMessage(`Insufficient funds, ensure you have enough ${tokenName} in your wallet`);
      setShowErrorDrawer(true);
      return;
    }

    setIsWithdrawing(true);
    try {
      const amountStr = parseFormattedNumber(amount).replace(/,/g, '');

      if (isSavings && selectedProvider) {
        if (selectedProvider === 'maple') {
          const ethResp = await walletService.getPrimaryWallet('ethereum');
          if (!ethResp.success || !ethResp.wallet) {
            setErrorMessage('Ethereum wallet not found. Please create a wallet first.');
            setShowErrorDrawer(true);
            setIsWithdrawing(false);
            return;
          }
          const sendRes = await walletService.sendToken(1, 'USDC', {
            walletId: ethResp.wallet.wallet_id,
            walletAddress: ethResp.wallet.wallet_address,
            to: withdrawalAddress.trim(),
            amount: amountStr,
          });
          if (!sendRes.success) {
            setErrorMessage(sendRes.error ?? 'Failed to withdraw USDC. Please try again.');
            setShowErrorDrawer(true);
            setIsWithdrawing(false);
            return;
          }
        } else {
          const solResp = await walletService.getPrimaryWallet('solana');
          if (!solResp.success || !solResp.wallet) {
            setErrorMessage('Solana wallet not found. Please create a wallet first.');
            setShowErrorDrawer(true);
            setIsWithdrawing(false);
            return;
          }
          const sendRes = await walletService.sendSolana({
            walletId: solResp.wallet.wallet_id,
            fromAddress: solResp.wallet.wallet_address,
            toAddress: withdrawalAddress.trim(),
            token: 'USDC',
            amount: numericAmount,
          });
          if (!sendRes.success) {
            setErrorMessage(sendRes.error ?? 'Failed to withdraw USDC. Please try again.');
            setShowErrorDrawer(true);
            setIsWithdrawing(false);
            return;
          }
        }
      } else {
        const approveRes = await walletService.approveLpt({
          walletId: state.user.wallet_id!,
          walletAddress: state.user.wallet_address!,
          spender: state.user.wallet_address!,
          amount: amountStr,
        });
        if (!approveRes.success) {
          setErrorMessage(approveRes.error ?? "We couldn't complete the withdrawal. Please double-check the details and try again.");
          setShowErrorDrawer(true);
          setIsWithdrawing(false);
          return;
        }
        const sendRes = await walletService.sendLpt({
          walletId: state.user.wallet_id!,
          walletAddress: state.user.wallet_address!,
          to: withdrawalAddress.trim(),
          amount: amountStr,
        });
        if (!sendRes.success) {
          setErrorMessage(sendRes.error ?? "We couldn't complete the withdrawal. Please double-check the details and try again.");
          setShowErrorDrawer(true);
          setIsWithdrawing(false);
          return;
        }
      }

      await Promise.all([refetch(), refetchTransactions()]);
      setWithdrawalAddress('');
      setAmount('0');
      setStep(1);
      setSuccessMessage('Withdrawal processed successfully. Return to the previous screen and check your wallet.');
      setShowSuccessDrawer(true);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'An error occurred while processing your withdrawal. Please try again.'
      );
      setShowErrorDrawer(true);
    } finally {
      setIsWithdrawing(false);
    }
  };

  const handleSuccessClose = () => {
    setShowSuccessDrawer(false);
    setTimeout(() => {
      (navigation as any).navigate('WalletDetail', { walletType });
    }, 3000);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <TouchableOpacity onPress={handleBack}>
          <ChevronLeft size={24} color={COLORS.accent} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Withdraw</Text>
        <TouchableOpacity onPress={() => setShowHelpDrawer(true)} style={styles.helpBtn}>
          <CircleQuestionMark size={16} color="#86B3F7" />
        </TouchableOpacity>
      </View>


      {step === 1 && (
        <>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Amount */}
            <View style={styles.amountSection}>
              <Text style={styles.amountLabel}>Withdraw amount</Text>
              <View style={styles.inputWrap}>
                <TextInput
                  style={styles.input}
                  value={amount ? formatNumber(amount) : ''}
                  onChangeText={handleAmountChange}
                  placeholder={tokenName}
                  placeholderTextColor="#6b7280"
                  keyboardType="decimal-pad"
                />
              </View>
              <Text style={styles.tokenHint}>
                ≈ {currencySymbol}
                {fiatEquivalent.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Text>
              {hasInsufficientFunds && (
                <Text style={styles.insufficientText}>
                  Insufficient funds (Max: {walletBalance.toLocaleString()} {tokenName})
                </Text>
              )}
            </View>

            {/* Percentage presets */}
            <View style={styles.presetRow}>
              {[10, 25, 50, 75].map((pct) => {
                const calc = (walletBalance * (pct / 100)).toString();
                const isActive =
                  amount && Math.abs(parseFloat(amount) - parseFloat(calc)) < 0.0001;

                return (
                  <TouchableOpacity
                    key={pct}
                    style={[styles.presetBtn, isActive && styles.presetBtnActive]}
                    onPress={() => handleAmountSelect(calc)}
                  >
                    <Text style={[styles.presetText, isActive && styles.presetTextActive]}>
                      {pct}%
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Preferred method */}
            <Text style={styles.methodLabel}>Preferred method</Text>
            <TouchableOpacity
              style={[styles.methodBtn, selectedPaymentMethod === 'fiat' && styles.methodBtnActive]}
              onPress={() => setSelectedPaymentMethod('fiat')}
            >
              <CreditCard size={20} color={selectedPaymentMethod === 'fiat' ? COLORS.accent : '#86B3F7'} />
              <Text style={[styles.methodText, selectedPaymentMethod === 'fiat' && styles.methodTextActive]}>
                Withdraw {userCurrency}
              </Text>
              <ChevronRight size={20} color={selectedPaymentMethod === 'fiat' ? COLORS.accent : '#636363'} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.methodBtn, selectedPaymentMethod === 'onchain' && styles.methodBtnActive]}
              onPress={() => setSelectedPaymentMethod('onchain')}
            >
              <ScanQrCode size={20} color={selectedPaymentMethod === 'onchain' ? COLORS.accent : '#86B3F7'} />
              <Text style={[styles.methodText, selectedPaymentMethod === 'onchain' && styles.methodTextActive]}>
                Transfer to wallet
              </Text>
              <ChevronRight size={20} color={selectedPaymentMethod === 'onchain' ? COLORS.accent : '#636363'} />
            </TouchableOpacity>
          </ScrollView>

          {/* Proceed Step 1 */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={[
                styles.primaryBtn,
                (!selectedPaymentMethod || !amount || numericAmount <= 0 || hasInsufficientFunds) && styles.primaryBtnDisabled,
              ]}
              onPress={handleProceed}
              disabled={!selectedPaymentMethod || !amount || numericAmount <= 0 || hasInsufficientFunds}
            >
              <Text style={[
                styles.primaryBtnText,
                (!selectedPaymentMethod || !amount || numericAmount <= 0 || hasInsufficientFunds) && styles.primaryBtnTextDisabled,
              ]}>
                Continue
              </Text>
            </TouchableOpacity>
          </View>
        </>
      )}


      {step === 2 && (
        <>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Address */}
            <View style={{ marginTop: 8 }}>
              <Text style={styles.sectionLabel}>Address</Text>
              <View style={styles.addressRow}>
                <TextInput
                  style={styles.addressInput}
                  value={withdrawalAddress}
                  onChangeText={setWithdrawalAddress}
                  placeholder=""
                  placeholderTextColor="#6b7280"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TouchableOpacity onPress={handlePasteAddress} style={styles.pasteBtn}>
                  <Text style={styles.pasteText}>Paste</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Network */}
            <View style={{ marginTop: 8 }}>
              <Text style={styles.sectionLabel}>Network</Text>
              <View style={styles.addressRow}>
                <TextInput
                  style={styles.addressInput}
                  value={network}
                  editable={false}
                />
              </View>
            </View>

            {/* Transfer Summary */}
            <View style={{ marginTop: 16 }}>
              <Text style={styles.sectionLabel}>Transfer Summary</Text>
              <View style={styles.summaryCard}>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Amount to send</Text>
                  <Text style={styles.summaryValue}>
                    {formatNumber(amount)} {tokenName}
                  </Text>
                </View>
                <View style={[styles.summaryRow, { borderTopWidth: 1, borderTopColor: '#2a2a2a', paddingTop: 12 }]}>
                  <Text style={styles.summaryLabel}>Available balance</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Wallet2 size={16} color="#86B3F7" />
                    <Text style={styles.summaryValue}>
                      {walletBalance.toLocaleString()} {tokenName}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </ScrollView>

          {/* Confirm transfer Step 2 */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={[
                styles.primaryBtn,
                (!withdrawalAddress || withdrawalAddress.trim() === '' || isWithdrawing) && styles.primaryBtnDisabled,
              ]}
              onPress={handleConfirmTransfer}
              disabled={!withdrawalAddress || withdrawalAddress.trim() === '' || isWithdrawing}
            >
              {isWithdrawing ? (
                <View style={styles.loaderRow}>
                  <LoaderCircle size={20} color="#fff" />
                  <Text style={styles.primaryBtnText}>Processing...</Text>
                </View>
              ) : (
                <Text style={[
                  styles.primaryBtnText,
                  (!withdrawalAddress || withdrawalAddress.trim() === '') && styles.primaryBtnTextDisabled,
                ]}>
                  Confirm Transfer
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </>
      )}

      {/* Drawers */}
      <HelpDrawer
        isOpen={showHelpDrawer}
        onClose={() => setShowHelpDrawer(false)}
        title="Withdraw Guide"
        content={[
          'Withdraw from your wallet balance to other exchanges or local currency.',
          "Choose 'Withdraw NGN' to transfer to your bank via our fiat partner.",
          "Choose 'Transfer to wallet' to send tokens onchain to another wallet.",
        ]}
      />
      <ErrorDrawer
        isOpen={showErrorDrawer}
        onClose={() => setShowErrorDrawer(false)}
        title="Something went wrong"
        message={errorMessage}
      />
      <SuccessDrawer
        isOpen={showSuccessDrawer}
        onClose={handleSuccessClose}
        title="Withdraw Successful!"
        message={successMessage}
      />

      {/* Account Not Linked Drawer */}
      <AccountNotLinkedDrawer
        isOpen={showBankLinkedDrawer}
        onClose={() => setShowBankLinkedDrawer(false)}
        onLinkAccount={() => {
          setShowBankLinkedDrawer(false);
          (navigation as any).navigate('Profile');
        }}
      />

      {/* Fiat RampDrawer */}
      <RampDrawer
        isOpen={showFiatDrawer}
        onClose={() => setShowFiatDrawer(false)}
        onConfirm={handleFiatConfirm}
        details={{
          type: 'sell',
          tokenAmount: numericAmount,
          tokenName,
          fiatAmount: fiatEquivalent || 0,
          fiatSymbol: currencySymbol,
          fiatCurrency: userCurrency,
          exchangeRate: 0,
          processingTime: '2-3mins',
          bankCode: state.user?.linked_account?.bank_code ?? undefined,
          bankName: state.user?.linked_account?.bank_name ?? undefined,
          bankAccountNumber: state.user?.linked_account?.account_number ?? undefined,
          bankAccountName: state.user?.full_name || '',
          customerEmail: state.user?.email || '',
          customerName: state.user?.full_name || '',
        }}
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
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  helpBtn: {
    width: 36,
    height: 36,
    borderRadius: 20,
    backgroundColor: '#2a2a2a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 24, paddingBottom: 28 },

  // Step 1
  amountSection: { paddingVertical: 10 },
  amountLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 14, fontWeight: '500', marginLeft: 4, marginBottom: 4 },
  inputWrap: { backgroundColor: '#1a1a1a', borderRadius: 12, padding: 12 },
  input: { color: COLORS.text, fontSize: 18, fontWeight: '500', padding: 0 },
  tokenHint: { color: '#9ca3af', fontSize: 12, marginTop: 8, marginLeft: 8 },
  insufficientText: { color: '#fca5a5', fontSize: 12, marginTop: 8, marginLeft: 8 },

  presetRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  presetBtn: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    backgroundColor: '#1a1a1a',
    borderRadius: 10,
    alignItems: 'center',
  },
  presetBtnActive: { backgroundColor: COLORS.accent },
  presetText: { color: 'rgba(255,255,255,0.8)', fontSize: 14, fontWeight: '500' },
  presetTextActive: { color: '#000' },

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

  // Step 2
  sectionLabel: { color: 'rgba(255,255,255,0.9)', fontSize: 16, fontWeight: '500', marginBottom: 8 },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  addressInput: { flex: 1, color: '#fff', fontSize: 16, padding: 0 },
  pasteBtn: { paddingVertical: 8, paddingLeft: 12 },
  pasteText: { color: COLORS.accent, fontSize: 12, fontWeight: '500' },

  summaryCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  summaryLabel: { color: '#9ca3af', fontSize: 13 },
  summaryValue: { color: '#fff', fontSize: 13, fontWeight: '500' },

  // Footer
  footer: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 40,
    borderTopColor: '#2a2a2a',
  },
  primaryBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnDisabled: { backgroundColor: '#636363', opacity: 0.9 },
  primaryBtnText: { color: '#000', fontSize: 18, fontWeight: '600' },
  primaryBtnTextDisabled: { color: '#fff' },
  loaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
