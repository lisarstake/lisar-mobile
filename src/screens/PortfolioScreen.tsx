import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { ChevronLeft, CircleQuestionMark, Eye, EyeOff, RefreshCw } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Highyield1Svg from '../../assets/highyield-1.svg';
import Highyield3Svg from '../../assets/highyield-3.svg';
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
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack} style={styles.headerBtn}>
            <ChevronLeft size={24} color={COLORS.accent} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Portfolio</Text>
          <TouchableOpacity onPress={handleHelp} style={styles.helpBtn}>
            <CircleQuestionMark size={16} color="#86B3F7" />
          </TouchableOpacity>
        </View>
        {/* Wallet Card - layout matches WalletDetailScreen card */}
        {card && (
          <View
            style={[
              styles.balanceCard,
              isSavings ? styles.balanceCardSavings : styles.balanceCardGrowth,
            ]}
          >
            <View style={styles.cardTop}>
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
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  onPress={() => setShowBalance(!showBalance)}
                >
                  {showBalance ? (
                    <Eye size={18} color={isSavings ? 'rgba(255,255,255,0.8)' : 'rgba(199,239,107,0.8)'} />
                  ) : (
                    <EyeOff size={18} color={isSavings ? 'rgba(255,255,255,0.8)' : 'rgba(199,239,107,0.8)'} />
                  )}
                </TouchableOpacity>
              </View>
              <TouchableOpacity
                style={[
                  styles.currencyBtn,
                  isSavings ? styles.currencyBtnSavings : styles.currencyBtnGrowth,
                ]}
                onPress={handleCurrencyToggle}
              >
                <Text style={styles.currencyBtnText}>{displayCurrency}</Text>
                <RefreshCw
                  size={12}
                  color={isSavings ? '#fff' : 'rgba(255,255,255,0.9)'}
                  style={isCurrencyRotating ? styles.currencyIconRotate : undefined}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.balanceRow}>
              {card.isLoading ? (
                <Text style={styles.balanceAmount}>••••</Text>
              ) : (
                <>
                  {showBalance && displayCurrency === 'NGN' && (
                    <Text
                      style={[
                        styles.balanceSymbol,
                        isSavings ? styles.cardTitleSavings : styles.cardTitleGrowth,
                      ]}
                    >
                      {displayFiatSymbol}
                    </Text>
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
                    <Text
                      style={[
                        styles.balanceUnit,
                        isSavings ? styles.cardTitleSavings : styles.cardTitleGrowth,
                      ]}
                    >
                      {isSavings ? 'USD' : 'LPT'}
                    </Text>
                  )}
                </>
              )}
            </View>

            <View style={styles.interestBlock}>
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

            {isSavings ? (
              <View style={styles.cardImageWrap} pointerEvents="none">
                <Highyield3Svg width={120} height={112} />
              </View>
            ) : (
              <View style={styles.cardImageWrapGrowth} pointerEvents="none">
                <Highyield1Svg width={84} height={84} />
              </View>
            )}
          </View>
        )}

        {/* Summary & My Vest */}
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
    paddingHorizontal: 0,
    paddingVertical: 16,
  },
  headerBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  helpBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2a2a2a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 24, paddingBottom: 40 },
  balanceCard: {
    borderRadius: 16,
    padding: 18,
    marginBottom: 24,
    marginTop: 5,
    minHeight: 160,
    overflow: 'hidden',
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
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 0,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardTitle: { fontSize: 14, fontWeight: '500' },
  cardTitleSavings: { color: 'rgba(255,255,255,0.9)' },
  cardTitleGrowth: { color: 'rgba(255,255,255,0.8)' },
  currencyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  currencyBtnSavings: { backgroundColor: 'rgba(255,255,255,0.2)' },
  currencyBtnGrowth: { backgroundColor: 'rgba(255,255,255,0.1)' },
  currencyBtnText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#fff',
  },
  currencyIconRotate: { transform: [{ rotate: '360deg' }] },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  balanceSymbol: { fontSize: 20, fontWeight: '700', marginRight: 2 },
  balanceAmount: {
    fontSize: 20,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.9)',
  },
  balanceUnit: {
    fontSize: 14,
    marginLeft: 3,
    color: 'rgba(255,255,255,0.7)',
  },
  interestBlock: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  interestLabel: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 2,
  },
  interestValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  interestApy: { fontSize: 12, fontWeight: '400', color: 'rgba(255,255,255,0.7)' },
  cardImageWrap: {
    position: 'absolute',
    bottom: -20,
    right: -20,
    opacity: 0.8,
  },
  cardImageWrapGrowth: {
    position: 'absolute',
    bottom: -5,
    right: -5,
    opacity: 0.8,
  },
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
