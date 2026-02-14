import React from 'react';
import { View, StyleSheet } from 'react-native';
import LisarLinesSvg from '../../../assets/lisar-lines.svg';

type Position = 'top-right' | 'bottom-left';

interface LisarLinesProps {
  position?: Position;
  width?: number;
  height?: number;
}

export const LisarLines: React.FC<LisarLinesProps> = ({
  position = 'top-right',
  width = 185,
  height = 185,
}) => {
  const isBottomLeft = position === 'bottom-left';

  return (
    <View
      style={[
        styles.container,
        isBottomLeft ? styles.bottomLeft : styles.topRight,
        { width, height },
        isBottomLeft && { transform: [{ rotate: '180deg' }] },
      ]}
      pointerEvents="none"
    >
      <LisarLinesSvg width={width} height={height} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    opacity: 100,
  },
  topRight: {
    top: 0,
    right: -24,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
  },
});
