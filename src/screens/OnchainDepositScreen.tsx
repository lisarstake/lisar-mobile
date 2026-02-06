import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RouteProp } from '@react-navigation/native';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../contexts/AuthContext';
import * as Clipboard from 'expo-clipboard';
import { COLORS } from '../theme/colors';

export const OnchainDepositScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<RootStackParamList, 'OnchainDeposit'>>();
  const navigation = useNavigation();
  const walletType = route.params?.walletType ?? 'savings';
  const provider = route.params?.provider;
  const { state } = useAuth();

  const isStables = walletType === 'savings';
  const tokenName = isStables ? 'USDC' : 'Livepeer (LPT)';
  const networkName = isStables
    ? provider === 'maple'
      ? 'Ethereum'
      : 'Solana'
    : 'Arbitrum One';

  const [fullWalletAddress, setFullWalletAddress] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isStables && provider === 'perena') {
      setFullWalletAddress(state.user?.wallet_address ?? '');
    } else if (!isStables) {
      setFullWalletAddress(state.user?.wallet_address ?? '');
    } else {
      setFullWalletAddress(state.user?.wallet_address ?? '');
    }
  }, [isStables, provider, state.user?.wallet_address]);

  const handleCopy = async () => {
    if (!fullWalletAddress) return;
    try {
      await Clipboard.setStringAsync(fullWalletAddress);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      Alert.alert('Error', 'Could not copy address');
    }
  };

  const shortAddress = fullWalletAddress
    ? `${fullWalletAddress.slice(0, 6)}...${fullWalletAddress.slice(-4)}`
    : 'No address';

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={COLORS.accent} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Deposit Address</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.tokenRow}>
          <Text style={styles.tokenName}>{tokenName}</Text>
        </View>

        <View style={styles.qrPlaceholder}>
          <Ionicons name="qr-code-outline" size={120} color="#4b5563" />
          <Text style={styles.qrHint}>Scan or copy address below</Text>
        </View>

        <Text style={styles.addressText}>{shortAddress}</Text>
        <Text style={styles.networkText}>Network: {networkName}</Text>

        <View style={styles.warningBox}>
          <Text style={styles.warningText}>
            Scan the QR code or copy the address to deposit. Always ensure you are depositing the correct token and network.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.copyBtn, !fullWalletAddress && styles.copyBtnDisabled]}
          onPress={handleCopy}
          disabled={!fullWalletAddress}
        >
          <Ionicons
            name={copied ? 'checkmark' : 'copy-outline'}
            size={20}
            color="#000"
          />
          <Text style={styles.copyBtnText}>
            {copied ? 'Copied!' : fullWalletAddress ? 'Copy' : 'No address'}
          </Text>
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
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    padding: 24,
    paddingBottom: 100,
  },
  tokenRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 24 },
  tokenName: { fontSize: 20, fontWeight: '600', color: COLORS.text },
  qrPlaceholder: {
    width: 200,
    height: 200,
    backgroundColor: '#fff',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  qrHint: { color: '#6b7280', fontSize: 12, marginTop: 8 },
  addressText: { fontSize: 18, fontWeight: '500', color: COLORS.text, marginBottom: 8 },
  networkText: { color: 'rgba(255,255,255,0.7)', fontSize: 14, marginBottom: 24 },
  warningBox: {
    backgroundColor: 'rgba(234, 179, 8, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(234, 179, 8, 0.2)',
    borderRadius: 12,
    padding: 16,
    maxWidth: 320,
  },
  warningText: { color: '#eab308', fontSize: 12, textAlign: 'center' },
  footer: { padding: 24, paddingBottom: 40, borderTopWidth: 1, borderTopColor: '#2a2a2a' },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    paddingVertical: 16,
  },
  copyBtnDisabled: { opacity: 0.5 },
  copyBtnText: { color: '#000', fontSize: 16, fontWeight: '600' },
});
