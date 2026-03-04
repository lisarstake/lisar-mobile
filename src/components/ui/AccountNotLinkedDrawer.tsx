import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Image,
} from 'react-native';
import { COLORS } from '../../theme/colors';

interface AccountNotLinkedDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onLinkAccount: () => void;
}

export const AccountNotLinkedDrawer: React.FC<AccountNotLinkedDrawerProps> = ({
  isOpen,
  onClose,
  onLinkAccount,
}) => {
  return (
    <Modal visible={isOpen} transparent animationType="slide">
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <View style={styles.content}>
          <Text style={styles.title}>No Account Linked</Text>
          
          <View style={styles.iconWrap}>
            <Image
              source={require('../../../assets/ramp.png')}
              style={styles.icon}
              resizeMode="cover"
            />
          </View>
          
          <Text style={styles.message}>
            We couldn't find a linked bank account for withdrawals. Please link an account to proceed.
          </Text>
          
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={onLinkAccount}
          >
            <Text style={styles.primaryBtnText}>Link Account</Text>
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
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 16,
    textAlign: 'center',
  },
  iconWrap: {
    alignItems: 'center',
    marginBottom: 20,
  },
  icon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(199,239,107,0.2)',
  },
  message: {
    fontSize: 14,
    lineHeight: 22,
    color: '#9ca3af',
    marginBottom: 24,
    textAlign: 'center',
  },
  primaryBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '600',
  },
});
