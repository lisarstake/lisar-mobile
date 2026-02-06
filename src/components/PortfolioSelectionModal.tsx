/**
 * Portfolio Selection Modal - matches web PortfolioSelectionDrawer
 * User selects Savings or Growth, then navigates to Portfolio (not WalletDetail)
 */
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/colors';

interface PortfolioSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (portfolio: 'savings' | 'growth') => void;
}

export const PortfolioSelectionModal: React.FC<PortfolioSelectionModalProps> = ({
  isOpen,
  onClose,
  onSelect,
}) => {
  return (
    <Modal visible={isOpen} transparent animationType="slide">
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.content} onPress={(e) => e.stopPropagation()}>
          <View style={styles.handle} />
          <Text style={styles.title}>Which portfolio?</Text>

          <TouchableOpacity
            style={styles.option}
            onPress={() => {
              onSelect('savings');
              onClose();
            }}
            activeOpacity={0.8}
          >
            <View style={styles.optionIcon}>
              <View style={[styles.optionIconInner, { backgroundColor: '#6da7fd' }]} />
            </View>
            <Text style={styles.optionText}>Savings</Text>
            <Ionicons name="chevron-forward" size={18} color="#6b7280" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.option}
            onPress={() => {
              onSelect('growth');
              onClose();
            }}
            activeOpacity={0.8}
          >
            <View style={styles.optionIcon}>
              <View style={[styles.optionIconInner, { backgroundColor: COLORS.accent }]} />
            </View>
            <Text style={styles.optionText}>Growth</Text>
            <Ionicons name="chevron-forward" size={18} color="#6b7280" />
          </TouchableOpacity>
        </Pressable>
      </Pressable>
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
    color: 'rgba(255,255,255,0.8)',
    fontSize: 18,
    fontWeight: '500',
    marginBottom: 20,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
    backgroundColor: '#121212',
    borderRadius: 12,
    marginBottom: 12,
  },
  optionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#2a2a2a',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  optionIconInner: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  optionText: {
    flex: 1,
    color: '#d1d5db',
    fontSize: 16,
    fontWeight: '500',
  },
});
