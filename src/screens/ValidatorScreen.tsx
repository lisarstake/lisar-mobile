import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { ChevronLeft, CircleQuestionMark, AlertCircle, RefreshCw } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RouteProp } from '@react-navigation/native';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/types';
import { useOrchestratorsContext } from '../contexts/OrchestratorContext';
import { useIntentionalRefresh } from '../hooks/useRefresh';
import Highyield1Svg from '../../assets/highyield-1.svg';
import { COLORS } from '../theme/colors';

const SKELETON_COUNT = 5;

export const ValidatorScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<RootStackParamList, 'Validator'>>();
  const navigation = useNavigation<import('@react-navigation/native-stack').NativeStackNavigationProp<RootStackParamList>>();
  const tierName = route.params?.tierName ?? 'Stake';

  const { orchestrators, isLoading, error, refetch } = useOrchestratorsContext();
  const { refreshControl, onScrollForRefresh } = useIntentionalRefresh(refetch);

  const [showHelpDrawer, setShowHelpDrawer] = React.useState(false);

  type OrchItem = {
    address?: string;
    ensName?: string;
    ensIdentity?: { name?: string };
    apy?: number | string;
    totalStake?: string;
    reward?: string | number;
    [key: string]: unknown;
  };

  const orchList = useMemo(
    () => orchestrators.filter((o): o is OrchItem => typeof (o as OrchItem)?.address === 'string'),
    [orchestrators]
  );

  const sortedOrchestrators = useMemo(() => {
    return [...orchList].sort((a, b) => {
      const apyA = parseFloat(String(a.apy ?? 0));
      const apyB = parseFloat(String(b.apy ?? 0));
      return apyB - apyA;
    });
  }, [orchList]);

  const displayName = (o: OrchItem) =>
    o?.ensIdentity?.name || o?.ensName || 'Unknown Validator';

  const feePercent = (o: OrchItem) =>
    o?.reward != null ? (parseFloat(String(o.reward)) / 10000).toFixed(1) : '0';

  if (error) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
            <ChevronLeft size={24} color={COLORS.accent} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{tierName}</Text>
          <View style={styles.headerBtn} />
        </View>
        <View style={styles.errorWrap}>
          <View style={styles.errorIconWrap}>
            <AlertCircle size={32} color="#9ca3af" />
          </View>
          <Text style={styles.errorTitle}>Unexpected error</Text>
          <Text style={styles.errorMessage}>
            Please check your connection and try again.
          </Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => refetch()}>
            <RefreshCw size={16} color="#000" />
            <Text style={styles.retryText}>Reload</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top }]}
        showsVerticalScrollIndicator={false}
        refreshControl={refreshControl}
        onScroll={onScrollForRefresh}
        scrollEventThrottle={16}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
            <ChevronLeft size={24} color={COLORS.accent} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{tierName}</Text>
          <TouchableOpacity
            style={styles.helpBtn}
            onPress={() => setShowHelpDrawer(true)}
          >
            <CircleQuestionMark size={16} color="#86B3F7" />
          </TouchableOpacity>
        </View>

        {isLoading ? (
          <View style={styles.list}>
            {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
              <View key={`skeleton-${i}`} style={styles.card}>
                <View style={styles.cardLeft}>
                  <View style={styles.skeletonAvatar} />
                  <View style={styles.skeletonText}>
                    <View style={[styles.skeletonLine, { width: 128 }]} />
                    <View style={[styles.skeletonLine, { width: 80 }]} />
                  </View>
                </View>
                <View style={styles.skeletonRight}>
                  <View style={[styles.skeletonLine, { width: 64 }]} />
                  <View style={[styles.skeletonLine, { width: 48 }]} />
                </View>
              </View>
            ))}
          </View>
        ) : sortedOrchestrators.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No validators available</Text>
          </View>
        ) : (
          <View style={styles.list}>
            {sortedOrchestrators.map((orch) => (
              <TouchableOpacity
                key={orch.address ?? ''}
                style={styles.card}
                onPress={() =>
                  navigation.navigate('ValidatorDetails', {
                    validatorId: orch.address ?? '',
                  })
                }
                activeOpacity={0.8}
              >
                <View style={styles.cardLeft}>
                  <View style={styles.avatarWrap}>
                    <Highyield1Svg width={36} height={36} style={styles.avatarImg} />
                  </View>
                  <View style={styles.cardText}>
                    <Text style={styles.cardName} numberOfLines={1}>
                      {displayName(orch).length > 20
                        ? displayName(orch).substring(0, 16) + '..'
                        : displayName(orch)}
                    </Text>
                    <Text style={styles.cardStaked}>
                      Staked:{' '}
                      {Math.round(
                        parseFloat(orch.totalStake ?? '0')
                      ).toLocaleString()}{' '}
                      LPT
                    </Text>
                  </View>
                </View>
                <View style={styles.cardRight}>
                  <Text style={styles.cardApy}>
                    {orch.apy ?? '0%'} APY
                  </Text>
                  <Text style={styles.cardFee}>
                    {orch.reward != null
                      ? (parseFloat(String(orch.reward)) / 10000).toFixed(1) + '%'
                      : '0%'}{' '}
                    fee
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Help Drawer  */}
      <Modal visible={showHelpDrawer} transparent animationType="slide">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowHelpDrawer(false)}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Validator Guide</Text>
            <Text style={styles.modalText}>
              Choose a validator to stake with based on APY, total stake, and active time.
            </Text>
            <Text style={styles.modalText}>
              Higher APY means more rewards. More total stake means more community trust.
            </Text>
            <Text style={styles.modalText}>
              Use filter buttons to sort validators and click any validator to see details.
            </Text>
            <TouchableOpacity style={styles.modalClose} onPress={() => setShowHelpDrawer(false)}>
              <Text style={styles.modalCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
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
  helpBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#2a2a2a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 24, paddingBottom: 40 },
  list: { gap: 12 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  cardLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  avatarWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#111',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    marginRight: 12,
  },
  avatarImg: { width: 36, height: 36 },
  cardText: { flex: 1, minWidth: 0 },
  cardName: { color: '#f3f4f6', fontSize: 16, fontWeight: '500' },
  cardStaked: { color: '#9ca3af', fontSize: 12, marginTop: 4 },
  cardRight: { alignItems: 'flex-end' },
  cardApy: { color: COLORS.accent, fontSize: 14, fontWeight: '500' },
  cardFee: { color: '#9ca3af', fontSize: 12, marginTop: 4 },
  skeletonAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#2a2a2a',
    marginRight: 12,
  },
  skeletonText: { gap: 8 },
  skeletonLine: {
    height: 14,
    backgroundColor: '#2a2a2a',
    borderRadius: 4,
  },
  skeletonRight: { alignItems: 'flex-end', gap: 8 },
  empty: { paddingVertical: 48, alignItems: 'center' },
  emptyText: { color: '#9ca3af', fontSize: 16 },
  errorWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  errorIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  errorTitle: { fontSize: 20, fontWeight: '600', color: COLORS.text, marginBottom: 8 },
  errorMessage: { color: '#9ca3af', textAlign: 'center', marginBottom: 24 },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#d1d5db',
    borderRadius: 12,
  },
  retryText: { color: '#000', fontSize: 14, fontWeight: '500' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#1a1a1a',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 40,
  },
  modalTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text, marginBottom: 16 },
  modalText: { fontSize: 14, lineHeight: 22, color: '#9ca3af', marginBottom: 12 },
  modalClose: {
    marginTop: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalCloseText: { color: '#000', fontSize: 16, fontWeight: '600' },
});
