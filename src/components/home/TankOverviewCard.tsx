import React from 'react';
import { View, Text, Dimensions } from 'react-native';

import { TankGaugeSVG } from './TankGaugeSVG';

import { Spacing } from '@/theme/spacing';

import { styles } from "./TankOverviewCard.styles";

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
        {tank.currentPrice ? (
          <View style={styles.secondaryStat}>
            <Text style={styles.secondaryLabel}>Price/L</Text>
            <Text style={styles.secondaryValue}>R {tank.currentPrice.toFixed(2)}</Text>
          </View>
        ) : null}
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
      {tank.lastUpdated ? (
        <Text style={styles.lastUpdated}>Updated {tank.lastUpdated}</Text>
      ) : null}
    </View>
  );
}
