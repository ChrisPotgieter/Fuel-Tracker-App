import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

import { Colors } from '@/theme/colors';


import { styles } from "./TransactionCard.styles";

export interface StorageTransaction {
  id: string;
  date: string;
  unitName: string;
  type: 'purchase' | 'issue' | 'adjustment';
  quantity: number;
  vehicle?: string;
  closingBalance: number;
  price?: number;
  amount?: number;
}

export interface TransferTransaction {
  id: string;
  date: string;
  unitName: string;
  driver: string;
  vehicle: string;
  type: 'issue' | 'return' | 'adjustment';
  quantity: number;
  closingBalance: number;
  reason?: string;
}

interface StorageTransactionCardProps {
  transaction: StorageTransaction;
  onPress?: () => void;
}

interface TransferTransactionCardProps {
  transaction: TransferTransaction;
  onPress?: () => void;
}

function getTypeConfig(type: string): { 
  bg: string; 
  text: string; 
  icon: keyof typeof Ionicons.glyphMap;
  isPositive: boolean;
} {
  switch (type) {
    case 'purchase':
      return { bg: '#DCFCE7', text: '#16A34A', icon: 'arrow-down-circle', isPositive: true };
    case 'issue':
      return { bg: '#FEE2E2', text: '#DC2626', icon: 'arrow-up-circle', isPositive: false };
    case 'return':
      return { bg: '#DBEAFE', text: '#2563EB', icon: 'return-down-back', isPositive: true };
    case 'adjustment':
      return { bg: '#FEF3C7', text: '#D97706', icon: 'swap-horizontal', isPositive: false };
    default:
      return { bg: Colors.surface, text: Colors.text.secondary, icon: 'ellipse', isPositive: false };
  }
}

function formatQuantity(qty: number, isPositive: boolean): string {
  const prefix = isPositive ? '+' : '-';
  return `${prefix}${Math.abs(qty).toLocaleString('en-ZA')} L`;
}

export function StorageTransactionCard({ transaction, onPress }: StorageTransactionCardProps) {
  const config = getTypeConfig(transaction.type);

  return (
    <TouchableOpacity 
      style={styles.card} 
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.cardContent}>
        {/* Left icon */}
        <View style={[styles.iconCircle, { backgroundColor: config.bg }]}>
          <Ionicons name={config.icon} size={22} color={config.text} />
        </View>

        {/* Middle content */}
        <View style={styles.middleContent}>
          <View style={styles.topRow}>
            <Text style={styles.unitName} numberOfLines={1}>{transaction.unitName}</Text>
            <View style={[styles.typeBadge, { backgroundColor: config.bg }]}>
              <Text style={[styles.typeText, { color: config.text }]}>
                {transaction.type.toUpperCase()}
              </Text>
            </View>
          </View>
          
          <Text style={styles.date}>{transaction.date}</Text>
          
          {transaction.vehicle ? (
            <View style={styles.detailRow}>
              <Ionicons name="car-outline" size={14} color={Colors.text.light} />
              <Text style={styles.detailText}>{transaction.vehicle}</Text>
            </View>
          ) : null}
        </View>

        {/* Right content - quantity */}
        <View style={styles.rightContent}>
          <Text style={[
            styles.quantity, 
            { color: config.isPositive ? '#16A34A' : '#DC2626' }
          ]}>
            {formatQuantity(transaction.quantity, config.isPositive)}
          </Text>
          <Text style={styles.balance}>
            Bal: {transaction.closingBalance.toLocaleString('en-ZA')} L
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export function TransferTransactionCard({ transaction, onPress }: TransferTransactionCardProps) {
  const config = getTypeConfig(transaction.type);

  return (
    <TouchableOpacity 
      style={styles.card} 
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.cardContent}>
        {/* Left icon */}
        <View style={[styles.iconCircle, { backgroundColor: config.bg }]}>
          <MaterialCommunityIcons name="tanker-truck" size={22} color={config.text} />
        </View>

        {/* Middle content */}
        <View style={styles.middleContent}>
          <View style={styles.topRow}>
            <Text style={styles.unitName} numberOfLines={1}>{transaction.unitName}</Text>
            <View style={[styles.typeBadge, { backgroundColor: config.bg }]}>
              <Text style={[styles.typeText, { color: config.text }]}>
                {transaction.type.toUpperCase()}
              </Text>
            </View>
          </View>
          
          <Text style={styles.date}>{transaction.date}</Text>
          
          <View style={styles.detailRow}>
            <Ionicons name="person-outline" size={14} color={Colors.text.light} />
            <Text style={styles.detailText}>{transaction.driver}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Ionicons name="car-outline" size={14} color={Colors.text.light} />
            <Text style={styles.detailText}>{transaction.vehicle}</Text>
          </View>
        </View>

        {/* Right content - quantity */}
        <View style={styles.rightContent}>
          <Text style={[
            styles.quantity, 
            { color: config.isPositive ? '#16A34A' : '#DC2626' }
          ]}>
            {formatQuantity(transaction.quantity, config.isPositive)}
          </Text>
          <Text style={styles.balance}>
            Bal: {transaction.closingBalance.toLocaleString('en-ZA')} L
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}
