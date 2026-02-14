/**
 * Withdraw Screen - Matches web WithdrawPage.
 * Get Address first (opens offramp), then paste address + amount and Withdraw.
 * Stables: provider (maple/perena) required; Maple = Ethereum USDC, Perena = Solana USDC.
 * High yield: LPT send from user wallet.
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
  Image,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { ChevronLeft, CircleQuestionMark, LoaderCircle, Wallet2 } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RouteProp } from '@react-navigation/native';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../contexts/AuthContext';
import { useWallet } from '../contexts/WalletContext';
import { useTransactions } from '../contexts/TransactionContext';
import { usePrices } from '../hooks/usePrices';
import { useStablesApy } from '../hooks/useStablesApy';
import { walletService } from '../services/wallet/walletService';
import { formatNumber, parseFormattedNumber } from '../lib/formatters';
import { getCurrencySymbol } from '../hooks/usePrices';
import { COLORS } from '../theme/colors';
import { env } from '../config/env';
import { HelpDrawer } from '../components/ui/HelpDrawer';
import { ErrorDrawer } from '../components/ui/ErrorDrawer';
import { SuccessDrawer } from '../components/ui/SuccessDrawer';

export const WithdrawScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<RootStackParamList, 'Withdraw'>>();
  const navigation = useNavigation();
  const params = route.params ?? {};
  const walletType = params.walletType ?? 'savings';
  const selectedProvider = params.provider;
  const tierTitle = params.tierTitle;
  const initialAmount = params.lptAmount ?? '0';

  const { state } = useAuth();
  const { stablesBalance, balanceLpt, refetch } = useWallet();
  const { refetch: refetchTransactions } = useTransactions();
  const { prices } = usePrices();
  const { maple: mapleApy, perena: perenaApy, isLoading: apyLoading } = useStablesApy();

  const isSavings = walletType === 'savings';
  const userCurrency = state.user?.fiat_type || 'NGN';
  const currencySymbol = getCurrencySymbol(userCurrency);

  const coinCode = isSavings ? 'usdc' : 'lpt';
  const network = isSavings
    ? selectedProvider === 'maple'
      ? 'ethereum'
      : 'spl'
    : 'arbitrum';
  const tokenName = isSavings ? 'USDC' : 'LPT';

  const walletBalance = isSavings ? (stablesBalance ?? 0) : (balanceLpt ?? 0);

  const [lptAmount, setLptAmount] = useState(initialAmount);
  const [withdrawalAddress, setWithdrawalAddress] = useState('');
  const [isWithdrawalLaunched, setIsWithdrawalLaunched] = useState(false);
  const [showHelpDrawer, setShowHelpDrawer] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [showErrorDrawer, setShowErrorDrawer] = useState(false);
  const [showSuccessDrawer, setShowSuccessDrawer] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [fiatEquivalent, setFiatEquivalent] = useState(0);

  useEffect(() => {
    if (params.lptAmount != null) setLptAmount(params.lptAmount);
  }, [params.lptAmount]);

  useEffect(() => {
    const num = parseFloat(parseFormattedNumber(lptAmount)) || 0;
    if (num > 0) {
      const usd = isSavings ? num : num * (prices.lpt || 0);
      const fiat = userCurrency.toUpperCase() === 'NGN' ? usd * (prices.ngn || 0) : usd;
      setFiatEquivalent(fiat);
    } else {
      setFiatEquivalent(0);
    }
  }, [lptAmount, userCurrency, prices.lpt, prices.ngn, isSavings]);

  const numericAmount = parseFloat(parseFormattedNumber(lptAmount)) || 0;
  const hasInsufficientFunds = numericAmount > 0 && numericAmount > walletBalance;

  const handleBack = () => navigation.goBack();
  const handleAmountChange = (raw: string) => {
    const parsed = parseFormattedNumber(raw);
    let num = parsed.replace(/[^0-9.]/g, '');
    const parts = num.split('.');
    if (parts.length > 2) num = parts[0] + '.' + parts.slice(1).join('');
    setLptAmount(num);
  };
  const handleMaxClick = () => setLptAmount(String(walletBalance));
  const handlePasteAddress = async () => {
    try {
      const text = await Clipboard.getStringAsync();
      setWithdrawalAddress((text || '').trim());
    } catch {
      // ignore
    }
  };
  const handlePasteAmount = async () => {
    try {
      const text = await Clipboard.getStringAsync();
      if (text?.trim()) setLptAmount(text.trim());
    } catch {
      // ignore
    }
  };

  const handleLaunchWithdrawal = () => {
    const params = new URLSearchParams({
      appId: '1674103',
      coinCode,
      network,
      coinAmount: '0',
      fiatType: '6',
    });
    const url = `https://onramp.money/main/sell/?${params.toString()}`;
    Linking.openURL(url);
    setIsWithdrawalLaunched(true);
  };

  const handleProceed = () => {
    if (isSavings && !selectedProvider) {
      setErrorMessage('Provider not selected. Please go back and select a tier.');
      setShowErrorDrawer(true);
      return;
    }
    if (!withdrawalAddress.trim()) {
      setErrorMessage('Please enter a withdrawal address.');
      setShowErrorDrawer(true);
      return;
    }
    handleWithdraw();
  };

  const handleWithdraw = async () => {
    if (!lptAmount || numericAmount <= 0) {
      setErrorMessage('Please enter a valid amount to Withdraw.');
      setShowErrorDrawer(true);
      return;
    }
    if (!withdrawalAddress.trim()) {
      setErrorMessage('Please enter a fiat receiving address.');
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
      const amountStr = parseFormattedNumber(lptAmount).replace(/,/g, '');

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
          setErrorMessage(approveRes.error ?? 'We couldn\'t complete the withdrawal. Please double-check the details and try again.');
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
          setErrorMessage(sendRes.error ?? 'We couldn\'t complete the withdrawal. Please double-check the details and try again.');
          setShowErrorDrawer(true);
          setIsWithdrawing(false);
          return;
        }
      }

      await Promise.all([refetch(), refetchTransactions()]);
      setWithdrawalAddress('');
      setLptAmount('0');
      setSuccessMessage(
        'Withdrawal processed successfully. Return to the previous screen and click "I have sent" to complete the withdrawal.'
      );
      setShowSuccessDrawer(true);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'An error occurred while processing your Withdraw. Please try again.'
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
      {/* Header*/}
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <TouchableOpacity onPress={handleBack}>
          <ChevronLeft size={24} color={COLORS.accent} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Withdraw</Text>
        <TouchableOpacity onPress={() => setShowHelpDrawer(true)} style={styles.helpBtn}>
          <CircleQuestionMark size={16} color="#86B3F7" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Provider Indicator for Stables*/}
        {isSavings && selectedProvider && tierTitle && (
          <View style={styles.providerCard}>
            <View style={styles.providerRow}>
              {selectedProvider === 'maple' ? (
                <Image
                  source={{ uri: `${env.WEB_APP_URL}/maple.svg` }}
                  style={styles.providerImg}
                  resizeMode="contain"
                />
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
                  {selectedProvider === 'maple'
                    ? `USD Base - Up to ${apyLoading && mapleApy === null ? '...' : mapleApy != null ? (mapleApy * 100).toFixed(1) : '6.5'}% APY`
                    : `USD Plus - Up to ${apyLoading && perenaApy === null ? '...' : perenaApy != null ? (perenaApy * 100).toFixed(1) : '14'}% APY`}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Withdrawal Address*/}
        <Text style={styles.sectionLabel}>Withdrawal Address</Text>
        <View style={styles.addressRow}>
          <TextInput
            style={[styles.input, !isWithdrawalLaunched && styles.inputDisabled]}
            value={withdrawalAddress}
            onChangeText={setWithdrawalAddress}
            placeholder="0x738....3652"
            placeholderTextColor="#6b7280"
            editable={isWithdrawalLaunched}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TouchableOpacity
            onPress={handlePasteAddress}
            disabled={!isWithdrawalLaunched}
            style={[styles.pasteBtn, !isWithdrawalLaunched && styles.pasteBtnDisabled]}
          >
            <Text style={styles.pasteText}>Paste</Text>
          </TouchableOpacity>
        </View>

        {/* Amount(Paste only, no Max) */}
        <Text style={styles.sectionLabel}>Amount</Text>
        <View style={styles.amountRow}>
          <TextInput
            style={[styles.input, styles.inputAmount, !isWithdrawalLaunched && styles.inputDisabled]}
            value={lptAmount ? formatNumber(lptAmount) : ''}
            onChangeText={handleAmountChange}
            placeholder={tokenName}
            placeholderTextColor="#6b7280"
            editable={isWithdrawalLaunched}
            keyboardType="decimal-pad"
          />
          <TouchableOpacity
            onPress={handlePasteAmount}
            disabled={!isWithdrawalLaunched}
            style={[styles.pasteBtn, !isWithdrawalLaunched && styles.pasteBtnDisabled]}
          >
            <Text style={styles.pasteText}>Paste</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.fiatHint}>
          ≈ {currencySymbol}
          {fiatEquivalent.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </Text>

        {/* Available balance*/}
        <Text style={styles.sectionLabel}>Available balance</Text>
        <View style={styles.balanceCard}>
          <Wallet2 size={20} color="#86B3F7" />
          <Text style={styles.balanceText}>
            {walletBalance.toLocaleString()} {tokenName}
          </Text>
        </View>
        {hasInsufficientFunds && (
          <Text style={styles.insufficientText}>
            Insufficient funds, ensure you have enough {tokenName} in your wallet
          </Text>
        )}

        {/* Guide*/}
        <View style={styles.guideBox}>
          <Text style={styles.guideTitle}>To Withdraw:</Text>
          <Text style={styles.guideStep}>1. Click "Get Address" to initiate withdrawal</Text>
          <Text style={styles.guideStep}>2. Complete the details and copy the address provided</Text>
          <Text style={styles.guideStep}>
            3. Paste the address, exact amount and send to complete the withdrawal
          </Text>
        </View>
      </ScrollView>

      {/* Action Buttons */}
      <View style={styles.footer}>
        {!isWithdrawalLaunched ? (
          <TouchableOpacity style={styles.primaryBtn} onPress={handleLaunchWithdrawal}>
            <Text style={styles.primaryBtnText}>Get Address</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[
              styles.primaryBtn,
              (!lptAmount || numericAmount <= 0 || !withdrawalAddress.trim() || hasInsufficientFunds || isWithdrawing) &&
                styles.primaryBtnDisabled,
            ]}
            onPress={handleProceed}
            disabled={
              !lptAmount ||
              numericAmount <= 0 ||
              !withdrawalAddress.trim() ||
              hasInsufficientFunds ||
              isWithdrawing
            }
          >
            {isWithdrawing ? (
              <View style={styles.loaderRow}>
                <LoaderCircle size={20} color="#fff" />
                <Text style={styles.primaryBtnText}>Processing..</Text>
              </View>
            ) : (
              <Text style={styles.primaryBtnText}>Withdraw</Text>
            )}
          </TouchableOpacity>
        )}
      </View>

      <HelpDrawer
        isOpen={showHelpDrawer}
        onClose={() => setShowHelpDrawer(false)}
        title="Withdraw Guide"
        content={[
          'Withdraw from your wallet balance to other exchanges or wallets.',
          'Enter the amount and the address and confirm the withdrawal.',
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
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050505' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
 
  headerTitle: { fontSize: 18, fontWeight: '500', color: '#fff' },
  helpBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2a2a2a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 24, paddingBottom: 28 },
  providerCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  providerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  providerImg: { width: 32, height: 32 },
  providerTitle: { color: 'rgba(255,255,255,0.9)', fontSize: 14, fontWeight: '500' },
  providerApy: { color: '#9ca3af', fontSize: 12, marginTop: 2 },
  sectionLabel: { color: 'rgba(255,255,255,0.9)', fontSize: 16, fontWeight: '500', marginVertical: 8 },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  input: { flex: 1, color: '#fff', fontSize: 16 },
  inputAmount: { fontWeight: '500' },
  inputDisabled: { color: 'rgba(255,255,255,0.5)' },
  pasteBtn: { paddingVertical: 8, paddingLeft: 12 },
  pasteText: { color: COLORS.accent, fontSize: 12, fontWeight: '500' },
  pasteBtnDisabled: { opacity: 0.5 },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    gap: 12,
  },
  fiatHint: { color: '#9ca3af', fontSize: 12, marginLeft: 8, marginBottom: 16 },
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
  balanceText: { color: '#9ca3af', fontSize: 14 },
  insufficientText: { color: '#fca5a5', fontSize: 12, marginTop: 8, marginLeft: 8 },
  guideBox: {
    marginTop: 20,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  guideTitle: { color: '#9ca3af', fontSize: 12, fontWeight: '600', marginBottom: 8 },
  guideStep: { color: '#9ca3af', fontSize: 12, lineHeight: 20, marginBottom: 4 },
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
  loaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
