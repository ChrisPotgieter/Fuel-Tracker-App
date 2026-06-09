import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  Dimensions,
  TouchableOpacity,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';

import { AppHeader } from '@/components/common/AppHeader';
import { 
  TankOverviewCard, 
  TankUnit,
  StorageTransactionCard,
  TransferTransactionCard,
  StorageTransaction,
  TransferTransaction,
} from '@/components/home';
import { Colors } from '@/theme/colors';
import { Spacing, BorderRadius } from '@/theme/spacing';
import { Typography } from '@/theme/typography';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Mock data for tanks
const MOCK_TANKS: TankUnit[] = [
  {
    id: '1',
    name: 'Main Storage Tank',
    type: 'storage',
    currentBalance: 8500,
    tankSize: 10000,
    currentPrice: 24.50,
    fuelType: 'Diesel',
    lastUpdated: '2 hours ago',
  },
  {
    id: '2',
    name: 'Secondary Tank',
    type: 'storage',
    currentBalance: 1200,
    tankSize: 5000,
    currentPrice: 24.50,
    fuelType: 'Diesel',
    lastUpdated: '5 hours ago',
  },
  {
    id: '3',
    name: 'Transfer Unit A',
    type: 'transfer',
    currentBalance: 450,
    tankSize: 1000,
    currentPrice: 24.50,
    fuelType: 'Diesel',
    lastUpdated: '1 day ago',
  },
  {
    id: '4',
    name: 'Backup Tank',
    type: 'storage',
    currentBalance: 3200,
    tankSize: 8000,
    currentPrice: 23.80,
    fuelType: 'Petrol',
    lastUpdated: '3 days ago',
  },
];

// Mock data for storage transactions
const MOCK_STORAGE_TRANSACTIONS: StorageTransaction[] = [
  {
    id: '1',
    date: '09 Jun 2026, 08:30',
    unitName: 'Main Storage Tank',
    type: 'issue',
    quantity: 150,
    vehicle: 'TRK-001',
    closingBalance: 8500,
    price: 24.50,
    amount: 3675,
  },
  {
    id: '2',
    date: '08 Jun 2026, 14:15',
    unitName: 'Main Storage Tank',
    type: 'purchase',
    quantity: 5000,
    closingBalance: 8650,
    price: 24.50,
    amount: 122500,
  },
  {
    id: '3',
    date: '08 Jun 2026, 09:00',
    unitName: 'Secondary Tank',
    type: 'issue',
    quantity: 200,
    vehicle: 'TRK-003',
    closingBalance: 1200,
    price: 24.50,
    amount: 4900,
  },
  {
    id: '4',
    date: '07 Jun 2026, 16:45',
    unitName: 'Main Storage Tank',
    type: 'adjustment',
    quantity: -50,
    closingBalance: 3650,
  },
];

// Mock data for transfer transactions
const MOCK_TRANSFER_TRANSACTIONS: TransferTransaction[] = [
  {
    id: '1',
    date: '09 Jun 2026, 07:00',
    unitName: 'Transfer Unit A',
    driver: 'John Smith',
    vehicle: 'TRK-001',
    type: 'issue',
    quantity: 200,
    closingBalance: 450,
    reason: 'Field Operations',
  },
  {
    id: '2',
    date: '08 Jun 2026, 17:30',
    unitName: 'Transfer Unit A',
    driver: 'John Smith',
    vehicle: 'TRK-001',
    type: 'return',
    quantity: 50,
    closingBalance: 650,
    reason: 'Unused fuel',
  },
  {
    id: '3',
    date: '08 Jun 2026, 06:45',
    unitName: 'Transfer Unit A',
    driver: 'Mike Johnson',
    vehicle: 'TRK-002',
    type: 'issue',
    quantity: 300,
    closingBalance: 600,
    reason: 'Harvest Season',
  },
  {
    id: '4',
    date: '07 Jun 2026, 08:00',
    unitName: 'Transfer Unit A',
    driver: 'Sarah Wilson',
    vehicle: 'TRK-003',
    type: 'issue',
    quantity: 150,
    closingBalance: 900,
    reason: 'Transport',
  },
];

type TransactionTab = 'storage' | 'transfer';

interface HomeScreenProps {
  onMenuPress?: () => void;
  onNotificationPress?: () => void;
}

export function HomeScreen({ onMenuPress, onNotificationPress }: HomeScreenProps) {
  const [activeTab, setActiveTab] = useState<TransactionTab>('storage');
  const [activeTankIndex, setActiveTankIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const cardWidth = SCREEN_WIDTH - Spacing.xxl;
    const index = Math.round(contentOffsetX / cardWidth);
    setActiveTankIndex(index);
  };

  const renderTankCard = ({ item }: { item: TankUnit }) => (
    <TankOverviewCard tank={item} />
  );

  return (
    <View style={styles.container}>
      <AppHeader
        title="FRSM"
        onMenuPress={onMenuPress}
        onNotificationPress={onNotificationPress}
        notificationCount={3}
      />

      <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Tank Overview Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Tank Overview</Text>
            <TouchableOpacity>
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          </View>

          <FlatList
            ref={flatListRef}
            data={MOCK_TANKS}
            renderItem={renderTankCard}
            keyExtractor={(item) => item.id}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            snapToAlignment="center"
            decelerationRate="fast"
            snapToInterval={SCREEN_WIDTH - Spacing.xxl}
            contentContainerStyle={styles.tankList}
            onScroll={handleScroll}
            scrollEventThrottle={16}
          />

          {/* Pagination dots */}
          <View style={styles.pagination}>
            {MOCK_TANKS.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.paginationDot,
                  index === activeTankIndex && styles.paginationDotActive,
                ]}
              />
            ))}
          </View>
        </View>

        {/* Transaction History Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Transaction History</Text>
          </View>

          {/* Tabs */}
          <View style={styles.tabContainer}>
            <TouchableOpacity
              style={[
                styles.tab,
                activeTab === 'storage' && styles.tabActive,
              ]}
              onPress={() => setActiveTab('storage')}
            >
              <Text style={[
                styles.tabText,
                activeTab === 'storage' && styles.tabTextActive,
              ]}>
                Storage
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.tab,
                activeTab === 'transfer' && styles.tabActive,
              ]}
              onPress={() => setActiveTab('transfer')}
            >
              <Text style={[
                styles.tabText,
                activeTab === 'transfer' && styles.tabTextActive,
              ]}>
                Transfer
              </Text>
            </TouchableOpacity>
          </View>

          {/* Transaction list */}
          <View style={styles.transactionList}>
            {activeTab === 'storage' ? (
              MOCK_STORAGE_TRANSACTIONS.map((transaction) => (
                <StorageTransactionCard
                  key={transaction.id}
                  transaction={transaction}
                  onPress={() => console.log('Storage transaction pressed:', transaction.id)}
                />
              ))
            ) : (
              MOCK_TRANSFER_TRANSACTIONS.map((transaction) => (
                <TransferTransactionCard
                  key={transaction.id}
                  transaction={transaction}
                  onPress={() => console.log('Transfer transaction pressed:', transaction.id)}
                />
              ))
            )}
          </View>

          {/* Load more button */}
          <TouchableOpacity style={styles.loadMoreButton}>
            <Text style={styles.loadMoreText}>Load More</Text>
          </TouchableOpacity>
        </View>

        {/* Bottom spacing */}
        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  content: {
    flex: 1,
  },
  section: {
    paddingTop: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    ...Typography.h3,
    color: Colors.text.primary,
  },
  viewAllText: {
    ...Typography.small,
    color: Colors.primary,
    fontWeight: '600',
  },
  tankList: {
    paddingHorizontal: Spacing.md,
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.md,
    gap: Spacing.sm,
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.border.default,
  },
  paginationDotActive: {
    backgroundColor: Colors.primary,
    width: 24,
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.border.light,
  },
  tab: {
    flex: 1,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    borderRadius: BorderRadius.md,
  },
  tabActive: {
    backgroundColor: Colors.primary,
  },
  tabText: {
    ...Typography.bodySemiBold,
    color: Colors.text.secondary,
  },
  tabTextActive: {
    color: Colors.white,
  },
  transactionList: {
    paddingHorizontal: Spacing.lg,
  },
  loadMoreButton: {
    alignSelf: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xxl,
    marginTop: Spacing.sm,
  },
  loadMoreText: {
    ...Typography.bodySemiBold,
    color: Colors.primary,
  },
  bottomSpacer: {
    height: Spacing.huge,
  },
});
