import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ChevronLeft } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RouteProp } from '@react-navigation/native';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../contexts/AuthContext';
import { useWallet } from '../contexts/WalletContext';
import { usePrices } from '../hooks/usePrices';
import { delegationService } from '../services/delegation/delegationService';
import { formatNumber, parseFormattedNumber } from '../lib/formatters';
import { COLORS } from '../theme/colors';

export const StakeScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<RootStackParamList, 'Stake'>>();
  const navigation = useNavigation<import('@react-navigation/native-stack').NativeStackNavigationProp<RootStackParamList>>();
  const validatorId = route.params?.validatorId ?? '';
  const { state } = useAuth();
  const { balanceLpt, refetch } = useWallet();
  const { prices } = usePrices();

  const [amount, setAmount] = useState('0');
  const [loading, setLoading] = useState(false);

  const walletBalance = balanceLpt ?? 0;
  const numericAmount = parseFloat(parseFormattedNumber(amount)) || 0;
  const hasInsufficient = numericAmount > 0 && numericAmount > walletBalance;
  const usdEquivalent = numericAmount * (prices.lpt || 0);

  const handleMax = () => {
    const buffer = Math.max(0.001, walletBalance * 0.0001);
    setAmount(String(Math.max(0, walletBalance - buffer)));
  };

  const handleStake = async () => {
    if (!validatorId) {
      Alert.alert('Error', 'Validator not selected.');
      return;
    }
    if (numericAmount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount.');
      return;
    }
    if (numericAmount > walletBalance) {
      navigation.navigate('Deposit', { walletType: 'staking' });
      return;
    }
    if (!state.user?.wallet_id || !state.user?.wallet_address) {
      Alert.alert('Error', 'Wallet not found.');
      return;
    }
    setLoading(true);
    const res = await delegationService.stake({
      walletId: state.user.wallet_id,
      walletAddress: state.user.wallet_address,
      orchestratorAddress: validatorId,
      amount: numericAmount.toString(),
    });
    setLoading(false);
    if (res.success) {
      Alert.alert('Success', 'Stake completed successfully.', [
        { text: 'OK', onPress: () => { refetch(); navigation.goBack(); } },
      ]);
    } else {
      Alert.alert('Error', res.error ?? 'Failed to stake');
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
          <Text style={styles.headerTitle}>Vest LPT</Text>
          <View style={styles.headerBtn} />
        </View>
        <Text style={styles.label}>Amount (LPT)</Text>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={amount ? formatNumber(amount) : ''}
            onChangeText={(t) => setAmount(parseFormattedNumber(t).replace(/[^0-9.]/g, ''))}
            placeholder="0"
            placeholderTextColor="#6b7280"
            keyboardType="decimal-pad"
          />
          <TouchableOpacity style={styles.maxBtn} onPress={handleMax}>
            <Text style={styles.maxText}>Max</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.balanceText}>
          Balance: {formatNumber(walletBalance, 2)} LPT (~${formatNumber(usdEquivalent, 2)})
        </Text>

        {hasInsufficient && (
          <TouchableOpacity
            style={styles.insufficientBtn}
            onPress={() => navigation.navigate('Deposit', { walletType: 'staking' })}
          >
            <Text style={styles.insufficientText}>Add funds first</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[
            styles.primaryBtn,
            (numericAmount <= 0 || loading) && styles.primaryBtnDisabled,
          ]}
          onPress={handleStake}
          disabled={numericAmount <= 0 || loading}
        >
          {loading ? (
            <ActivityIndicator color="#000" />
          ) : (
            <Text style={styles.primaryBtnText}>Vest</Text>
          )}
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
  label: { color: '#9ca3af', fontSize: 14, marginBottom: 8 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 },
  input: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    color: COLORS.text,
    fontSize: 18,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  maxBtn: { paddingVertical: 10, paddingHorizontal: 16 },
  maxText: { color: COLORS.accent, fontSize: 14, fontWeight: '600' },
  balanceText: { color: '#6b7280', fontSize: 12, marginBottom: 24 },
  insufficientBtn: { marginBottom: 16 },
  insufficientText: { color: COLORS.accent, fontSize: 14 },
  primaryBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryBtnDisabled: { opacity: 0.5 },
  primaryBtnText: { color: '#000', fontSize: 16, fontWeight: '600' },
});
