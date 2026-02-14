import React, { createContext, useContext, useState, useCallback, useRef, ReactNode } from 'react';
import { Modal, StyleSheet, Pressable, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type DrawerContent = ReactNode;

export interface ShowDrawerOptions {
  onClose?: () => void;
}

interface OverlayContextValue {
  showDrawer: (content: DrawerContent, options?: ShowDrawerOptions) => void;
  hideDrawer: () => void;
}

const OverlayContext = createContext<OverlayContextValue | undefined>(undefined);

const { width: WINDOW_WIDTH, height: WINDOW_HEIGHT } = Dimensions.get('window');
const TAB_BAR_HEIGHT = 0;

export const OverlayProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const insets = useSafeAreaInsets();
  const [drawerContent, setDrawerContent] = useState<DrawerContent>(null);
  const onCloseRef = useRef<(() => void) | undefined>(undefined);

  const showDrawer = useCallback((content: DrawerContent, options?: ShowDrawerOptions) => {
    onCloseRef.current = options?.onClose;
    setDrawerContent(content);
  }, []);

  const hideDrawer = useCallback(() => {
    onCloseRef.current?.();
    onCloseRef.current = undefined;
    setDrawerContent(null);
  }, []);

  const value = React.useMemo(
    () => ({ showDrawer, hideDrawer }),
    [showDrawer, hideDrawer]
  );

  return (
    <OverlayContext.Provider value={value}>
      {children}
      <Modal
        visible={drawerContent != null}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={hideDrawer}
        supportedOrientations={['portrait', 'landscape']}
      >
        <Pressable
          style={[styles.overlay, { width: WINDOW_WIDTH, height: WINDOW_HEIGHT }]}
          onPress={hideDrawer}
        >
          <Pressable
            style={[
              styles.drawerContent,
              { paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 24 },
            ]}
            onPress={(e) => e.stopPropagation()}
          >
            {drawerContent}
          </Pressable>
        </Pressable>
      </Modal>
    </OverlayContext.Provider>
  );
};

export const useOverlay = (): OverlayContextValue => {
  const ctx = useContext(OverlayContext);
  if (!ctx) throw new Error('useOverlay must be used within OverlayProvider');
  return ctx;
};

const styles = StyleSheet.create({
  overlay: {
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  drawerContent: {
    backgroundColor: '#1a1a1a',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingTop: 24,
  },
});
