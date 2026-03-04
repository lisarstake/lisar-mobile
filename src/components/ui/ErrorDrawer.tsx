import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useOverlay } from '../../contexts/OverlayContext';
import { COLORS } from '../../theme/colors';

interface ErrorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  message: string;
  details?: string;
  onRetry?: () => void;
  retryText?: string;
}

export const ErrorDrawer: React.FC<ErrorDrawerProps> = ({
  isOpen,
  onClose,
  title = 'Something went wrong',
  message,
  details,
  onRetry,
  retryText = 'Try Again',
}) => {
  const { showDrawer, hideDrawer } = useOverlay();

  useEffect(() => {
    if (isOpen) {
      showDrawer(
        <Pressable onPress={(e) => e.stopPropagation()}>
          <View style={styles.handle} />
          <View style={styles.iconWrap}>
            <Ionicons name="alert-circle" size={48} color="#f97316" />
          </View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
          {details ? <Text style={styles.details}>{details}</Text> : null}
          <View style={styles.buttons}>
            {onRetry && (
              <TouchableOpacity
                style={styles.retryButton}
                onPress={() => {
                  onRetry();
                  hideDrawer();
                }}
              >
                <Text style={styles.retryButtonText}>{retryText}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => {
                onClose();
                hideDrawer();
              }}
            >
              <Text style={styles.closeButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </Pressable>,
        { onClose }
      );
      return () => hideDrawer();
    }
  }, [isOpen, title, message, details, onRetry, retryText, onClose, showDrawer, hideDrawer]);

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
    backgroundColor: 'rgba(249, 115, 22, 0.15)',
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
  buttons: { width: '100%', gap: 12 },
  retryButton: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
  },
  retryButtonText: { color: '#000', fontSize: 16, fontWeight: '600' },
  closeButton: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.accent,
    alignItems: 'center',
  },
  closeButtonText: { color: COLORS.accent, fontSize: 16, fontWeight: '600' },
});
