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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RouteProp } from '@react-navigation/native';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../contexts/AuthContext';
import { useWallet } from '../contexts/WalletContext';
import { useStablesApy } from '../hooks/useStablesApy';
import { perenaService } from '../services/perena/perenaService';
import { formatNumber, parseFormattedNumber } from '../lib/formatters';
import { COLORS } from '../theme/colors';

export const SaveScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<RootStackParamList, 'Save'>>();
  const navigation = useNavigation<import('@react-navigation/native-stack').NativeStackNavigationProp<RootStackParamList>>();
  const { state } = useAuth();
  const { usdcBalance, refetch } = useWallet();
  const { perena: perenaApy } = useStablesApy();
  const apy = (perenaApy ?? 0.14) * 100;

  const [amount, setAmount] = useState('0');
  const [loading, setLoading] = useState(false);

  const walletBalance = usdcBalance ?? 0;
  const numericAmount = parseFloat(parseFormattedNumber(amount)) || 0;
  const hasInsufficient = numericAmount > 0 && numericAmount > walletBalance;

  const handleMax = () => {
    const buffer = Math.max(0.001, walletBalance * 0.0001);
    setAmount(String(Math.max(0, walletBalance - buffer)));
  };

  const handleVest = async () => {
    if (numericAmount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount.');
      return;
    }
    if (numericAmount > walletBalance) {
      navigation.navigate('Deposit', { walletType: 'savings', presetAmount: numericAmount });
      return;
    }
    if (!state.user?.wallet_id || !state.user?.wallet_address) {
      Alert.alert('Error', 'Wallet not found.');
      return;
    }
    setLoading(true);
    const res = await perenaService.mint({
      walletId: state.user.wallet_id,
      walletAddress: state.user.wallet_address,
      usdcAmount: numericAmount,
    });
    setLoading(false);
    if (res.success) {
      Alert.alert('Success', 'Vest completed. Rewards will begin accruing.', [
        { text: 'OK', onPress: () => { refetch(); navigation.goBack(); } },
      ]);
    } else {
      Alert.alert('Error', res.error ?? 'Failed to vest');
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color="#86B3F7" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Vest</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.tierCard}>
          <Text style={styles.tierTitle}>USD Plus</Text>
          <Text style={styles.tierApy}>Up to {apy.toFixed(1)}% APY</Text>
        </View>

        <Text style={styles.label}>Amount (USDC)</Text>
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
        <Text style={styles.balanceText}>Balance: {formatNumber(walletBalance, 2)} USDC</Text>

        {hasInsufficient && (
          <TouchableOpacity
            style={styles.insufficientBtn}
            onPress={() => navigation.navigate('Deposit', { walletType: 'savings' })}
          >
            <Text style={styles.insufficientText}>Add funds first</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[
            styles.primaryBtn,
            (numericAmount <= 0 || loading) && styles.primaryBtnDisabled,
          ]}
          onPress={handleVest}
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
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
  },
  backBtn: { padding: 8, minWidth: 40 },
  headerTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text },
  scroll: { flex: 1 },
  scrollContent: { padding: 24, paddingBottom: 40 },
  tierCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  tierTitle: { color: COLORS.text, fontSize: 16, fontWeight: '600' },
  tierApy: { color: '#86B3F7', fontSize: 14, marginTop: 4 },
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
  insufficientText: { color: '#86B3F7', fontSize: 14 },
  primaryBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryBtnDisabled: { opacity: 0.5 },
  primaryBtnText: { color: '#000', fontSize: 16, fontWeight: '600' },
});
