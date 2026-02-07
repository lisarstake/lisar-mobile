import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Pressable,
} from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { COLORS } from '../theme/colors';
import Highyield3Svg from '../../assets/highyield-3.svg';
import Highyield1Svg from '../../assets/highyield-1.svg';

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
          <View style={styles.options}>
            <TouchableOpacity
              style={styles.option}
              onPress={() => handleSelect('savings')}
              activeOpacity={0.8}
            >
              <Highyield3Svg width={48} height={48} />
              <Text style={styles.optionText}>Savings</Text>
              <ChevronRight size={18} color="#6b7280" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.option}
              onPress={() => handleSelect('growth')}
              activeOpacity={0.8}
            >
              <Highyield1Svg width={32} height={32} />
              <Text style={styles.optionText}>Growth</Text>
              <ChevronRight size={18} color="#6b7280" />
            </TouchableOpacity>
          </View>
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
  options: {
    gap: 12,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 12,
    backgroundColor: '#121212',
    borderRadius: 12,
    marginBottom: 12,
  },
  optionText: {
    flex: 1,
    color: '#d1d5db',
    fontSize: 16,
    fontWeight: '500',
  },
});
