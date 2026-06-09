import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
} from 'react-native';

import { TankGaugeSVG } from './TankGaugeSVG';
import { Colors } from '@/theme/colors';
import { Spacing, BorderRadius } from '@/theme/spacing';
import { Typography } from '@/theme/typography';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH - Spacing.xxl * 2;

export interface TankUnit {
  id: string;
  name: string;
  type: 'storage' | 'transfer';
  currentBalance: number;
  tankSize: number;
  currentPrice?: number;
  fuelType?: string;
  lastUpdated?: string;
}

interface TankOverviewCardProps {
  tank: TankUnit;
}

function getFillPercentage(current: number, total: number): number {
  if (!total || total <= 0) return 0;
  return (current / total) * 100;
}

function getStatusColor(percentage: number): { fill: string; bg: string; label: string } {
  if (percentage > 100) return { fill: '#3B82F6', bg: '#EFF6FF', label: 'Overfill' };
  if (percentage <= 20) return { fill: '#DC2626', bg: '#FEF2F2', label: 'Critical' };
  if (percentage <= 50) return { fill: '#F59E0B', bg: '#FFFBEB', label: 'Low' };
  if (percentage <= 80) return { fill: '#22C55E', bg: '#F0FDF4', label: 'Good' };
  return { fill: '#16A34A', bg: '#F0FDF4', label: 'Full' };
}

function formatLiters(value: number): string {
  return value.toLocaleString('en-ZA', { maximumFractionDigits: 0 });
}

export function TankOverviewCard({ tank }: TankOverviewCardProps) {
  const percentage = getFillPercentage(tank.currentBalance, tank.tankSize);
  const visualPct = Math.min(Math.max(percentage, 0), 100);
  const { fill, bg, label } = getStatusColor(percentage);
  const remaining = Math.max(0, tank.tankSize - tank.currentBalance);

  return (
    <View style={[styles.card, { width: CARD_WIDTH }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.unitType}>
            {tank.type === 'storage' ? 'STORAGE UNIT' : 'TRANSFER UNIT'}
          </Text>
          <Text style={styles.unitName} numberOfLines={1}>{tank.name}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: bg }]}>
          <Text style={[styles.statusText, { color: fill }]}>{label}</Text>
        </View>
      </View>

      {/* Tank Gauge SVG */}
      <View style={styles.gaugeContainer}>
        <TankGaugeSVG
          percentage={visualPct}
          color={fill}
          id={tank.id}
          fuelType={tank.fuelType}
        />
      </View>

      {/* Large percentage display */}
      <Text style={[styles.percentageText, { color: fill }]}>
        {Math.round(percentage)}<Text style={styles.percentSign}>%</Text>
      </Text>

      {/* Stats grid */}
      <View style={styles.statsGrid}>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Current</Text>
          <Text style={styles.statValue}>{formatLiters(tank.currentBalance)} L</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Capacity</Text>
          <Text style={styles.statValue}>{formatLiters(tank.tankSize)} L</Text>
        </View>
      </View>

      {/* Secondary stats */}
      <View style={styles.secondaryStats}>
        <View style={styles.secondaryStat}>
          <Text style={styles.secondaryLabel}>Remaining</Text>
          <Text style={styles.secondaryValue}>{formatLiters(remaining)} L</Text>
        </View>
        {tank.currentPrice && (
          <View style={styles.secondaryStat}>
            <Text style={styles.secondaryLabel}>Price/L</Text>
            <Text style={styles.secondaryValue}>R {tank.currentPrice.toFixed(2)}</Text>
          </View>
        )}
      </View>

      {/* Progress bar */}
      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <View 
            style={[
              styles.progressFill, 
              { width: `${visualPct}%`, backgroundColor: fill }
            ]} 
          />
        </View>
      </View>

      {/* Last updated */}
      {tank.lastUpdated && (
        <Text style={styles.lastUpdated}>Updated {tank.lastUpdated}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    marginHorizontal: Spacing.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: Colors.border.light,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
  },
  headerLeft: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  unitType: {
    ...Typography.caption,
    color: Colors.text.light,
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 2,
  },
  unitName: {
    ...Typography.h3,
    color: Colors.text.primary,
    fontWeight: '700',
  },
  statusBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  statusText: {
    ...Typography.caption,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  gaugeContainer: {
    alignItems: 'center',
    marginVertical: Spacing.sm,
  },
  percentageText: {
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: -Spacing.sm,
  },
  percentSign: {
    fontSize: 16,
    fontWeight: '600',
  },
  statsGrid: {
    flexDirection: 'row',
    marginTop: Spacing.md,
    gap: Spacing.sm,
  },
  statBox: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border.light,
  },
  statLabel: {
    ...Typography.caption,
    color: Colors.text.light,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  statValue: {
    ...Typography.bodySemiBold,
    color: Colors.text.primary,
  },
  secondaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.md,
    paddingHorizontal: Spacing.xs,
  },
  secondaryStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  secondaryLabel: {
    ...Typography.caption,
    color: Colors.text.light,
  },
  secondaryValue: {
    ...Typography.caption,
    color: Colors.text.secondary,
    fontWeight: '600',
  },
  progressContainer: {
    marginTop: Spacing.md,
  },
  progressBar: {
    height: 6,
    backgroundColor: Colors.border.light,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  lastUpdated: {
    ...Typography.caption,
    color: Colors.text.light,
    textAlign: 'center',
    marginTop: Spacing.md,
  },
});
