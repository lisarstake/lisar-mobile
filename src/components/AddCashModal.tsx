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

interface AddCashModalProps {
  visible: boolean;
  onClose: () => void;
  selectedAmount: number | null;
  currencySymbol: string;
  onSelectDestination: (destination: 'savings' | 'growth') => void;
}

export const AddCashModal: React.FC<AddCashModalProps> = ({
  visible,
  onClose,
  selectedAmount,
  currencySymbol,
  onSelectDestination,
}) => {
  const handleSelect = (dest: 'savings' | 'growth') => {
    onSelectDestination(dest);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.content} onPress={(e: { stopPropagation: () => void }) => e.stopPropagation()}>
          <View style={styles.handle} />
          <Text style={styles.title}>Where?</Text>
          {selectedAmount != null && selectedAmount > 0 && (
            <Text style={styles.amountText}>
              {currencySymbol}
              {(selectedAmount / 1000).toFixed(0)}K
            </Text>
          )}
          <TouchableOpacity
            style={styles.option}
            onPress={() => handleSelect('savings')}
            activeOpacity={0.8}
          >
            <View style={styles.optionIcon}>
              <Ionicons name="wallet-outline" size={24} color="#86B3F7" />
            </View>
            <Text style={styles.optionText}>Savings</Text>
            <Ionicons name="chevron-forward" size={18} color="#6b7280" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.option}
            onPress={() => handleSelect('growth')}
            activeOpacity={0.8}
          >
            <View style={styles.optionIcon}>
              <Ionicons name="trending-up-outline" size={24} color={COLORS.accent} />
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
    fontWeight: '600',
    marginBottom: 8,
  },
  amountText: {
    color: COLORS.accent,
    fontSize: 16,
    marginBottom: 20,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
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
  optionText: {
    flex: 1,
    color: '#d1d5db',
    fontSize: 16,
    fontWeight: '500',
  },
});
