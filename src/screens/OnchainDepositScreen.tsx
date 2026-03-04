import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Image,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Ionicons } from '@expo/vector-icons';
import { ChevronLeft, Copy, Check, CircleQuestionMark } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RouteProp } from '@react-navigation/native';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/types';
import { useAuth } from '../contexts/AuthContext';
import * as Clipboard from 'expo-clipboard';
import { COLORS } from '../theme/colors';
import { env } from '../config/env';
import { walletService } from '../services/wallet/walletService';
import { HelpDrawer } from '../components/ui/HelpDrawer';

export const OnchainDepositScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<RootStackParamList, 'OnchainDeposit'>>();
  const navigation = useNavigation();
  const walletType = route.params?.walletType ?? 'savings';
  const providerParam = route.params?.provider;
  const { state } = useAuth();

  const isStables = walletType === 'savings';
  const tokenName = isStables ? 'USDC' : 'Livepeer (LPT)';
  const networkName = isStables
    ? providerParam === 'maple'
      ? 'Ethereum'
      : 'Solana'
    : 'Arbitrum One';

  const [fullWalletAddress, setFullWalletAddress] = useState('');
  const [copied, setCopied] = useState(false);
  const [showHelpDrawer, setShowHelpDrawer] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const provider = isStables && !providerParam ? 'perena' : providerParam;

    (async () => {
      if (isStables && provider === 'maple') {
        const res = await walletService.getPrimaryWallet('ethereum');
        if (!cancelled && res.wallet?.wallet_address) {
          setFullWalletAddress(res.wallet.wallet_address);
        }
      } else if (isStables && (provider === 'perena' || !providerParam)) {
        const res = await walletService.getPrimaryWallet('solana');
        if (!cancelled && res.wallet?.wallet_address) {
          setFullWalletAddress(res.wallet.wallet_address);
        }
      } else if (!isStables && state.user?.wallet_address) {
        setFullWalletAddress(state.user.wallet_address);
      }
    })();
    return () => { cancelled = true; };
  }, [isStables, providerParam, state.user?.wallet_address]);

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

  const displayAddress = fullWalletAddress
    ? `${fullWalletAddress.slice(0, 6)}...${fullWalletAddress.slice(-4)}`
    : 'No address';

  const tokenImageUri = isStables
    ? require('../../assets/usdc.svg')
    : require('../../assets/livepeer.webp');

    
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
          <ChevronLeft size={24} color={COLORS.accent} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Deposit Address</Text>
        <TouchableOpacity onPress={() => setShowHelpDrawer(true)} style={styles.helpBtn}>
          <CircleQuestionMark size={16} color="#86B3F7" />
        </TouchableOpacity>
      </View>

      {/* Main content */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.centerBlock}>
        
          <View style={styles.tokenRow}>
            <Image
              source={tokenImageUri}
              style={styles.tokenIcon}
              resizeMode="contain"
            />
            <Text style={styles.tokenName}>{tokenName}</Text>
          </View>

          {/* QR */}
          <View style={styles.qrWrapper}>
            <View style={styles.qrInner}>
              {fullWalletAddress ? (
                <QRCode
                  value={fullWalletAddress}
                  size={160}
                  color="#ffffff"
                  backgroundColor="#1a1a1a"
                />
              ) : (
                <Ionicons name="qr-code-outline" size={120} color="#4b5563" />
              )}
            </View>
          </View>

          {/* Wallet address */}
          <Text style={styles.addressText}>{displayAddress}</Text>

          {/* Network */}
          <Text style={styles.networkText}>Network: {networkName}</Text>

          {/* Warning */}
          <View style={styles.warningBox}>
            <Text style={styles.warningText}>
              Scan the QR code or copy the address to deposit. Always ensure you are depositing the correct token and network.
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Copy section */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.copyBtn, !fullWalletAddress && styles.copyBtnDisabled]}
          onPress={handleCopy}
          disabled={!fullWalletAddress}
        >
          {copied ? <Check size={20} color="#000" /> : <Copy size={20} color="#000" />}
          <Text style={styles.copyBtnText}>
            {copied ? 'Copied!' : fullWalletAddress ? 'Copy' : 'No address'}
          </Text>
        </TouchableOpacity>
      </View>

      <HelpDrawer
        isOpen={showHelpDrawer}
        onClose={() => setShowHelpDrawer(false)}
        title="Deposit Guide"
        content={[
          `Send ${isStables ? 'USDC' : 'LPT'} tokens to this address to add funds to your Lisar wallet.`,
          'Copy the address or scan the QR code with your mobile wallet to send tokens.',
          `Only send ${isStables ? 'USDC' : 'LPT'} tokens to this address to avoid losing funds.`,
        ]}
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
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  headerBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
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
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerBlock: {
    alignItems: 'center',
    width: '100%',
  },
  tokenRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 12,
  },
  tokenIcon: { width: 24, height: 24 },
  tokenName: { fontSize: 20, fontWeight: '600', color: '#f3f4f6' },
  qrWrapper: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 8,
    marginBottom: 24,
  },
  qrInner: {
    width: 192,
    height: 192,
    backgroundColor: '#fff',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addressText: {
    fontSize: 18,
    fontWeight: '500',
    color: COLORS.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  networkText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    marginBottom: 24,
    textAlign: 'center',
  },
  warningBox: {
    backgroundColor: 'rgba(234, 179, 8, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(234, 179, 8, 0.2)',
    borderRadius: 12,
    padding: 16,
    alignSelf: 'center',
  },
  warningText: { color: '#eab308', fontSize: 12, textAlign: 'center' },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 40,
    borderTopColor: '#2a2a2a',
  },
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
