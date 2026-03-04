import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Pressable } from 'react-native';
import { useOverlay } from '../../contexts/OverlayContext';
import { COLORS } from '../../theme/colors';

interface HelpDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  content: string[];
}

export const HelpDrawer: React.FC<HelpDrawerProps> = ({
  isOpen,
  onClose,
  title,
  content,
}) => {
  const { showDrawer, hideDrawer } = useOverlay();

  useEffect(() => {
    if (isOpen) {
      showDrawer(
        <Pressable onPress={(e) => e.stopPropagation()}>
          <View style={styles.handle} />
          <Text style={styles.title}>{title}</Text>
          <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
            {content.map((section, index) => (
              <Text key={index} style={styles.sectionText}>
                {section}
              </Text>
            ))}
          </ScrollView>
          <TouchableOpacity
            style={styles.button}
            onPress={() => {
              onClose();
              hideDrawer();
            }}
          >
            <Text style={styles.buttonText}>Got it</Text>
          </TouchableOpacity>
        </Pressable>,
        { onClose }
      );
      return () => hideDrawer();
    }
  }, [isOpen, title, content, onClose, showDrawer, hideDrawer]);

  return null;
};

const styles = StyleSheet.create({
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
    marginBottom: 20,
  },
  scroll: { maxHeight: 200, marginBottom: 20 },
  sectionText: {
    color: '#d1d5db',
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 12,
  },
  button: {
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  buttonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '600',
  },
});
