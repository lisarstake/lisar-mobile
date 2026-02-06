import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RouteProp } from '@react-navigation/native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useWalletCard } from '../contexts/WalletCardContext';
import { HelpDrawer } from '../components/ui/HelpDrawer';
import { formatEarnings, formatStables } from '../lib/formatters';
import { COLORS } from '../theme/colors';

type PortfolioParams = { walletType?: 'savings' | 'staking' };

export const PortfolioScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<{ Portfolio: PortfolioParams }, 'Portfolio'>>();
  const navigation = useNavigation();
  const walletType = route.params?.walletType ?? 'staking';
  const isSavings = walletType === 'savings';

  const [showHelpDrawer, setShowHelpDrawer] = useState(false);
  const [isCurrencyRotating, setIsCurrencyRotating] = useState(false);

  const {
    cardData,
    displayCurrency,
    setDisplayCurrency,
    showBalance,
    setShowBalance,
    displayFiatSymbol,
  } = useWalletCard();

  const card = useMemo(
    () => cardData.find((c) => c.type === (isSavings ? 'savings' : 'staking')),
    [cardData, isSavings]
  );

  const handleBack = () => navigation.goBack();
  const handleHelp = () => setShowHelpDrawer(true);
  const handleCurrencyToggle = () => {
    setDisplayCurrency(displayCurrency === 'USD' ? 'NGN' : 'USD');
    setIsCurrencyRotating(true);
    setTimeout(() => setIsCurrencyRotating(false), 600);
  };

  const handleSummary = () => {
    (navigation as any).navigate('PortfolioSummary', { walletType });
  };

  const handleMyVest = () => {
    (navigation as any).navigate('PortfolioPositions', { walletType });
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.headerBtn}>
          <Ionicons name="chevron-back" size={24} color={COLORS.accent} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Portfolio</Text>
        <TouchableOpacity onPress={handleHelp} style={styles.helpBtn}>
          <Ionicons name="help-circle-outline" size={20} color="#86B3F7" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Wallet Card - matches web */}
        {card && (
          <View
            style={[
              styles.balanceCard,
              isSavings ? styles.balanceCardSavings : styles.balanceCardGrowth,
            ]}
          >
            <View style={styles.cardHeader}>
              <View style={styles.cardTitleRow}>
                <Text
                  style={[
                    styles.cardTitle,
                    isSavings ? styles.cardTitleSavings : styles.cardTitleGrowth,
                  ]}
                >
                  {card.title}
                </Text>
                <TouchableOpacity
                  onPress={() => setShowBalance(!showBalance)}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                >
                  <Ionicons
                    name={showBalance ? 'eye' : 'eye-off'}
                    size={18}
                    color={isSavings ? 'rgba(255,255,255,0.8)' : 'rgba(199,239,107,0.8)'}
                  />
                </TouchableOpacity>
              </View>
              <TouchableOpacity
                onPress={handleCurrencyToggle}
                style={[
                  styles.currencyBtn,
                  isSavings ? styles.currencyBtnSavings : styles.currencyBtnGrowth,
                ]}
              >
                <Text style={styles.currencyBtnText}>{displayCurrency}</Text>
                <Ionicons
                  name="refresh"
                  size={12}
                  color="rgba(255,255,255,0.9)"
                  style={isCurrencyRotating ? { transform: [{ rotate: '360deg' }] } : undefined}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.balanceRow}>
              {card.isLoading ? (
                <Text style={styles.balanceAmount}>••••</Text>
              ) : (
                <>
                  {showBalance && displayCurrency === 'NGN' && (
                    <Text style={styles.balancePrefix}>{displayFiatSymbol}</Text>
                  )}
                  <Text style={styles.balanceAmount}>
                    {showBalance
                      ? displayCurrency === 'NGN'
                        ? card.displayBalanceValue.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })
                        : isSavings
                          ? formatStables(card.balance)
                          : formatEarnings(card.balance)
                      : '••••'}
                  </Text>
                  {showBalance && displayCurrency !== 'NGN' && (
                    <Text style={styles.balanceSuffix}>
                      {isSavings ? 'USD' : 'LPT'}
                    </Text>
                  )}
                </>
              )}
            </View>

            <View
              style={[
                styles.interestChip,
                isSavings ? styles.interestChipSavings : styles.interestChipGrowth,
              ]}
            >
              <Text style={styles.interestLabel}>Interest earned</Text>
              <Text style={styles.interestValue}>
                {displayFiatSymbol}
                {(displayCurrency === 'NGN'
                  ? card.projectedInterestNgn
                  : card.projectedInterestUsd
                ).toLocaleString(undefined, {
                  minimumFractionDigits: displayCurrency === 'NGN' ? 2 : 3,
                  maximumFractionDigits: displayCurrency === 'NGN' ? 2 : 3,
                })}
                <Text style={styles.interestApy}> at ({card.apyPercent}% p.a)</Text>
              </Text>
            </View>
          </View>
        )}

        {/* Summary & My Vest - matches web grid */}
        <View style={styles.cardsRow}>
          <View style={styles.miniCard}>
            <Text style={styles.miniCardTitle}>Summary</Text>
            <Text style={styles.miniCardDesc}>View breakdown of your portfolio</Text>
            <TouchableOpacity style={styles.miniCardBtnBlue} onPress={handleSummary}>
              <Text style={styles.miniCardBtnText}>Show</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.miniCard}>
            <Text style={styles.miniCardTitle}>My Vest</Text>
            <Text style={styles.miniCardDesc}>Track all your active earning positions.</Text>
            <TouchableOpacity style={styles.miniCardBtnGreen} onPress={handleMyVest}>
              <Text style={[styles.miniCardBtnText, styles.miniCardBtnTextDark]}>Show</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      <HelpDrawer
        isOpen={showHelpDrawer}
        onClose={() => setShowHelpDrawer(false)}
        title="Portfolio Guide"
        content={[
          'View your total stake, earnings, and current staking positions in one place.',
          'Total stake shows your combined investment across all validators.',
          'Earnings can be viewed weekly, monthly, or yearly. Next payout shows when you\'ll receive rewards.',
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
  headerBtn: { padding: 8, minWidth: 40 },
  headerTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text },
  helpBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2a2a2a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { flex: 1 },
  scrollContent: { padding: 24, paddingBottom: 40 },
  balanceCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    minHeight: 160,
  },
  balanceCardSavings: {
    backgroundColor: '#6da7fd',
    borderWidth: 2,
    borderColor: 'rgba(134, 179, 247, 0.3)',
  },
  balanceCardGrowth: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: 'rgba(199, 239, 107, 0.3)',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardTitle: { fontSize: 14, fontWeight: '500' },
  cardTitleSavings: { color: 'rgba(255,255,255,0.9)' },
  cardTitleGrowth: { color: 'rgba(255,255,255,0.8)' },
  currencyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  currencyBtnSavings: { backgroundColor: 'rgba(255,255,255,0.2)' },
  currencyBtnGrowth: { backgroundColor: 'rgba(255,255,255,0.1)' },
  currencyBtnText: { fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,0.9)' },
  balanceRow: { flexDirection: 'row', alignItems: 'baseline', marginBottom: 12 },
  balancePrefix: { fontSize: 20, fontWeight: '700', color: 'rgba(255,255,255,0.9)', marginRight: 2 },
  balanceAmount: { fontSize: 20, fontWeight: '700', color: 'rgba(255,255,255,0.9)' },
  balanceSuffix: { fontSize: 14, color: 'rgba(255,255,255,0.7)', marginLeft: 4 },
  interestChip: {
    alignSelf: 'flex-start',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  interestChipSavings: { backgroundColor: 'rgba(255,255,255,0.2)' },
  interestChipGrowth: { backgroundColor: 'rgba(255,255,255,0.1)' },
  interestLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 10, marginBottom: 2 },
  interestValue: { color: '#fff', fontSize: 14, fontWeight: '600' },
  interestApy: { color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: '400', marginLeft: 4 },
  cardsRow: { flexDirection: 'row', gap: 16, marginBottom: 24 },
  miniCard: {
    flex: 1,
    backgroundColor: '#0f0f0f',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  miniCardTitle: { color: 'rgba(255,255,255,0.9)', fontSize: 16, fontWeight: '500', marginBottom: 8 },
  miniCardDesc: { color: 'rgba(255,255,255,0.6)', fontSize: 12, marginBottom: 12 },
  miniCardBtnBlue: {
    alignSelf: 'flex-start',
    paddingHorizontal: 24,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#438af6',
  },
  miniCardBtnGreen: {
    alignSelf: 'flex-start',
    paddingHorizontal: 24,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#a3d039',
  },
  miniCardBtnText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  miniCardBtnTextDark: { color: '#000' },
});
