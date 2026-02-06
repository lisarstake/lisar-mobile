import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RouteProp } from '@react-navigation/native';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../contexts/AuthContext';
import { getCurrencySymbol } from '../hooks/usePrices';
import { formatNumber, parseFormattedNumber } from '../lib/formatters';
import { env } from '../config/env';
import { COLORS } from '../theme/colors';

const PRESET_AMOUNTS = [20000, 50000, 100000, 250000, 500000];

type PaymentMethod = 'fiat' | 'onchain' | null;

export const DepositScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<RootStackParamList, 'Deposit'>>();
  const navigation = useNavigation<import('@react-navigation/native-stack').NativeStackNavigationProp<RootStackParamList>>();
  const walletType = route.params?.walletType ?? 'savings';
  const presetAmount = route.params?.presetAmount;
  const { state } = useAuth();
  const fiatCurrency = (state.user?.fiat_type || 'NGN').toUpperCase();
  const symbol = getCurrencySymbol(fiatCurrency);

  const [amount, setAmount] = useState(
    presetAmount ? String(presetAmount) : '0'
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(null);
  const tokenName = walletType === 'savings' ? 'USDC' : 'LPT';

  const numericAmount = parseFloat(parseFormattedNumber(amount)) || 0;

  const handleProceed = () => {
    if (paymentMethod === 'fiat') {
      const params = new URLSearchParams({
        walletType,
        ...(numericAmount > 0 && { presetFiatAmount: String(numericAmount) }),
        ...(walletType === 'savings' && { provider: 'perena' }),
      });
      navigation.navigate('DepositWebView', {
        url: `${env.WEB_APP_URL}/deposit?${params.toString()}`,
      });
    } else if (paymentMethod === 'onchain') {
      navigation.navigate('OnchainDeposit', {
        walletType,
        provider: walletType === 'savings' ? 'perena' : undefined,
      });
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={COLORS.accent} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Top up</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.label}>Deposit amount ({fiatCurrency})</Text>
        <View style={styles.presetRow}>
          {PRESET_AMOUNTS.map((a) => (
            <TouchableOpacity
              key={a}
              style={styles.presetBtn}
              onPress={() => setAmount(String(a))}
            >
              <Text style={styles.presetText}>
                {symbol}{(a / 1000).toFixed(0)}K
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <TextInput
          style={styles.input}
          value={amount ? formatNumber(amount) : ''}
          onChangeText={(t) => setAmount(parseFormattedNumber(t).replace(/[^0-9.]/g, ''))}
          placeholder="0"
          placeholderTextColor="#6b7280"
          keyboardType="decimal-pad"
        />
        <Text style={styles.hint}>
          You will receive ~{numericAmount > 0 ? formatNumber(numericAmount, 2) : '0'} {tokenName}
        </Text>

        <Text style={styles.methodLabel}>Preferred method</Text>
        <TouchableOpacity
          style={[styles.methodBtn, paymentMethod === 'fiat' && styles.methodBtnActive]}
          onPress={() => setPaymentMethod('fiat')}
        >
          <Ionicons
            name="card-outline"
            size={20}
            color={paymentMethod === 'fiat' ? COLORS.accent : '#86B3F7'}
          />
          <Text style={[styles.methodText, paymentMethod === 'fiat' && styles.methodTextActive]}>
            Deposit {fiatCurrency}
          </Text>
          <Ionicons
            name="chevron-forward"
            size={20}
            color={paymentMethod === 'fiat' ? COLORS.accent : '#636363'}
          />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.methodBtn, paymentMethod === 'onchain' && styles.methodBtnActive]}
          onPress={() => setPaymentMethod('onchain')}
        >
          <Ionicons
            name="wallet-outline"
            size={20}
            color={paymentMethod === 'onchain' ? COLORS.accent : '#86B3F7'}
          />
          <Text style={[styles.methodText, paymentMethod === 'onchain' && styles.methodTextActive]}>
            Transfer from wallet
          </Text>
          <Ionicons
            name="chevron-forward"
            size={20}
            color={paymentMethod === 'onchain' ? COLORS.accent : '#636363'}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.primaryBtn,
            (!paymentMethod || numericAmount <= 0) && styles.primaryBtnDisabled,
          ]}
          onPress={handleProceed}
          disabled={!paymentMethod || numericAmount <= 0}
        >
          <Text style={styles.primaryBtnText}>Proceed to deposit</Text>
        </TouchableOpacity>

        {paymentMethod === 'fiat' && (
          <Text style={styles.webHint}>
            Payment will open in-app. Complete the payment there and return when done.
          </Text>
        )}
      </ScrollView>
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
  scrollContent: { padding: 24, paddingBottom: 40 },
  label: { color: '#9ca3af', fontSize: 14, marginBottom: 12 },
  presetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  presetBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  presetText: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
  input: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    color: COLORS.text,
    fontSize: 18,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    marginBottom: 8,
  },
  hint: { color: '#6b7280', fontSize: 12, marginBottom: 24 },
  methodLabel: { color: 'rgba(255,255,255,0.9)', fontSize: 14, fontWeight: '600', marginBottom: 12 },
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
    backgroundColor: `${COLORS.accent}15`,
  },
  methodText: { flex: 1, color: 'rgba(255,255,255,0.9)', fontSize: 14 },
  methodTextActive: { color: COLORS.text, fontWeight: '500' },
  primaryBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  primaryBtnDisabled: { opacity: 0.5 },
  primaryBtnText: { color: '#000', fontSize: 16, fontWeight: '600' },
  webHint: {
    color: '#6b7280',
    fontSize: 12,
    marginTop: 16,
    textAlign: 'center',
  },
});
