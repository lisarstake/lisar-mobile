/**
 * Portfolio Selection Modal - matches web PortfolioSelectionDrawer
 * User selects Savings or Growth, then navigates to Portfolio (not WalletDetail)
 */
import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Pressable } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { useOverlay } from '../contexts/OverlayContext';
import Highyield3Svg from '../../assets/highyield-3.svg';
import Highyield1Svg from '../../assets/highyield-1.svg';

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
  const { showDrawer, hideDrawer } = useOverlay();

  useEffect(() => {
    if (isOpen) {
      showDrawer(
        <Pressable onPress={(e) => e.stopPropagation()}>
          <View style={styles.handle} />
          <Text style={styles.title}>Which portfolio?</Text>
          <View style={styles.options}>
            <TouchableOpacity
              style={styles.optionA}
              onPress={() => {
                onSelect('savings');
                hideDrawer();
              }}
              activeOpacity={0.8}
            >
              <Highyield3Svg width={48} height={48} />
              <Text style={styles.optionText}>Savings</Text>
              <ChevronRight size={18} color="#6b7280" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.optionB}
              onPress={() => {
                onSelect('growth');
                hideDrawer();
              }}
              activeOpacity={0.8}
            >
              <Highyield1Svg width={32} height={32} />
              <Text style={styles.optionText}>Growth</Text>
              <ChevronRight size={18} color="#6b7280" />
            </TouchableOpacity>
          </View>
        </Pressable>,
        { onClose }
      );
      return () => hideDrawer();
    }
  }, [isOpen, onClose, onSelect, showDrawer, hideDrawer]);

  return null;
};

const styles = StyleSheet.create({
  handle: {
    width: 40,
    height: 4,
    backgroundColor: '#4b5563',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
  },
  title: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 18,
    fontWeight: '500',
    marginBottom: 20,
  },
   options: {
    gap: 4,
  },
  optionA: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 6,
    paddingRight: 12,
    backgroundColor: '#121212',
    borderRadius: 12,
    marginBottom: 12,
  },
  optionB: {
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
