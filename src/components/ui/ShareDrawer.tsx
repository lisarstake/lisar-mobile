/**
 * Share Drawer - share validator via Twitter / X and WhatsApp
 */
import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Linking } from 'react-native';
import { COLORS } from '../../theme/colors';
import { env } from '../../config/env';

interface ShareDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  validatorName: string;
  validatorId: string;
}

export const ShareDrawer: React.FC<ShareDrawerProps> = ({
  isOpen,
  onClose,
  validatorName,
  validatorId,
}) => {
  const shareUrl = `${env.WEB_APP_URL}/validator-details/${validatorId}`;
  const shareText = `Check out ${validatorName} on Lisar. You can earn rewards by staking here.`;

  const handleTwitterShare = () => {
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
    Linking.openURL(twitterUrl);
  };

  const handleWhatsAppShare = () => {
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText + ' ' + shareUrl)}`;
    Linking.openURL(whatsappUrl);
  };

  return (
    <Modal visible={isOpen} transparent animationType="slide">
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <View style={styles.content} onStartShouldSetResponder={() => true}>
          <View style={styles.handle} />
          <Text style={styles.title}>Share {validatorName}</Text>
          <Text style={styles.description}>Share this validator with your friends</Text>
          <View style={styles.buttonsRow}>
            <TouchableOpacity style={styles.shareBtn} onPress={handleTwitterShare}>
              <Text style={styles.shareBtnLabel}>Twitter</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.shareBtn} onPress={handleWhatsAppShare}>
              <Text style={styles.shareBtnLabel}>WhatsApp</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeBtnText}>Close</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  content: {
    backgroundColor: '#1a1a1a',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 40,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: '#4b5563',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
    marginBottom: 24,
  },
  buttonsRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
  },
  shareBtn: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  shareBtnLabel: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 16,
  },
  closeBtn: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  closeBtnText: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '600',
  },
});
