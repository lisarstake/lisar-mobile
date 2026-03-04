import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Pressable,
  useWindowDimensions,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { ChevronLeft, CircleQuestionMark } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RouteProp } from '@react-navigation/native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { mockLearnContent, LearnContent } from '../mock/learn';
import { extractVimeoId, getVimeoEmbedUrl } from '../lib/vimeo';
import { COLORS } from '../theme/colors';

type LearnDetailParams = { slug: string };

export const LearnDetailScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<{ params: LearnDetailParams }, 'params'>>();
  const navigation = useNavigation();
  const { width } = useWindowDimensions();
  const slug = route.params?.slug ?? '';
  const content = mockLearnContent.find((c) => c.slug === slug);

  const [showHelpDrawer, setShowHelpDrawer] = useState(false);

  if (!content) {
    return (
      <View style={[styles.container, styles.centered, { paddingTop: insets.top }]}>
        <Text style={styles.notFoundText}>Content not found</Text>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const vimeoId = extractVimeoId(content.videoUrl);
  const embedUrl = vimeoId ? getVimeoEmbedUrl(vimeoId) : null;

  const videoHeight = content.category === 'how-to-guides' ? width * 0.75 : width * (9 / 16);

  const scriptContent = content.fullContent || content.brief;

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
            onPress={() => navigation.goBack()}
          >
            <ChevronLeft size={24} color={COLORS.accent} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.helpButton}
            onPress={() => setShowHelpDrawer(true)}
          >
            <CircleQuestionMark size={16} color="#86B3F7" />
          </TouchableOpacity>
        </View>
        {/* Video Player */}
        <View style={[styles.videoContainer, { height: videoHeight }]}>
          {embedUrl ? (
            <WebView
              source={{ uri: embedUrl }}
              style={styles.webView}
              allowsFullscreenVideo
              allowsInlineMediaPlayback
              mediaPlaybackRequiresUserAction={false}
              scrollEnabled={false}
            />
          ) : (
            <View style={styles.videoPlaceholder}>
              <Text style={styles.videoPlaceholderText}>Video unavailable</Text>
            </View>
          )}
        </View>

        {/* Content Details */}
        <View style={styles.detailsSection}>
          <Text style={styles.title}>{content.title}</Text>
          <Text style={styles.subtitle}>{content.subtitle}</Text>

          {scriptContent ? (
            <View style={styles.scriptSection}>
              <Text style={styles.scriptLabel}>Script</Text>
              <View style={styles.scriptBox}>
                <Text style={styles.scriptText}>{scriptContent}</Text>
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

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
          <Pressable
            style={styles.modalContent}
            onPress={(e) => e.stopPropagation()}
          >
            <Text style={styles.modalTitle}>Video Guide</Text>
            <Text style={styles.modalText}>
              Watch the video and follow along with the script to learn about
              Lisar and crypto.
            </Text>
            <Text style={styles.modalText}>
              Use the player's controls to play or pause as needed.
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
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 0,
    paddingVertical: 16,
  },
  headerBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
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
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  videoContainer: {
    width: '100%',
    backgroundColor: '#000',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 24,
  },
  webView: {
    flex: 1,
    backgroundColor: '#000',
  },
  videoPlaceholder: {
    flex: 1,
    backgroundColor: '#374151',
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoPlaceholderText: {
    color: '#9ca3af',
    fontSize: 14,
  },
  detailsSection: {
    gap: 12,
  },
  title: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '700',
  },
  subtitle: {
    color: '#9ca3af',
    fontSize: 14,
  },
  scriptSection: {
    marginTop: 8,
  },
  scriptLabel: {
    color: '#9ca3af',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  scriptBox: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  scriptText: {
    color: '#d1d5db',
    fontSize: 14,
    lineHeight: 22,
  },
  notFoundText: {
    color: COLORS.text,
    fontSize: 16,
    marginBottom: 16,
  },
  backButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: COLORS.accent,
    borderRadius: 12,
  },
  backButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '600',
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
