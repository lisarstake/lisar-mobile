import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { useWallet } from '../contexts/WalletContext';
import { useDelegation } from '../contexts/DelegationContext';
import { useCampaign } from '../contexts/CampaignContext';
import { usePrices, getCurrencySymbol } from '../hooks/usePrices';
import { Ionicons } from '@expo/vector-icons';
import { ChevronRight } from 'lucide-react-native';
import { AddCashModal } from '../components/AddCashModal';
import { PortfolioSelectionModal } from '../components/PortfolioSelectionModal';
import { LisarLines } from '../components/ui/LisarLines';
import Highyield3Svg from '../../assets/highyield-3.svg';
import Highyield1Svg from '../../assets/highyield-1.svg';
import { useNotification } from '../contexts/NotificationContext';
import { notificationService, SystemNotification } from '../services/notifications/notificationService';
import { COLORS } from '../theme/colors';

const DISMISSED_IDS_KEY = 'dismissed_system_notifications';

const ADD_CASH_AMOUNTS = [20000, 50000, 100000, 250000, 500000];

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<{
    navigate: (name: string, params?: object) => void;
  }>();
  const insets = useSafeAreaInsets();
  const { state } = useAuth();
  const {
    stablesBalance,
    highyieldBalance,
    stablesLoading,
    highyieldLoading,
    isLoading: walletLoading,
  } = useWallet();
  const { delegatorStakeProfile, isLoading: delegationLoading } = useDelegation();
  const { campaignStatus } = useCampaign();
  const { prices } = usePrices();

  const [showBalance, setShowBalance] = useState(true);
  const [displayCurrency, setDisplayCurrency] = useState<'USD' | 'NGN'>('NGN');

  useEffect(() => {
    AsyncStorage.getItem('wallet_show_balance').then((saved) => {
      if (saved != null) {
        try {
          setShowBalance(JSON.parse(saved));
        } catch {
          // ignore
        }
      }
    });
  }, []);
  useEffect(() => {
    AsyncStorage.setItem('wallet_show_balance', JSON.stringify(showBalance));
  }, [showBalance]);
  const [showAddCashModal, setShowAddCashModal] = useState(false);
  const [showPortfolioModal, setShowPortfolioModal] = useState(false);
  const [selectedAddAmount, setSelectedAddAmount] = useState<number | null>(null);
  const [systemNotifications, setSystemNotifications] = useState<SystemNotification[]>([]);
  const [dismissedNotificationIds, setDismissedNotificationIds] = useState<Set<string>>(new Set());
  const { unreadCount } = useNotification();

  useEffect(() => {
    AsyncStorage.getItem(DISMISSED_IDS_KEY).then((saved) => {
      if (saved) {
        try {
          const arr = JSON.parse(saved) as string[];
          setDismissedNotificationIds(new Set(arr));
        } catch {
          // ignore
        }
      }
    });
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(DISMISSED_IDS_KEY, JSON.stringify([...dismissedNotificationIds]));
  }, [dismissedNotificationIds]);

  useEffect(() => {
    notificationService.getSystemNotifications(10).then((res) => {
      if (res.success && res.data) setSystemNotifications(res.data);
    });
  }, []);

  const activeSystemNotifications = useMemo(
    () => systemNotifications.filter((n) => !dismissedNotificationIds.has(n.id)),
    [systemNotifications, dismissedNotificationIds]
  );

  const handleDismissNotification = (id: string) => {
    setDismissedNotificationIds((prev) => new Set([...prev, id]));
  };

  const fiatCurrency = (state.user?.fiat_type || 'USD').toUpperCase();
  const fiatSymbol = getCurrencySymbol(fiatCurrency);

  const totalUsdBalance = useMemo(() => {
    const lptPriceInUsd = prices.lpt || 0;
    const unstakedLpt = highyieldBalance ?? 0;
    const stakedLpt = delegatorStakeProfile
      ? parseFloat(delegatorStakeProfile.currentStake || '0')
      : 0;
    const totalLpt = unstakedLpt + stakedLpt;
    const lptUsdValue = totalLpt * lptPriceInUsd;
    const stablesUsdValue = stablesBalance ?? 0;
    return lptUsdValue + stablesUsdValue;
  }, [highyieldBalance, stablesBalance, prices.lpt, delegatorStakeProfile]);

  const displayBalance = useMemo(() => {
    return displayCurrency === 'NGN'
      ? totalUsdBalance * (prices.ngn || 0)
      : totalUsdBalance;
  }, [displayCurrency, totalUsdBalance, prices.ngn]);

  const displayCurrencySymbol = displayCurrency === 'NGN' ? '₦' : '$';

  const isBalanceLoading =
    walletLoading || delegationLoading || stablesLoading || highyieldLoading;

  const campaignStatusLabel = useMemo(() => {
    const status = campaignStatus as { current_tier?: number; enrollment?: object } | null;
    const isOngoing =
      !!status &&
      (typeof status.current_tier === 'number' ||
        (status.enrollment && Object.keys(status.enrollment).length > 0));
    return isOngoing ? 'ongoing' : 'not started';
  }, [campaignStatus]);

  const formattedBalance = showBalance
    ? displayBalance.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
    : '••••';

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 16 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header - scrolls with content */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity
              style={styles.avatar}
              onPress={() => navigation.navigate('Profile')}
            >
              {state.user?.img ? (
                <Image
                  source={{ uri: state.user.img }}
                  style={styles.avatarImage}
                />
              ) : (
                <Text style={styles.avatarText}>
                  {state.user?.full_name?.charAt(0) ||
                    state.user?.email?.charAt(0) ||
                    'U'}
                </Text>
              )}
            </TouchableOpacity>
            <View>
              <Text style={styles.welcomeText}>Welcome 👋</Text>
              <Text style={styles.userName}>
                {state.user?.full_name?.split(' ')[0] || 'User'}!
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.notificationButton}
            onPress={() => navigation.navigate('Notifications')}
          >
            <View>
              <Ionicons name="notifications-outline" size={20} color="#86B3F7" />
              {unreadCount > 0 && (
                <View style={styles.notificationBadge}>
                  <Text style={styles.notificationBadgeText}>
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </Text>
                </View>
              )}
            </View>
          </TouchableOpacity>
        </View>

        {/* Total Balance Card */}
        <View style={styles.balanceCard}>
          <LisarLines position="top-right" width={185} height={140} />
          <View style={styles.balanceContent}>
            <View style={styles.balanceHeader}>
              <Text style={styles.balanceLabel}>Total Balance</Text>
              <TouchableOpacity
                onPress={() => setShowBalance(!showBalance)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons
                  name={showBalance ? 'eye-outline' : 'eye-off-outline'}
                  size={16}
                  color="rgba(255,255,255,0.6)"
                />
              </TouchableOpacity>
            </View>
            {isBalanceLoading ? (
              <View style={styles.balanceLoading}>
                <Text style={styles.balanceAmount}>••••</Text>
              </View>
            ) : (
              <TouchableOpacity
                onPress={() =>
                  setDisplayCurrency((c) => (c === 'USD' ? 'NGN' : 'USD'))
                }
              >
                <Text style={styles.balanceAmount}>
                  {showBalance ? `${displayCurrencySymbol}${formattedBalance}` : '••••'}
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.viewPortfolioButton}
              onPress={() => setShowPortfolioModal(true)}
            >
              <Text style={styles.viewPortfolioText}>View Portfolio</Text>
              <ChevronRight size={14} color={COLORS.accent} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Divider */}
        <View style={styles.divider}>
          <View style={styles.dividerLine} />
        </View>

        {/* System Notifications */}
        {activeSystemNotifications.length > 0 ? (
          <View style={styles.notificationStack}>
            {activeSystemNotifications.length > 2 && (
              <View style={[styles.notificationCardStacked, styles.notificationCardStackedBack2]} />
            )}
            {activeSystemNotifications.length > 1 && (
              <View style={[styles.notificationCardStacked, styles.notificationCardStackedBack1]} />
            )}
            {(() => {
              const notification = activeSystemNotifications[0];
              const severity = notification.metadata?.severity;
              const isWarning = severity === 'warning';
              const isError = severity === 'error' || severity === 'critical';
              const borderColor = isWarning ? 'rgba(234,179,11,0.5)' : isError ? 'rgba(239,68,68,0.5)' : 'rgba(134,179,247,0.5)';
              const iconColor = isWarning ? '#eab308' : isError ? '#ef4444' : '#86B3F7';
              const iconBg = isWarning ? 'rgba(234,179,11,0.2)' : isError ? 'rgba(239,68,68,0.2)' : 'rgba(134,179,247,0.2)';
              return (
                <View key={notification.id} style={[styles.notificationCard, { borderColor }]}>
                  <TouchableOpacity
                    style={styles.notificationDismiss}
                    onPress={() => handleDismissNotification(notification.id)}
                  >
                    <Ionicons name="close" size={14} color="#9a9a9a" />
                  </TouchableOpacity>
                  <View style={styles.notificationRow}>
                    <View style={[styles.notificationIcon, { backgroundColor: iconBg }]}>
                      <Ionicons name="notifications" size={20} color={iconColor} />
                    </View>
                    <View style={styles.notificationContent}>
                      <Text style={styles.notificationTitle}>{notification.title}</Text>
                      <Text style={styles.notificationMessage}>{notification.message}</Text>
                    </View>
                  </View>
                </View>
              );
            })()}
          </View>
        ) : (
          <TouchableOpacity
            style={[
              styles.campaignCard,
              campaignStatusLabel === 'ongoing' && styles.campaignCardOngoing,
            ]}
            onPress={() => navigation.navigate('Campaign')}
            activeOpacity={0.9}
          >
            <Image
              source={require('../../assets/campaign1.jpg')}
              style={styles.campaignImage}
              resizeMode="cover"
            />
            <View style={styles.campaignContent}>
              <Text style={styles.campaignTitle}>
                Early Savers ({campaignStatusLabel})
              </Text>
              <Text style={styles.campaignDescription}>
                Earn rewards and perks building healthy saving habits.
                {campaignStatusLabel === 'not started' && ' Click to get started now!'}
              </Text>
            </View>
          </TouchableOpacity>
        )}

        {/* Add Cash Section */}
        <View style={styles.addCashSection}>
          <Text style={styles.sectionTitle}>
            Add Cash <Text style={styles.emoji}>💸</Text>
          </Text>
          <View style={styles.addCashGrid}>
            {ADD_CASH_AMOUNTS.map((amount) => (
              <TouchableOpacity
                key={amount}
                style={styles.addCashButton}
                onPress={() => {
                  setSelectedAddAmount(amount);
                  setShowAddCashModal(true);
                }}
              >
                <Text style={styles.addCashButtonText}>
                  {fiatSymbol}{(amount / 1000).toFixed(0)}K
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={styles.addCashButton}
              onPress={() => {
                setSelectedAddAmount(null);
                setShowAddCashModal(true);
              }}
            >
              <Ionicons name="add" size={16} color="rgba(255,255,255,0.6)" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Earn on Lisar - Savings & Growth Cards */}
        <View style={styles.earnSection}>
          <Text style={styles.sectionTitle}>Earn on Lisar</Text>

          {/* Savings Card - Blue */}
          <TouchableOpacity
            style={styles.savingsCard}
            onPress={() => navigation.navigate('WalletDetail', { walletType: 'savings' })}
            activeOpacity={0.9}
          >
            <View style={styles.cardContent}>
              <View>
                <Text style={styles.cardTitle}>Savings</Text>
                <Text style={styles.savingsCardDesc}>
                  Earn steady returns on stablecoin savings. Ideal for emergency
                  funds and short-term goals.
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.savingsCardButton}
              onPress={() => navigation.navigate('WalletDetail', { walletType: 'savings' })}
            >
              <Text style={styles.savingsCardButtonText}>Start Saving</Text>
            </TouchableOpacity>
            <View style={styles.cardImageWrap}>
              <Highyield3Svg width={120} height={112} />
            </View>
          </TouchableOpacity>

          {/* Growth Card - Green border */}
          <TouchableOpacity
            style={styles.growthCard}
            onPress={() => navigation.navigate('WalletDetail', { walletType: 'staking' })}
            activeOpacity={0.9}
          >
            <View style={styles.cardContent}>
              <View>
                <Text style={styles.cardTitle}>Growth</Text>
                <Text style={styles.growthCardDesc}>
                  Earn higher returns by staking. Better for long-term investment
                  goals.
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.growthCardButton}
              onPress={() => navigation.navigate('WalletDetail', { walletType: 'staking' })}
            >
              <Text style={styles.growthCardButtonText}>Start Earning</Text>
            </TouchableOpacity>
            <View style={styles.growthCardImageWrap}>
              <Highyield1Svg width={84} height={84} />
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <AddCashModal
        visible={showAddCashModal}
        onClose={() => {
          setShowAddCashModal(false);
          setSelectedAddAmount(null);
        }}
        selectedAmount={selectedAddAmount}
        currencySymbol={fiatSymbol}
        onSelectDestination={(dest) => {
          setShowAddCashModal(false);
          setSelectedAddAmount(null);
          navigation.navigate('Deposit', {
            walletType: dest === 'savings' ? 'savings' : 'staking',
            presetAmount: selectedAddAmount ?? undefined,
          });
        }}
      />

      <PortfolioSelectionModal
        isOpen={showPortfolioModal}
        onClose={() => setShowPortfolioModal(false)}
        onSelect={(portfolio) => {
          setShowPortfolioModal(false);
          navigation.navigate('Portfolio', {
            walletType: portfolio === 'savings' ? 'savings' : 'staking',
          });
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.screenBg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 0,
    paddingBottom: 20,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#86B3F7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  avatarText: {
    color: '#000',
    fontWeight: '700',
    fontSize: 16,
  },
  welcomeText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
  },
  userName: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '600',
  },
  notificationButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2a2a2a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationBadge: {
    position: 'absolute',
    top: -12,
    right: -12,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#ef4444',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  notificationBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 100,
  },
  balanceCard: {
    backgroundColor: '#0f0f0f',
    borderRadius: 20,
    padding: 24,
    minHeight: 100,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    marginBottom: 0,
    overflow: 'hidden',
    position: 'relative',
  },
  decorBlur1: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 128,
    height: 128,
    borderRadius: 64,
    backgroundColor: 'rgba(199, 239, 107, 0.05)',
  },
  decorBlur2: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(134, 179, 247, 0.05)',
  },
  balanceContent: {
    position: 'relative',
    zIndex: 10,
    alignItems: 'center',
  },
  balanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 8,
  },
  balanceLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
  },
  balanceLoading: {
    marginBottom: 8,
  },
  balanceAmount: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
  },
  viewPortfolioButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 4
  },
  viewPortfolioText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 10,

  },
  divider: {
    alignItems: 'center',
    marginVertical: 10,
  },
  dividerLine: {
    width: 32,
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 2,
  },
  notificationStack: {
    position: 'relative',
    marginBottom: 24,
  },
  notificationCardStacked: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    minHeight: 72,
    backgroundColor: '#151515',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  notificationCardStackedBack2: {
    transform: [{ translateY: 8 }, { scale: 0.96 }],
    opacity: 0.4,
  },
  notificationCardStackedBack1: {
    transform: [{ translateY: 4 }, { scale: 0.98 }],
    opacity: 0.6,
  },
  notificationCard: {
    backgroundColor: '#0f0f0f',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    position: 'relative',
  },
  notificationDismiss: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#2a2a2a',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  notificationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingRight: 28,
  },
  notificationIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationContent: { flex: 1, minWidth: 0 },
  notificationTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  notificationMessage: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    lineHeight: 18,
  },
  campaignCard: {
    backgroundColor: '#0f0f0f',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.8)',
    marginBottom: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    overflow: 'hidden',
  },
  campaignCardOngoing: {
    borderColor: 'rgba(199, 239, 107, 0.6)',
  },
  campaignImage: {
    width: 48,
    height: 56,
    borderRadius: 8,
  },
  campaignContent: {
    flex: 1,
  },
  campaignTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  campaignDescription: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 13,
  },
  addCashSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 16,
  },
  emoji: {
    color: COLORS.text,
  },
  addCashGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  addCashButton: {
    flex: 1,
    minWidth: '30%',
    paddingVertical: 10,
    height: 42,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: '#0f0f0f',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addCashButtonText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    fontWeight: '500',
  },
  earnSection: {
    marginBottom: 24,

  },
  savingsCard: {
    backgroundColor: '#6da7fd',
    borderRadius: 20,
    padding: 20,
    borderWidth: 2,
    borderColor: 'rgba(134, 179, 247, 0.3)',
    marginBottom: 16,
    overflow: 'hidden',
  },
  cardContent: {
    marginBottom: 16,
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  savingsCardDesc: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 14,
  },
  savingsCardButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: 24,
    paddingVertical: 10,
    backgroundColor: '#438af6',
    borderRadius: 24,
  },
  savingsCardButtonText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '600',
  },
  cardImageWrap: {
    position: 'absolute',
    bottom: -20,
    right: -20,
    opacity: 0.8,
  },
  growthCard: {
    backgroundColor: 'transparent',
    borderRadius: 20,
    padding: 20,
    borderWidth: 2,
    borderColor: 'rgba(199, 239, 107, 0.3)',
    overflow: 'hidden',
  },
  growthCardDesc: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 14,
  },
  growthCardButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: 24,
    paddingVertical: 10,
    backgroundColor: '#a3d039',
    borderRadius: 24,
  },
  growthCardButtonText: {
    color: '#000',
    fontSize: 12,
    fontWeight: '600',
  },
  growthCardImageWrap: {
    position: 'absolute',
    bottom: -5,
    right: -5,
    opacity: 0.8,
  },
});
