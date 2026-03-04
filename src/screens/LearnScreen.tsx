import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
  Pressable,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { CircleQuestionMark } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { mockLearnContent, LearnContent } from '../mock/learn';
import { extractVimeoId, getVimeoThumbnail } from '../lib/vimeo';
import { COLORS } from '../theme/colors';

export const LearnScreen: React.FC = () => {
  const navigation = useNavigation<{
    navigate: (name: string, params?: { slug: string }) => void;
  }>();
  const insets = useSafeAreaInsets();
  const { state } = useAuth();
  const [showHelpDrawer, setShowHelpDrawer] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<
    'how-to-guides' | 'academy'
  >(state.user?.is_onboarded === false ? 'academy' : 'how-to-guides');

  const filteredContent = mockLearnContent.filter(
    (c) => c.category === selectedCategory
  );

  const handleContentClick = (content: LearnContent) => {
    navigation.navigate('LearnDetail', { slug: content.slug });
  };

  return (
    <View style={styles.container}>
      {/* Sticky Header */}
      <View style={[styles.stickyHeader, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Lisar Academy</Text>
            <Text style={styles.subtitle}>
              Discover helpful guides and videos
            </Text>
          </View>
          <TouchableOpacity
            style={styles.helpButton}
            onPress={() => setShowHelpDrawer(!showHelpDrawer)}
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
        {/* Video Content */}
        <View style={styles.contentList}>
          {filteredContent.map((content) => {
            const vimeoId = extractVimeoId(content.videoUrl);
            const thumbnailUrl = vimeoId
              ? getVimeoThumbnail(vimeoId)
              : null;

            return (
              <TouchableOpacity
                key={content.id}
                style={styles.videoCard}
                onPress={() => handleContentClick(content)}
                activeOpacity={0.9}
              >
                <View style={styles.thumbnailContainer}>
                  {thumbnailUrl ? (
                    <Image
                      source={{ uri: thumbnailUrl }}
                      style={styles.thumbnail}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.thumbnailPlaceholder} />
                  )}
                  <View style={styles.playOverlay}>
                    <View style={styles.playButton}>
                      <Ionicons
                        name="play"
                        size={24}
                        color="#000"
                        style={{ marginLeft: 4 }}
                      />
                    </View>
                  </View>
                </View>
                <View style={styles.cardContent}>
                  <Text style={styles.cardTitle}>{content.title}</Text>
                  <Text style={styles.cardBrief}>{content.brief}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* Fixed Category Filter - above bottom nav */}
      <View style={[styles.categoryFilter, { bottom: 88 }]}>
        <View style={styles.categoryPill}>
          <TouchableOpacity
            style={[
              styles.categoryButton,
              selectedCategory === 'how-to-guides' && styles.categoryButtonActive,
            ]}
            onPress={() => setSelectedCategory('how-to-guides')}
          >
            <Text
              style={[
                styles.categoryButtonText,
                selectedCategory === 'how-to-guides' &&
                  styles.categoryButtonTextActive,
              ]}
            >
              Guides
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.categoryButton,
              selectedCategory === 'academy' && styles.categoryButtonActive,
            ]}
            onPress={() => setSelectedCategory('academy')}
          >
            <Text
              style={[
                styles.categoryButtonText,
                selectedCategory === 'academy' &&
                  styles.categoryButtonTextActive,
              ]}
            >
              Academy
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Help Modal */}
      <Modal
        visible={showHelpDrawer}
        transparent
        animationType="slide"
        onRequestClose={() => setShowHelpDrawer(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setShowHelpDrawer(false)}
        >
          <Pressable style={styles.modalContent} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.modalTitle}>Learning Guide</Text>
            <Text style={styles.modalText}>
              Learn about Lisar and crypto through our academy videos.
            </Text>
            <Text style={styles.modalText}>
              Watch the videos and follow along with the highlighted script to learn about Lisar and crypto.
            </Text>
            <Text style={styles.modalText}>
              You can read the script without watching the video if you prefer.
            </Text>
            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setShowHelpDrawer(false)}
            >
              <Text style={styles.modalCloseText}>Close</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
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
    paddingBottom: 120,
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
  contentList: {
    gap: 16,
  },
  videoCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
  },
  thumbnailContainer: {
    width: '100%',
    height: 176,
    backgroundColor: '#000',
    position: 'relative',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
    opacity: 0.8,
  },
  thumbnailPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#374151',
  },
  playOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  playButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardContent: {
    padding: 16,
  },
  cardTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  cardBrief: {
    color: '#6b7280',
    fontSize: 12,
    lineHeight: 18,
  },
  categoryFilter: {
    position: 'absolute',
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  categoryPill: {
    flexDirection: 'row',
    backgroundColor: '#1a1a1a',
    borderRadius: 999,
    padding: 4,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  categoryButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 999,
  },
  categoryButtonActive: {
    backgroundColor: COLORS.accent,
  },
  categoryButtonText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '500',
  },
  categoryButtonTextActive: {
    color: '#000',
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
