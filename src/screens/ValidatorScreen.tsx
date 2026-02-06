import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/types';
import { useOrchestratorsContext } from '../contexts/OrchestratorContext';
import { COLORS } from '../theme/colors';

export const ValidatorScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<import('@react-navigation/native-stack').NativeStackNavigationProp<RootStackParamList>>();
  const { orchestrators, isLoading: loading, refetch } = useOrchestratorsContext();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  type OrchItem = { address: string; ensName?: string; apy?: number | string; totalStake?: string; fee?: string };
  const orchList = orchestrators.filter((o): o is OrchItem => typeof o?.address === 'string');

  const parseApy = (apy: number | string | undefined): number => {
    if (apy == null) return 0;
    if (typeof apy === 'number') return apy;
    return parseFloat(String(apy).replace('%', '')) || 0;
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={COLORS.accent} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Select Validator</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.accent} />
        }
      >
        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color={COLORS.accent} />
          </View>
        ) : orchList.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No validators available</Text>
          </View>
        ) : (
          orchList.map((orch) => (
            <TouchableOpacity
              key={orch.address}
              style={styles.card}
              onPress={() =>
                navigation.navigate('ValidatorDetails', { validatorId: orch.address ?? '' })
              }
              activeOpacity={0.8}
            >
              <View style={styles.cardLeft}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {String(orch.ensName || orch.address || '??').slice(0, 2).toUpperCase()}
                  </Text>
                </View>
                <View>
                  <Text style={styles.cardName} numberOfLines={1}>
                    {orch.ensName || `${orch.address.slice(0, 6)}...${orch.address.slice(-4)}`}
                  </Text>
                  <Text style={styles.cardStake}>
                    Total stake: {String(orch.totalStake ?? '0')} LPT
                  </Text>
                </View>
              </View>
              <View style={styles.cardRight}>
                <Text style={styles.cardApy}>APY: {parseApy(orch.apy)}%</Text>
                <Text style={styles.cardFee}>Fee: {String(orch.fee ?? 0)}%</Text>
              </View>
            </TouchableOpacity>
          ))
        )}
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
  loading: { paddingVertical: 48, alignItems: 'center' },
  empty: { paddingVertical: 48, alignItems: 'center' },
  emptyText: { color: '#9ca3af', fontSize: 16 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  cardLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2a2a2a',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: { color: COLORS.accent, fontSize: 12, fontWeight: '600' },
  cardName: { color: COLORS.text, fontSize: 14, fontWeight: '600' },
  cardStake: { color: '#6b7280', fontSize: 12, marginTop: 2 },
  cardRight: { alignItems: 'flex-end' },
  cardApy: { color: COLORS.accent, fontSize: 14, fontWeight: '600' },
  cardFee: { color: '#6b7280', fontSize: 12, marginTop: 2 },
});
