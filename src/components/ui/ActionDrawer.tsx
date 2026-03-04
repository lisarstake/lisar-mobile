/**
 * Action Drawer - bottom sheet with title, content paragraphs, and action buttons.
 * Supports optional confirmation step before running an action.
 */
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Pressable,
} from 'react-native';
import { useOverlay } from '../../contexts/OverlayContext';
import { COLORS } from '../../theme/colors';

export interface ActionDrawerAction {
  label: string;
  onClick: () => void;
  variant?: 'primary' | 'secondary';
  confirmation?: {
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
  };
}

interface ActionDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  content: string[];
  actions: ActionDrawerAction[];
  isProcessing?: boolean;
}

export const ActionDrawer: React.FC<ActionDrawerProps> = ({
  isOpen,
  onClose,
  title,
  content,
  actions,
  isProcessing,
}) => {
  const { showDrawer, hideDrawer } = useOverlay();
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [pendingAction, setPendingAction] = useState<ActionDrawerAction | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setShowConfirmation(false);
      setPendingAction(null);
    }
  }, [isOpen]);

  const handleActionPress = (action: ActionDrawerAction) => {
    if (action.confirmation) {
      setPendingAction(action);
      setShowConfirmation(true);
    } else {
      action.onClick();
    }
  };

  const handleConfirm = () => {
    if (pendingAction) {
      pendingAction.onClick();
    }
  };

  const handleCancel = () => {
    if (!isProcessing) {
      setShowConfirmation(false);
      setPendingAction(null);
    }
  };

  const displayTitle = showConfirmation && pendingAction?.confirmation
    ? pendingAction.confirmation.title
    : title;

  const displayContent = showConfirmation && pendingAction?.confirmation
    ? [pendingAction.confirmation.message]
    : content;

  useEffect(() => {
    if (isOpen) {
      showDrawer(
        <Pressable onPress={(e) => e.stopPropagation()}>
          <View style={styles.handle} />
          <Text style={styles.title}>{displayTitle}</Text>
          <View style={styles.body}>
            {displayContent.map((section, index) => (
              <Text key={index} style={styles.sectionText}>
                {section}
              </Text>
            ))}
          </View>
          {showConfirmation && pendingAction?.confirmation ? (
            <View style={styles.footer}>
              <TouchableOpacity
                style={[styles.primaryBtn, isProcessing && styles.primaryBtnDisabled]}
                onPress={handleConfirm}
                disabled={isProcessing}
              >
                {isProcessing ? (
                  <ActivityIndicator size="small" color="#000" />
                ) : (
                  <Text style={styles.primaryBtnText}>
                    {pendingAction.confirmation.confirmLabel ?? 'Yes, proceed'}
                  </Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.secondaryBtn, isProcessing && styles.secondaryBtnDisabled]}
                onPress={handleCancel}
                disabled={isProcessing}
              >
                <Text style={styles.secondaryBtnText}>
                  {pendingAction.confirmation.cancelLabel ?? 'Cancel'}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.footer}>
              {actions.map((action, index) => {
                const isPrimary = action.variant !== 'secondary';
                const isProcessingThis = isProcessing && isPrimary;
                return (
                  <TouchableOpacity
                    key={index}
                    style={[
                      isPrimary ? styles.primaryBtn : styles.secondaryBtn,
                      isProcessingThis && (isPrimary ? styles.primaryBtnDisabled : styles.secondaryBtnDisabled),
                    ]}
                    onPress={() => handleActionPress(action)}
                    disabled={isProcessingThis}
                  >
                    {isProcessingThis ? (
                      <ActivityIndicator size="small" color={isPrimary ? '#000' : COLORS.accent} />
                    ) : (
                      <Text
                        style={isPrimary ? styles.primaryBtnText : styles.secondaryBtnText}
                      >
                        {action.label}
                      </Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </Pressable>,
        { onClose: () => !isProcessing && onClose() }
      );
      return () => hideDrawer();
    }
  }, [isOpen, displayTitle, displayContent, showConfirmation, pendingAction, actions, isProcessing, onClose, showDrawer, hideDrawer]);

  return null;
};

const styles = StyleSheet.create({
  content: {
    maxHeight: '85%',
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
    marginBottom: 16,
  },
  body: { marginBottom: 24 },
  sectionText: {
    color: '#d1d5db',
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 12,
  },
  footer: { gap: 12 },
  primaryBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryBtnDisabled: { opacity: 0.7 },
  primaryBtnText: { color: '#000', fontSize: 16, fontWeight: '600' },
  secondaryBtn: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  secondaryBtnDisabled: { opacity: 0.5 },
  secondaryBtnText: { color: COLORS.text, fontSize: 16, fontWeight: '600' },
});
