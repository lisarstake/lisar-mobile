import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ChevronLeft } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RouteProp } from '@react-navigation/native';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/types';
import { useDelegation } from '../contexts/DelegationContext';
import { useAuth } from '../contexts/AuthContext';
import { usePrices, getCurrencySymbol } from '../hooks/usePrices';
import { formatNumber, parseFormattedNumber } from '../lib/formatters';
import { COLORS } from '../theme/colors';

export const UnstakeAmountScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<RootStackParamList, 'UnstakeAmount'>>();
  const navigation = useNavigation<import('@react-navigation/native-stack').NativeStackNavigationProp<RootStackParamList>>();
  const validatorId = route.params?.validatorId ?? '';
  const { userDelegation } = useDelegation();
  const { state } = useAuth();
  const { prices } = usePrices();

  const hasStakeWithValidator =
    userDelegation &&
    userDelegation.delegate.id === validatorId &&
    parseFloat(userDelegation.bondedAmount) > 0;

  const currentStake = hasStakeWithValidator
    ? parseFloat(userDelegation.bondedAmount)
    : 0;

  const [lptAmount, setLptAmount] = useState('0');
  const [fiatEquivalent, setFiatEquivalent] = useState(0);

  const userCurrency = state.user?.fiat_type || 'NGN';
  const currencySymbol = getCurrencySymbol(userCurrency);

  useEffect(() => {
    const numericAmount = parseFloat(parseFormattedNumber(lptAmount)) || 0;
    if (numericAmount > 0) {
      const lptPrice = prices.lpt || 0;
      const usdValue = numericAmount * lptPrice;
      const ngnRate = prices.ngn || 0;
      setFiatEquivalent(userCurrency.toUpperCase() === 'NGN' ? usdValue * ngnRate : usdValue);
    } else {
      setFiatEquivalent(0);
    }
  }, [lptAmount, userCurrency, prices]);

  const numericAmount = parseFloat(parseFormattedNumber(lptAmount)) || 0;
  const canProceed = numericAmount > 0 && numericAmount <= currentStake;

  const handleMax = () => setLptAmount(String(currentStake));

  const handleProceed = () => {
    if (canProceed) {
      navigation.navigate('ConfirmUnstake', { validatorId, amount: lptAmount });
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
          <Text style={styles.headerTitle}>Unstake</Text>
          <View style={styles.headerBtn} />
        </View>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={lptAmount ? formatNumber(lptAmount) : ''}
            onChangeText={(t) => setLptAmount(parseFormattedNumber(t).replace(/[^0-9.]/g, ''))}
            placeholder="LPT"
            placeholderTextColor="#6b7280"
            keyboardType="decimal-pad"
          />
          <TouchableOpacity style={styles.maxBtn} onPress={handleMax}>
            <Text style={styles.maxText}>Max</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.fiatText}>
          ≈ {currencySymbol}{fiatEquivalent.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </Text>

        {hasStakeWithValidator && (
          <View style={styles.stakeCard}>
            <Text style={styles.stakeLabel}>Current stake</Text>
            <Text style={styles.stakeValue}>{formatNumber(currentStake, 2)} LPT</Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.primaryBtn, !canProceed && styles.primaryBtnDisabled]}
          onPress={handleProceed}
          disabled={!canProceed}
        >
          <Text style={styles.primaryBtnText}>Proceed to unstake</Text>
        </TouchableOpacity>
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
    paddingHorizontal: 0,
    paddingVertical: 16,
  },
  headerBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 24, paddingBottom: 40 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    gap: 12,
  },
  input: { flex: 1, color: COLORS.text, fontSize: 18 },
  maxBtn: { paddingVertical: 8 },
  maxText: { color: COLORS.accent, fontSize: 14, fontWeight: '600' },
  fiatText: { color: '#6b7280', fontSize: 12, marginBottom: 24 },
  stakeCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  stakeLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
  stakeValue: { color: COLORS.accent, fontSize: 16, fontWeight: '600', marginTop: 4 },
  primaryBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryBtnDisabled: { opacity: 0.5 },
  primaryBtnText: { color: '#000', fontSize: 16, fontWeight: '600' },
});
