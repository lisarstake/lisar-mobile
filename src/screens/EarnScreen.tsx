import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Linking,
  Modal,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { CircleQuestionMark } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCampaign } from '../contexts/CampaignContext';
import { COLORS } from '../theme/colors';

interface EarnCard {
  id: string;
  title: string;
  description: string;
  image?: number;
  buttonText: string;
  isComingSoon: boolean;
  isSocialCard?: boolean;
}

export const EarnScreen: React.FC = () => {
  const navigation = useNavigation<{ navigate: (name: string) => void }>();
  const insets = useSafeAreaInsets();
  const { campaignStatus } = useCampaign();
  const [showHelpDrawer, setShowHelpDrawer] = useState(false);

  const status = campaignStatus as {
    current_tier?: number;
    enrollment?: object;
  } | null;
  const isCampaignOngoing =
    !!status &&
    (typeof status.current_tier === 'number' ||
      (status.enrollment && Object.keys(status.enrollment).length > 0));
  const campaignStatusLabel = isCampaignOngoing ? 'ongoing' : 'not enrolled';
  const campaignButtonText = isCampaignOngoing
    ? 'Check progress'
    : 'Join Campaign';

  const earnCards: EarnCard[] = [
    {
      id: '1',
      title: `Early Savers (${campaignStatusLabel})`,
      description:
        'Join the early savers campaign to earn rewards and perks building healthy saving habits!',
      image: require('../../assets/campaign.jpg'),
      buttonText: campaignButtonText,
      isComingSoon: false,
    },
    {
      id: '3',
      title: 'Connect with us',
      description: 'Follow us on social media for new updates',
      buttonText: 'Follow',
      isComingSoon: false,
      isSocialCard: true,
    },
  ];

  const handleCardClick = (card: EarnCard) => {
    if (card.id === '1') {
      navigation.navigate('Campaign');
    } else if (card.isSocialCard) {
      Linking.openURL('https://t.me/+F0YXOMaiJMxkODVk');
    }
  };

  const handleSocialLink = (url: string) => {
    Linking.openURL(url);
  };

  return (
    <View style={styles.container}>
      {/* Sticky Header */}
      <View style={[styles.stickyHeader, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Earn on Lisar</Text>
            <Text style={styles.subtitle}>
              Discover earning opportunities on Lisar
            </Text>
          </View>
          <TouchableOpacity
            style={styles.helpButton}
            onPress={() => setShowHelpDrawer(true)}
          >
            <CircleQuestionMark size={16} color="#86B3F7" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Earn Cards */}
        <View style={styles.cardsContainer}>
          {earnCards.map((card) => {
            const CardWrapper = card.isSocialCard ? TouchableOpacity : View;
            return (
            <CardWrapper
              key={card.id}
              style={[
                styles.card,
                card.isSocialCard && styles.cardSocial,
              ]}
              {...(card.isSocialCard
                ? {
                    onPress: () => handleCardClick(card),
                    activeOpacity: 0.8,
                  }
                : {})}
            >
              {!card.isSocialCard && card.image && (
                <View style={styles.cardImageContainer}>
                  <Image
                    source={card.image}
                    style={styles.cardImage}
                    resizeMode="cover"
                  />
                </View>
              )}
              <View style={styles.cardContent}>
                <Text style={styles.cardTitle}>{card.title}</Text>

                {card.isSocialCard && (
                  <View style={styles.socialIcons}>
                    <TouchableOpacity
                      onPress={() =>
                        handleSocialLink('https://x.com/lisarstake')
                      }
                      style={styles.socialIcon}
                    >
                      <Ionicons
                        name="logo-twitter"
                        size={24}
                        color="#fff"
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() =>
                        handleSocialLink(
                          'https://t.me/+F0YXOMaiJMxkODVk'
                        )
                      }
                      style={styles.socialIcon}
                    >
                      <Image
                        source={require('../../assets/telegram.png')}
                        style={styles.socialImage}
                        resizeMode="contain"
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() =>
                        handleSocialLink(
                          'https://youtube.com/@lisarstakee'
                        )
                      }
                      style={styles.socialIcon}
                    >
                      <Image
                        source={require('../../assets/youtube.png')}
                        style={styles.socialImage}
                        resizeMode="contain"
                      />
                    </TouchableOpacity>
                  </View>
                )}

                <Text style={styles.cardDescription}>{card.description}</Text>

                {!card.isSocialCard && (
                  <TouchableOpacity
                    style={[
                      styles.cardButton,
                      card.isComingSoon && styles.cardButtonDisabled,
                    ]}
                    onPress={() => handleCardClick(card)}
                    disabled={card.isComingSoon}
                  >
                    <Text
                      style={[
                        styles.cardButtonText,
                        card.isComingSoon && styles.cardButtonTextDisabled,
                      ]}
                    >
                      {card.buttonText}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </CardWrapper>
          );
          })}
        </View>
      </ScrollView>

      {/* Help Modal */}
      <Modal
        visible={showHelpDrawer}
        transparent
        animationType="slide"
        onRequestClose={() => setShowHelpDrawer(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowHelpDrawer(false)}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Earning Guide</Text>
            <Text style={styles.modalText}>
              Earn money referring friends to Lisar or creating content for
              Lisar.
            </Text>
            <Text style={styles.modalText}>
              Currently coming soon, stay tuned for updates.
            </Text>
            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setShowHelpDrawer(false)}
            >
              <Text style={styles.modalCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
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
  cardsContainer: {
    gap: 24,
  },
  card: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    overflow: 'hidden',
  },
  cardSocial: {
    padding: 16,
  },
  cardImageContainer: {
    width: '100%',
    height: 192,
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  cardContent: {
    padding: 16,
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  socialIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    marginBottom: 12,
  },
  socialIcon: {
    padding: 4,
  },
  socialImage: {
    width: 28,
    height: 28,
  },
  cardDescription: {
    color: '#9ca3af',
    fontSize: 14,
    lineHeight: 22,
  },
  cardButton: {
    marginTop: 12,
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 16,
    backgroundColor: COLORS.accent,
    borderRadius: 8,
  },
  cardButtonDisabled: {
    backgroundColor: '#3b82f6',
    opacity: 0.75,
  },
  cardButtonText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '600',
  },
  cardButtonTextDisabled: {
    color: '#fff',
  },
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
  modalTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  modalText: {
    color: '#9ca3af',
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 12,
  },
  modalCloseButton: {
    marginTop: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalCloseText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '600',
  },
});
