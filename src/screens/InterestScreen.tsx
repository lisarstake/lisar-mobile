import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CircleQuestionMark, ChevronDown } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { useStablesApy, FALLBACK_PERENA, FALLBACK_GROWTH } from '../hooks/useStablesApy';
import { useOrchestrators } from '../hooks/useOrchestrators';
import { delegationService } from '../services/delegation/delegationService';
import { formatNumber, parseFormattedNumber } from '../lib/formatters';
import { useOverlay } from '../contexts/OverlayContext';
import { COLORS } from '../theme/colors';
import Highyield3Svg from '../../assets/highyield-3.svg';
import Highyield1Svg from '../../assets/highyield-1.svg';

type AccountPlan = { id: 'savings' | 'growth'; name: string; apy: number };
type Currency = 'USD' | 'LPT' | 'NGN' | 'GBP';

export const InterestScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { state } = useAuth();
  const { perena: perenaApy, growth: growthApy } = useStablesApy();
  const { orchestrators } = useOrchestrators();
  const { showDrawer, hideDrawer } = useOverlay();

  const [showCurrencyDropdown, setShowCurrencyDropdown] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<AccountPlan>({
    id: 'savings',
    name: 'Savings',
    apy: 14,
  });
  const [delegationAmount, setDelegationAmount] = useState('0');
  const [selectedCurrency, setSelectedCurrency] = useState<Currency>(
    (state.user?.fiat_type as Currency) || 'USD'
  );
  const [yieldLoading, setYieldLoading] = useState(false);
  const [projections, setProjections] = useState<
    Array<{ period: string; projectedReward: number; currency?: string }>
  >([]);

  const currencies: Currency[] = ['USD', 'LPT', 'NGN', 'GBP'];

  const effectiveSavingsApy = (perenaApy ?? FALLBACK_PERENA) * 100;
  const effectiveGrowthApy = useMemo(() => {
    if (growthApy !== null) return growthApy * 100;
    const orch = orchestrators?.[0];
    if (orch?.apy != null) {
      const v = orch.apy;
      const parsed =
        typeof v === 'string' ? parseFloat(String(v).replace('%', '')) : typeof v === 'number' ? v : 0;
      return parsed || 68;
    }
    return 68;
  }, [growthApy, orchestrators]);

  const accountPlans: AccountPlan[] = useMemo(
    () => [
      { id: 'savings' as const, name: 'Savings', apy: effectiveSavingsApy },
      { id: 'growth' as const, name: 'Growth', apy: effectiveGrowthApy },
    ],
    [effectiveSavingsApy, effectiveGrowthApy]
  );

  const openAccountDrawer = () => {
    showDrawer(
      <Pressable onPress={(e) => e.stopPropagation()}>
        <View style={styles.drawerHandle} />
        <Text style={styles.drawerTitle}>Select Account</Text>
        <View style={styles.drawerOptions}>
          {accountPlans.map((plan) => (
            <TouchableOpacity
              key={plan.id}
              style={[
                styles.drawerOption,
                selectedPlan.id === plan.id && styles.drawerOptionActive,
              ]}
              onPress={() => {
                setSelectedPlan(plan);
                hideDrawer();
              }}
              activeOpacity={0.8}
            >
              {plan.id === 'savings' ? (
                <Highyield3Svg width={40} height={40} />
              ) : (
                <Highyield1Svg width={32} height={32} />
              )}
              <View style={styles.drawerOptionContent}>
                <Text style={styles.drawerOptionText}>{plan.name}</Text>
                <Text style={styles.drawerOptionSubtext}>APY: {plan.apy.toFixed(1)}%</Text>
              </View>
              {selectedPlan.id === plan.id && (
                <Ionicons name="checkmark-circle" size={22} color={COLORS.accent} />
              )}
            </TouchableOpacity>
          ))}
        </View>
      </Pressable>
    );
  };

  const currentPlan = accountPlans.find((p) => p.id === selectedPlan.id);

  const apy = accountPlans.find((p) => p.id === selectedPlan.id)?.apy ?? selectedPlan.apy ?? 0;
  const numericAmount = parseFloat(parseFormattedNumber(delegationAmount)) || 0;
  const fallbackDailyYield = (numericAmount * apy) / 100 / 365;
  const fallbackMonthlyYield = fallbackDailyYield * 30;
  const fallbackYearlyYield = (numericAmount * apy) / 100;
  const fallbackYearlyTotal = numericAmount + fallbackYearlyYield;

  useEffect(() => {
    if (!selectedPlan || numericAmount <= 0 || !Number.isFinite(apy) || apy <= 0) {
      setProjections([]);
      setYieldLoading(false);
      return;
    }
    setYieldLoading(true);
    delegationService
      .calculateYield({
        amount: numericAmount,
        apy: `${apy}%`,
        period: '',
        includeCurrencyConversion: selectedCurrency !== 'LPT',
        currency: selectedCurrency,
      })
      .then((res) => {
        const data = (res as { data?: unknown })?.data ?? res;
        const serverProjections = (data as { projections?: unknown })?.projections ?? data;
        let next: Array<{ period: string; projectedReward: number; currency?: string }> = [];
        if (Array.isArray(serverProjections)) {
          next = serverProjections.map((p: { period?: string; projectedReward?: number; currency?: string }) => ({
            period: String(p.period ?? ''),
            projectedReward: Number(p.projectedReward ?? 0) + numericAmount,
            currency: p.currency ?? 'USD',
          }));
        } else if (serverProjections && typeof serverProjections === 'object') {
          next = Object.keys(serverProjections as Record<string, unknown>).map((k) => {
            const v = (serverProjections as Record<string, { projectedReward?: number; currency?: string }>)[k];
            return {
              period: k,
              projectedReward: Number(v?.projectedReward ?? 0) + numericAmount,
              currency: v?.currency ?? 'USD',
            };
          });
        }
        setProjections(next);
      })
      .catch(() => setProjections([]))
      .finally(() => setYieldLoading(false));
  }, [numericAmount, apy, selectedPlan, selectedCurrency]);

  const yearlyProjected = projections.find((p) =>
    p.period.toLowerCase().includes('year')
  )?.projectedReward ?? fallbackYearlyTotal;
  const dailyReward =
    (projections.find((p) => p.period.toLowerCase().includes('day'))?.projectedReward ??
      numericAmount + fallbackDailyYield) - numericAmount;
  const monthlyReward =
    (projections.find((p) => p.period.toLowerCase().includes('month'))?.projectedReward ??
      numericAmount + fallbackMonthlyYield) - numericAmount;
  const yearlyReward =
    (projections.find((p) => p.period.toLowerCase().includes('year'))?.projectedReward ??
      fallbackYearlyTotal) - numericAmount;

  return (
    <View style={styles.container}>
      {/* Sticky Header */}
      <View style={[styles.stickyHeader, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Interest Calculator</Text>
            <Text style={styles.subtitle}>Calculate your potential earnings</Text>
          </View>
          <TouchableOpacity style={styles.helpButton}>
            <CircleQuestionMark size={16} color="#86B3F7" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Select Account */}
        <View style={styles.section}>
          <Text style={styles.label}>Select Account</Text>
          <TouchableOpacity
            style={styles.accountSelector}
            onPress={openAccountDrawer}
            activeOpacity={0.7}
          >
            {selectedPlan.id === 'savings' ? (
              <Highyield3Svg width={40} height={40} />
            ) : (
              <Highyield1Svg width={32} height={32} />
            )}
            <Text style={styles.accountSelectorText}>
              {currentPlan?.name || 'Select Account'} - APY: {currentPlan?.apy.toFixed(1) ?? 0}%
            </Text>
            <ChevronDown size={16} color="#9ca3af" />
          </TouchableOpacity>
        </View>

        {/* Amount */}
        <View style={styles.section}>
          <View style={styles.amountHeader}>
            <Text style={styles.label}>Amount</Text>
            <TouchableOpacity
              style={styles.currencyToggle}
              onPress={() => setShowCurrencyDropdown(!showCurrencyDropdown)}
            >
              <Text style={styles.currencyToggleText}>({selectedCurrency})</Text>
              <Ionicons
                name="chevron-down"
                size={16}
                color="#fff"
                style={showCurrencyDropdown && { transform: [{ rotate: '180deg' }] }}
              />
            </TouchableOpacity>
          </View>
          {showCurrencyDropdown && (
            <View style={styles.currencyDropdown}>
              {currencies.map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[
                    styles.currencyOption,
                    selectedCurrency === c && styles.currencyOptionActive,
                  ]}
                  onPress={() => {
                    setSelectedCurrency(c);
                    setShowCurrencyDropdown(false);
                  }}
                >
                  <Text
                    style={[
                      styles.currencyOptionText,
                      selectedCurrency === c && styles.currencyOptionTextActive,
                    ]}
                  >
                    {c}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          <TextInput
            style={styles.input}
            value={delegationAmount ? formatNumber(delegationAmount) : ''}
            onChangeText={(t) => {
              const raw = parseFormattedNumber(t).replace(/[^0-9.]/g, '');
              setDelegationAmount(raw);
            }}
            placeholder={`Enter amount in ${selectedCurrency}`}
            placeholderTextColor="#6b7280"
            keyboardType="decimal-pad"
          />
        </View>

        {/* Projected Annual Earning */}
        <View style={styles.projectedCard}>
          <Text style={styles.projectedLabel}>Projected Annual Earning</Text>
          {yieldLoading ? (
            <ActivityIndicator size="small" color={COLORS.accent} style={styles.loader} />
          ) : (
            <Text style={styles.projectedAmount}>
              {formatNumber(yearlyProjected, 2)} {selectedCurrency}
            </Text>
          )}
          <Text style={styles.apyBadge}>= {apy}% APY</Text>
        </View>

        {/* Projected Returns */}
        <View style={styles.returnsSection}>
          <Text style={styles.returnsTitle}>Projected Returns</Text>
          <View style={styles.returnsCard}>
            <View style={styles.returnsRow}>
              <Text style={styles.returnsLabel}>Daily</Text>
              {yieldLoading ? (
                <ActivityIndicator size="small" color={COLORS.accent} />
              ) : (
                <Text style={styles.returnsValue}>
                  {formatNumber(dailyReward, 2)} {selectedCurrency}
                </Text>
              )}
            </View>
            <View style={styles.returnsRow}>
              <Text style={styles.returnsLabel}>Monthly</Text>
              {yieldLoading ? (
                <ActivityIndicator size="small" color={COLORS.accent} />
              ) : (
                <Text style={styles.returnsValue}>
                  {formatNumber(monthlyReward, 2)} {selectedCurrency}
                </Text>
              )}
            </View>
            <View style={styles.returnsRow}>
              <Text style={styles.returnsLabel}>Yearly Return</Text>
              {yieldLoading ? (
                <ActivityIndicator size="small" color={COLORS.accent} />
              ) : (
                <Text style={styles.returnsValue}>
                  {formatNumber(yearlyReward, 2)} {selectedCurrency}
                </Text>
              )}
            </View>
            <View style={[styles.returnsRow, styles.returnsRowBorder]}>
              <Text style={styles.returnsLabelBold}>Total Annual Earning</Text>
              {yieldLoading ? (
                <ActivityIndicator size="small" color={COLORS.accent} />
              ) : (
                <Text style={styles.returnsValueBold}>
                  {formatNumber(yearlyProjected, 2)} {selectedCurrency}
                </Text>
              )}
            </View>
          </View>
        </View>

        {/* Disclaimer */}
        <Text style={styles.disclaimer}>
          These calculations are estimates based on current APY. Actual returns may
          vary based on network performance and market conditions.
        </Text>
      </ScrollView>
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
  drawerHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#4b5563',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
  },
  drawerTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 20,
  },
  drawerOptions: {
    gap: 4,
  },
  drawerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: '#121212',
    borderRadius: 12,
    marginBottom: 8,
  },
  drawerOptionActive: {
    borderWidth: 1,
    borderColor: COLORS.accent,
  },
  drawerOptionContent: {
    flex: 1,
  },
  drawerOptionText: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '500',
  },
  drawerOptionSubtext: {
    color: '#9ca3af',
    fontSize: 13,
    marginTop: 2,
  },
  accountSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#121212',
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  accountSelectorText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '500',
  },
  scrollView: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 24,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
  },
  helpButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#2a2a2a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  section: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    color: '#9ca3af',
    fontWeight: '500',
    marginBottom: 8,
  },
  planPicker: {
    flexDirection: 'row',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    padding: 4,
  },
  planOption: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  planOptionActive: {
    backgroundColor: '#2a2a2a',
  },
  planOptionText: {
    color: '#fff',
    fontSize: 14,
  },
  planOptionTextActive: {
    color: COLORS.accent,
  },
  amountHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 0,
  },
  currencyToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  currencyToggleText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    fontWeight: '500',
  },
  currencyDropdown: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    marginBottom: 12,
    overflow: 'hidden',
  },
  currencyOption: {
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  currencyOptionActive: {
    backgroundColor: '#2a2a2a',
  },
  currencyOptionText: {
    color: '#fff',
    fontSize: 14,
  },
  currencyOptionTextActive: {
    color: COLORS.accent,
  },
  input: {
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    color: COLORS.text,
    fontSize: 16,
  },
  projectedCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 24,
  },
  projectedLabel: {
    color: '#9ca3af',
    fontSize: 14,
    marginBottom: 8,
  },
  projectedAmount: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  apyBadge: {
    color: COLORS.accent,
    fontSize: 12,
  },
  loader: {
    marginVertical: 8,
  },
  returnsSection: {
    marginBottom: 24,
  },
  returnsTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  returnsCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
  },
  returnsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  returnsRowBorder: {
    borderTopWidth: 1,
    borderTopColor: '#2a2a2a',
    marginTop: 4,
    paddingTop: 12,
  },
  returnsLabel: {
    color: '#9ca3af',
    fontSize: 14,
  },
  returnsLabelBold: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '600',
  },
  returnsValue: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 14,
    fontWeight: '500',
  },
  returnsValueBold: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  disclaimer: {
    color: '#f97316',
    fontSize: 12,
    lineHeight: 18,
  },
});
