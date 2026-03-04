import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ChevronLeft, CircleQuestionMark } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCampaign } from '../contexts/CampaignContext';
import { COLORS } from '../theme/colors';

export const CampaignScreen: React.FC<{
  navigation?: { goBack: () => void };
}> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { campaignStatus } = useCampaign();
  const [showHelp, setShowHelp] = useState(false);

  const status = campaignStatus as { current_tier?: number; enrollment?: object } | null;
  const isOngoing =
    !!status &&
    (typeof status.current_tier === 'number' ||
      (status.enrollment && Object.keys(status.enrollment).length > 0));

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={() => navigation?.goBack()}
          >
            <ChevronLeft size={24} color={COLORS.accent} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Early Savers</Text>
          <TouchableOpacity
            style={styles.helpButton}
            onPress={() => setShowHelp(!showHelp)}
          >
            <CircleQuestionMark size={16} color="#86B3F7" />
          </TouchableOpacity>
        </View>
        <View style={styles.card}>
          <Image
            source={require('../../assets/campaign.jpg')}
            style={styles.cardImage}
            resizeMode="cover"
          />
          <View style={styles.cardContent}>
            <Text style={styles.cardTitle}>Early Savers Campaign</Text>
            <Text style={styles.cardDescription}>
              Join the early savers campaign to earn rewards and perks building
              healthy saving habits!
            </Text>
            <View style={styles.statusBadge}>
              <Text style={styles.statusText}>
                Status: {isOngoing ? 'Ongoing' : 'Not enrolled'}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 0,
    paddingVertical: 16,
  },
  headerBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  helpButton: { 
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#2a2a2a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: { flex: 1 },
  scrollContent: {
    padding: 24,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  cardImage: {
    width: '100%',
    height: 160,
  },
  cardContent: {
    padding: 20,
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  cardDescription: {
    color: '#9ca3af',
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 16,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#2a2a2a',
    borderRadius: 8,
  },
  statusText: {
    color: COLORS.accent,
    fontSize: 14,
    fontWeight: '500',
  },
});
