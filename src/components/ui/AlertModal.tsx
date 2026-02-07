import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Pressable,
} from 'react-native';
import {
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  Info,
  LucideIcon,
} from 'lucide-react-native';
import { COLORS } from '../../theme/colors';

export type AlertVariant = 'error' | 'success' | 'warning' | 'info';

export interface AlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  message: string;
  details?: string;
  variant?: AlertVariant;
  /** Primary action (e.g. "Retry", "OK"). If provided, shows as accent button. */
  primaryAction?: {
    label: string;
    onPress: () => void;
  };
  /** Secondary action (e.g. "Cancel"). Shown as outline. Defaults to "Close" if no primary. */
  secondaryAction?: {
    label: string;
    onPress: () => void;
  };
}

const VariantConfig: Record<
  AlertVariant,
  { Icon: LucideIcon; color: string; iconBg: string }
> = {
  error: {
    Icon: AlertCircle,
    color: '#f97316',
    iconBg: 'rgba(249, 115, 22, 0.15)',
  },
  success: {
    Icon: CheckCircle2,
    color: COLORS.accent,
    iconBg: `${COLORS.accent}20`,
  },
  warning: {
    Icon: AlertTriangle,
    color: COLORS.warning,
    iconBg: 'rgba(234, 179, 8, 0.15)',
  },
  info: {
    Icon: Info,
    color: '#3b82f6',
    iconBg: 'rgba(59, 130, 246, 0.15)',
  },
};

export const AlertModal: React.FC<AlertModalProps> = ({
  isOpen,
  onClose,
  title,
  message,
  details,
  variant = 'error',
  primaryAction,
  secondaryAction,
}) => {
  const config = VariantConfig[variant];
  const Icon = config.Icon;

  const handleSecondary = () => {
    (secondaryAction?.onPress ?? onClose)();
  };

  return (
    <Modal visible={isOpen} transparent animationType="fade">
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.content} onPress={(e) => e.stopPropagation()}>
          <View style={[styles.iconWrap, { backgroundColor: config.iconBg }]}>
            <Icon size={48} color={config.color} strokeWidth={2} />
          </View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
          {details ? <Text style={styles.details}>{details}</Text> : null}
          <View style={styles.buttons}>
            {primaryAction && (
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() => {
                  primaryAction.onPress();
                  onClose();
                }}
                activeOpacity={0.8}
              >
                <Text style={styles.primaryButtonText}>{primaryAction.label}</Text>
              </TouchableOpacity>
            )}
            {(secondaryAction || !primaryAction) && (
              <TouchableOpacity
                style={[
                  styles.secondaryButton,
                  primaryAction ? styles.secondaryButtonOutline : styles.secondaryButtonFull,
                ]}
                onPress={handleSecondary}
                activeOpacity={0.8}
              >
                <Text style={styles.secondaryButtonText}>
                  {secondaryAction?.label ?? 'Close'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    padding: 24,
  },
  content: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    alignItems: 'center',
  },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 10,
    textAlign: 'center',
  },
  message: {
    color: '#9ca3af',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 8,
  },
  details: {
    color: '#6b7280',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  buttons: {
    width: '100%',
    gap: 12,
  },
  primaryButton: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  secondaryButtonOutline: {
    borderWidth: 2,
    borderColor: COLORS.accent,
  },
  secondaryButtonFull: {
    borderWidth: 1,
    borderColor: '#3f3f3f',
  },
  secondaryButtonText: {
    color: COLORS.accent,
    fontSize: 16,
    fontWeight: '600',
  },
});
