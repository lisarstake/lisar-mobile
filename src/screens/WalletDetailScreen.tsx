import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { EarningsBreakdownDrawer } from '../components/general/EarningsBreakdownDrawer';
import Highyield3Svg from '../../assets/highyield-3.svg';
import Highyield1Svg from '../../assets/highyield-1.svg';
import {
  ChevronLeft,
  ChevronRight,
  ArrowDown,
  ArrowUp,
  PiggyBank,
  SquareMinus,
  CircleQuestionMark,
  Eye,
  EyeOff,
  RefreshCw,
  Plus,
  ChartPie,
  SendHorizontal,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RouteProp } from '@react-navigation/native';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/types';
import { useTransactions } from '../contexts/TransactionContext';
import { useWalletCard } from '../contexts/WalletCardContext';
import { useOverlay } from '../contexts/OverlayContext';
import { useIntentionalRefresh } from '../hooks/useRefresh';
import type { TransactionData } from '../services/transactions/transactionService';
import { COLORS } from '../theme/colors';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const H_PADDING = 24;
const CARD_GAP = 6;
const CARD_WIDTH_RATIO = 0.94;
const CARD_WIDTH = (SCREEN_WIDTH - H_PADDING * 2) * CARD_WIDTH_RATIO;
const SNAP_WIDTH = CARD_WIDTH + CARD_GAP;

export const WalletDetailScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<RootStackParamList, 'WalletDetail'>>();
  const navigation = useNavigation<import('@react-navigation/native-stack').NativeStackNavigationProp<RootStackParamList>>();
  const initialWalletType = route.params?.walletType ?? 'savings';
  const carouselIndexFromRoute = initialWalletType === 'staking' ? 1 : 0;

  const {
    cardData,
    displayCurrency,
    setDisplayCurrency,
    showBalance,
    setShowBalance,
    displayFiatSymbol,
  } = useWalletCard();

  const { transactions, isLoading: txLoading, refetch: refetchTransactions } = useTransactions();
  const carouselRef = useRef<ScrollView>(null);
  const [carouselIndex, setCarouselIndex] = useState(carouselIndexFromRoute);
  const [isCurrencyRotating, setIsCurrencyRotating] = useState(false);
  const [showEarningsDrawer, setShowEarningsDrawer] = useState(false);
  const scrollEndTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { showDrawer, hideDrawer } = useOverlay();

  const walletType = carouselIndex === 0 ? 'savings' : 'staking';

  const onRefresh = useCallback(async () => {
    await refetchTransactions();
  }, [refetchTransactions]);
  const { refreshControl, onScrollForRefresh } = useIntentionalRefresh(onRefresh);

  useEffect(() => {
    const idx = initialWalletType === 'staking' ? 1 : 0;
    setCarouselIndex(idx);
    const t = setTimeout(() => {
      carouselRef.current?.scrollTo({
        x: idx * SNAP_WIDTH,
        animated: true,
      });
    }, 100);
    return () => clearTimeout(t);
  }, [initialWalletType]);

  const handleCarouselScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const x = e.nativeEvent.contentOffset.x;
      const index = Math.round(x / SNAP_WIDTH);
      const clamped = Math.min(Math.max(index, 0), 1);
      setCarouselIndex(clamped);

      if (scrollEndTimeoutRef.current) clearTimeout(scrollEndTimeoutRef.current);
      scrollEndTimeoutRef.current = setTimeout(() => {
        scrollEndTimeoutRef.current = null;
      }, 150);
    },
    []
  );

  const handleCurrencyToggle = useCallback(() => {
    setDisplayCurrency(displayCurrency === 'USD' ? 'NGN' : 'USD');
    setIsCurrencyRotating(true);
    setTimeout(() => setIsCurrencyRotating(false), 600);
  }, [displayCurrency, setDisplayCurrency]);

  const filteredTransactions = useMemo(() => {
    if (walletType === 'savings') {
      return transactions.filter((tx) => tx.token_symbol?.toUpperCase() !== 'LPT');
    }
    return transactions.filter((tx) => tx.token_symbol?.toUpperCase() === 'LPT');
  }, [transactions, walletType]);

  const recentTransactions = useMemo(
    () => filteredTransactions.slice(0, 5),
    [filteredTransactions]
  );

  const getTransactionIcon = (tx: TransactionData) => {
    const color = getTxColor(tx);
    switch (tx.transaction_type) {
      case 'deposit':
        return <ArrowDown size={18} color={color} />;
      case 'withdrawal':
        return <ArrowUp size={18} color={color} />;
      case 'delegation':
      case 'mint':
        return <PiggyBank size={18} color={color} />;
      case 'undelegation':
      case 'burn':
        return <SquareMinus size={18} color={color} />;
      default:
        return <PiggyBank size={18} color={color} />;
    }
  };

  const getTransactionTitle = (tx: TransactionData) => {
    switch (tx.transaction_type) {
      case 'deposit':
        return 'Deposit';
      case 'withdrawal':
        return 'Withdraw';
      case 'delegation':
      case 'mint':
        return 'Vest';
      case 'undelegation':
      case 'burn':
        return 'Redeem';
      default:
        return 'Transaction';
    }
  };

  const getTxColor = (tx: TransactionData) =>
    tx.transaction_type === 'deposit' ||
      tx.transaction_type === 'mint' ||
      tx.transaction_type === 'delegation'
      ? '#C7EF6B'
      : '#FF6B6B';

  const getIconBackgroundColor = (tx: TransactionData) =>
    getTxColor(tx) === '#C7EF6B' ? 'rgba(199, 239, 107, 0.08)' : 'rgba(255, 107, 107, 0.08)';

  const getAmountColor = (tx: TransactionData) => getTxColor(tx);
  const getAmountPrefix = (tx: TransactionData) =>
    tx.transaction_type === 'deposit' ||
      tx.transaction_type === 'delegation' ||
      tx.transaction_type === 'mint'
      ? '+'
      : '-';

  const formatTxDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });

  const handleViewAllTransactions = () => {
    navigation.navigate('TransactionHistory');
  };

  return (
    <View style={styles.container}>
      {/* Sticky Header */}
      <View style={[styles.stickyHeader, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <ChevronLeft size={24} color={COLORS.accent} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Wallet</Text>
          <TouchableOpacity
            style={styles.helpBtn}
            onPress={() =>
              showDrawer(
                <View>
                  <View style={styles.handle} />
                  <Text style={styles.modalTitle}>
                    {walletType === 'savings' ? 'About Savings' : 'About Growth Fund'}
                  </Text>
                  <Text style={styles.modalText}>
                    {walletType === 'savings'
                      ? 'Stables offers lower yields with instant withdrawal capabilities.'
                      : 'High Yield offers higher APYs for maximum returns on your investment.'}
                  </Text>
                  <Text style={styles.modalText}>
                    {walletType === 'savings'
                      ? 'Perfect for emergency funds and short-term savings with stable returns.'
                      : 'Withdrawals are subject to a 7-day unbonding period before funds become available.'}
                  </Text>
                  <TouchableOpacity style={styles.modalClose} onPress={hideDrawer}>
                    <Text style={styles.modalCloseText}>Close</Text>
                  </TouchableOpacity>
                </View>
              )
            }
          >
            <CircleQuestionMark size={16} color="#86B3F7" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 100 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
        onScroll={onScrollForRefresh}
        scrollEventThrottle={16}
      >
        {/* Wallet Card Carousel */}
        <View style={styles.carouselWrap}>
          <ScrollView
            ref={carouselRef}
            horizontal
            pagingEnabled={false}
            snapToInterval={SNAP_WIDTH}
            snapToAlignment="start"
            decelerationRate="fast"
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.carouselContent}
            onMomentumScrollEnd={handleCarouselScroll}
            onScroll={handleCarouselScroll}
            scrollEventThrottle={16}
          >
            {cardData.map((card) => {
              const isSavings = card.type === 'savings';
              const displayInterest =
                displayCurrency === 'NGN' ? card.projectedInterestNgn : card.projectedInterestUsd;
              return (
                <View key={card.type} style={[styles.cardWrapper, { width: CARD_WIDTH }]}>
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
                            <Eye
                              size={18}
                              color={isSavings ? 'rgba(255,255,255,0.8)' : 'rgba(199,239,107,0.8)'}
                            />
                          ) : (
                            <EyeOff
                              size={18}
                              color={isSavings ? 'rgba(255,255,255,0.8)' : 'rgba(199,239,107,0.8)'}
                            />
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
                                : card.type === 'savings'
                                  ? card.balance.toFixed(2)
                                  : card.balance.toFixed(4)
                              : '••••'}
                          </Text>
                          {showBalance && displayCurrency !== 'NGN' && (
                            <Text
                              style={[
                                styles.balanceUnit,
                                isSavings ? styles.cardTitleSavings : styles.cardTitleGrowth,
                              ]}
                            >
                              {card.type === 'savings' ? 'USD' : 'LPT'}
                            </Text>
                          )}
                        </>
                      )}
                    </View>

                    <TouchableOpacity
                      style={styles.interestBlock}
                      onPress={() => setShowEarningsDrawer(true)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.interestLabel}>Interest earned this week</Text>
                      <Text style={styles.interestValue}>
                        {displayFiatSymbol}
                        {displayInterest.toLocaleString(undefined, {
                          minimumFractionDigits: displayCurrency === 'NGN' ? 2 : 3,
                          maximumFractionDigits: displayCurrency === 'NGN' ? 2 : 3,
                        })}
                        <Text style={styles.interestApy}> at ({card.apyPercent}% p.a)</Text>
                      </Text>
                    </TouchableOpacity>

                    {isSavings ? (
                      <View style={styles.cardImageWrap}>
                        <Highyield3Svg width={120} height={112} />
                      </View>
                    ) : (
                      <View style={styles.cardImageWrapGrowth}>
                        <Highyield1Svg width={84} height={84} />
                      </View>
                    )}
                  </View>
                </View>
              );
            })}
          </ScrollView>

          <View style={styles.indicators}>
            {cardData.map((_, i) => (
              <View
                key={i}
                style={[styles.indicator, i === carouselIndex ? styles.indicatorActive : styles.indicatorInactive]}
              />
            ))}
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsRow}>
          <View style={styles.actionCol}>
            <TouchableOpacity
              style={[styles.actionIconBtn, walletType === 'savings' ? styles.actionIconSavings : styles.actionIconGrowth]}
              onPress={() =>
                navigation.navigate('Deposit', {
                  walletType,
                  ...(walletType === 'savings' && { provider: 'perena', tierTitle: 'USD Plus' }),
                })
              }
            >
              <Plus size={25} color={walletType === 'savings' ? '#86B3F7' : COLORS.accent} />
            </TouchableOpacity>
            <Text style={styles.actionLabel}>Top up</Text>
          </View>
          <View style={styles.actionCol}>
            <TouchableOpacity
              style={[styles.actionIconBtn, walletType === 'savings' ? styles.actionIconSavings : styles.actionIconGrowth]}
              onPress={() => {
                if (walletType === 'savings') {
                  navigation.navigate('Save', { walletType: 'savings', provider: 'perena', tierTitle: 'USD Plus' });
                } else {
                  navigation.navigate('Validator', { tierName: 'Stake' });
                }
              }}
            >
              <PiggyBank size={25} color={walletType === 'savings' ? '#86B3F7' : COLORS.accent} />
            </TouchableOpacity>
            <Text style={styles.actionLabel}>Vest</Text>
          </View>
          <View style={styles.actionCol}>
            <TouchableOpacity
              style={[styles.actionIconBtn, walletType === 'savings' ? styles.actionIconSavings : styles.actionIconGrowth]}
              onPress={() => navigation.navigate('Portfolio', { walletType })}
            >
              <ChartPie size={22} color={walletType === 'savings' ? '#86B3F7' : COLORS.accent} />
            </TouchableOpacity>
            <Text style={styles.actionLabel}>Portfolio</Text>
          </View>
          <View style={styles.actionCol}>
            <TouchableOpacity
              style={[styles.actionIconBtn, walletType === 'savings' ? styles.actionIconSavings : styles.actionIconGrowth]}
              onPress={() =>
                navigation.navigate('Withdraw', {
                  walletType,
                  ...(walletType === 'savings' && { provider: 'perena' as const, tierTitle: 'USD Plus' }),
                })
              }
            >
              <SendHorizontal size={22} color={walletType === 'savings' ? '#86B3F7' : COLORS.accent} />
            </TouchableOpacity>
            <Text style={styles.actionLabel}>Withdraw</Text>
          </View>
        </View>

        {/* Recent transactions */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent transactions</Text>
            {transactions.length > 0 && (
              <TouchableOpacity onPress={handleViewAllTransactions}>
                <Text
                  style={[
                    styles.seeAllText,
                    walletType === 'savings' ? styles.seeAllSavings : styles.seeAllGrowth,
                  ]}
                >
                  See all
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {txLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color={COLORS.accent} />
            </View>
          ) : recentTransactions.length === 0 ? (
            <View style={styles.emptyTx}>
              <Text style={styles.emptyTxText}>No recent transactions</Text>
              <Text style={styles.emptyTxSub}>Your most recent activity will appear here.</Text>
            </View>
          ) : (
            <View style={styles.txCard}>
              {recentTransactions.map((tx) => (
                <TouchableOpacity
                  key={tx.id}
                  style={styles.txRow}
                  onPress={() => navigation.navigate('TransactionDetail', { id: tx.id })}
                  activeOpacity={0.7}
                >
                  <View style={[styles.txIcon, { backgroundColor: getIconBackgroundColor(tx) }]}>
                    {getTransactionIcon(tx)}
                  </View>
                  <View style={styles.txContent}>
                    <Text style={styles.txTitle} numberOfLines={1}>
                      {getTransactionTitle(tx)}
                    </Text>
                    <Text style={styles.txTime}>{formatTxDate(tx.created_at)}</Text>
                  </View>
                  <Text style={[styles.txAmount, { color: getAmountColor(tx) }]} numberOfLines={1}>
                    {getAmountPrefix(tx)}
                    {parseFloat(tx.amount).toFixed(2)} {tx.token_symbol}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Earnings Breakdown Drawer */}
      <EarningsBreakdownDrawer
        isOpen={showEarningsDrawer}
        onClose={() => setShowEarningsDrawer(false)}
        balance={
          walletType === 'savings'
            ? cardData[0]?.displayBalanceValue ?? 0
            : cardData[1]?.displayBalanceValue ?? 0
        }
        apyPercent={
          walletType === 'savings'
            ? cardData[0]?.apyPercent ?? '0'
            : cardData[1]?.apyPercent ?? '0'
        }
        displayCurrency={displayCurrency}
        displayFiatSymbol={displayFiatSymbol}
        cardType={walletType}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.screenBg,
  },
  stickyHeader: {
    backgroundColor: COLORS.screenBg,
    paddingHorizontal: 24,
    zIndex: 100,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 0,
    paddingVertical: 16,
  },

  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  helpBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#2a2a2a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: { flex: 1 },
  scrollContent: {
    paddingHorizontal: H_PADDING,
    paddingBottom: 40,
  },
  carouselWrap: { marginBottom: 16 },
  carouselContent: {
    paddingBottom: 8,
    gap: CARD_GAP,
  },
  cardWrapper: {
    marginRight: CARD_GAP,
  },
  balanceCard: {
    borderRadius: 16,
    padding: 18,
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
  cardTitle: {
    fontSize: 14,
    fontWeight: '500',
  },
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
  indicators: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  indicator: {
    height: 6,
    borderRadius: 3,
  },
  indicatorActive: {
    width: 24,
    backgroundColor: '#86B3F7',
  },
  indicatorInactive: {
    width: 6,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 8,
    marginBottom: 24,
  },
  actionCol: { alignItems: 'center' },
  actionIconBtn: {
    width: 56,
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  actionIconSavings: { backgroundColor: 'rgba(134, 179, 247, 0.2)' },
  actionIconGrowth: { backgroundColor: 'rgba(199, 239, 107, 0.2)' },
  actionLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
  },
  section: { marginBottom: 24 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.8)',
  },
  seeAllText: {
    fontSize: 14,
    fontWeight: '500',
  },
  seeAllSavings: { color: '#86B3F7' },
  seeAllGrowth: { color: COLORS.accent },
  loadingContainer: { paddingVertical: 24, alignItems: 'center' },
  emptyTx: {
    paddingVertical: 40,
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  emptyTxText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#9ca3af',
  },
  emptyTxSub: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
  },
  txCard: {
    backgroundColor: '#151515',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    overflow: 'hidden',
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
  },
  txIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  txContent: { flex: 1, minWidth: 0 },
  txTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '500',
  },
  txTime: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 12,
    marginTop: 2,
  },
  txAmount: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 12,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: '#4b5563',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 16,
  },
  modalText: {
    fontSize: 14,
    lineHeight: 22,
    color: '#9ca3af',
    marginBottom: 12,
  },
  modalClose: {
    marginTop: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalCloseText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
});
