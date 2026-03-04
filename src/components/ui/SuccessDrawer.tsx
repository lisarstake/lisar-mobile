import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useOverlay } from '../../contexts/OverlayContext';
import { COLORS } from '../../theme/colors';

interface SuccessDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  message: string;
  details?: string;
}

export const SuccessDrawer: React.FC<SuccessDrawerProps> = ({
  isOpen,
  onClose,
  title = 'Success!',
  message,
  details,
}) => {
  const { showDrawer, hideDrawer } = useOverlay();

  useEffect(() => {
    if (isOpen) {
      showDrawer(
        <Pressable onPress={(e) => e.stopPropagation()}>
          <View style={styles.handle} />
          <View style={styles.iconWrap}>
            <Ionicons name="checkmark-circle" size={48} color={COLORS.accent} />
          </View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
          {details ? <Text style={styles.details}>{details}</Text> : null}
          <TouchableOpacity
            style={styles.button}
            onPress={() => {
              onClose();
              hideDrawer();
            }}
          >
            <Text style={styles.buttonText}>Close</Text>
          </TouchableOpacity>
        </Pressable>,
        { onClose }
      );
      return () => hideDrawer();
    }
  }, [isOpen, title, message, details, onClose, showDrawer, hideDrawer]);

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
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: `${COLORS.accent}20`,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  message: {
    color: '#9ca3af',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 8,
  },
  details: {
    color: '#6b7280',
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 20,
  },
  button: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.accent,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: COLORS.accent,
    fontSize: 16,
    fontWeight: '600',
  },
});
