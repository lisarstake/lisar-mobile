/**
 * Validator Rewards Chart - line chart for latest round rewards (mobile)
 */
import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import Svg, { Path, Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { COLORS } from '../../theme/colors';

export interface DelegatorRewardItem {
  round: string;
  rewardTokens: string;
  delegate?: string;
}

interface ValidatorRewardsChartProps {
  rewards: DelegatorRewardItem[];
  isLoading: boolean;
}

export const ValidatorRewardsChart: React.FC<ValidatorRewardsChartProps> = ({
  rewards,
  isLoading,
}) => {
  const chartWidth = 280;
  const chartHeight = 100;
  const padding = 20;
  const innerWidth = chartWidth - padding * 2;
  const innerHeight = chartHeight - padding * 2;

  if (isLoading) {
    return (
      <View style={styles.container}>
        <View style={styles.chart}>
          <ActivityIndicator size="small" color={COLORS.accent} />
        </View>
      </View>
    );
  }

  if (!rewards || rewards.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.chart}>
          <Text style={styles.emptyText}>No reward data available</Text>
        </View>
      </View>
    );
  }

  const maxReward = Math.max(...rewards.map((r) => parseFloat(r.rewardTokens)));
  const minReward = Math.min(...rewards.map((r) => parseFloat(r.rewardTokens)));
  const range = maxReward - minReward || 1;
  const pointSpacing = innerWidth / (rewards.length - 1 || 1);

  const points = rewards.map((reward, index) => {
    const x = padding + index * pointSpacing;
    const normalizedValue = (parseFloat(reward.rewardTokens) - minReward) / range;
    const y = padding + innerHeight - normalizedValue * innerHeight;
    return { x, y, round: reward.round };
  });

  const pathData = points
    .map((point, index) => {
      if (index === 0) return `M ${point.x} ${point.y}`;
      const prev = points[index - 1];
      const cp1x = prev.x + (point.x - prev.x) / 2;
      const cp1y = prev.y;
      const cp2x = prev.x + (point.x - prev.x) / 2;
      const cp2y = point.y;
      return `C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${point.x} ${point.y}`;
    })
    .join(' ');

  const areaPath = `${pathData} L ${points[points.length - 1].x} ${innerHeight + padding} L ${points[0].x} ${innerHeight + padding} Z`;

  return (
    <View style={styles.container}>
      <View style={styles.chart}>
        <Svg width={chartWidth} height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
          <Defs>
            <LinearGradient id="lineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor={COLORS.accent} stopOpacity="0.3" />
              <Stop offset="100%" stopColor={COLORS.accent} stopOpacity="1" />
            </LinearGradient>
          </Defs>
          <Path d={areaPath} fill="url(#lineGradient)" />
          <Path d={pathData} stroke={COLORS.accent} strokeWidth={2} fill="none" />
          {points.map((point, index) => (
            <Circle key={index} cx={point.x} cy={point.y} r={3} fill={COLORS.accent} />
          ))}
        </Svg>
      </View>
      <View style={styles.labels}>
        {rewards.map((r, index) => (
          <Text key={index} style={styles.label}>
            Round {r.round}
          </Text>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 24,
    paddingVertical: 8,
  },
  chart: {
    height: 128,
    backgroundColor: '#0a0a0a',
    borderRadius: 12,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: '#6b7280',
    fontSize: 14,
  },
  labels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginTop: 8,
  },
  label: {
    fontSize: 12,
    color: '#9ca3af',
  },
});
