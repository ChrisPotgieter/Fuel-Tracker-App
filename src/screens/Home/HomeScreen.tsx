// HomeScreen.tsx — full updated file
import { useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { AppHeader } from "@/components/common/AppHeader";
import {
  StorageTransaction,
  StorageTransactionCard,
  TankOverviewCard,
  TransferTransaction,
  TransferTransactionCard,
} from "@/components/home";
import { useTankUnits } from "@/hooks/useTankUnits";
import { userAuthStore } from "@/stores/userAuthStore";
import { Colors } from "@/theme/colors";
import { BorderRadius, Spacing } from "@/theme/spacing";
import { Typography } from "@/theme/typography";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

// ── Keep mock transactions for now (real fetch comes later) ──────────────────

const MOCK_STORAGE_TRANSACTIONS: StorageTransaction[] = [
  {
    id: "1",
    date: "09 Jun 2026, 08:30",
    unitName: "Main Storage Tank",
    type: "issue",
    quantity: 150,
    vehicle: "TRK-001",
    closingBalance: 8500,
    price: 24.5,
    amount: 3675,
  },
  {
    id: "2",
    date: "08 Jun 2026, 14:15",
    unitName: "Main Storage Tank",
    type: "purchase",
    quantity: 5000,
    closingBalance: 8650,
    price: 24.5,
    amount: 122500,
  },
  {
    id: "3",
    date: "08 Jun 2026, 09:00",
    unitName: "Secondary Tank",
    type: "issue",
    quantity: 200,
    vehicle: "TRK-003",
    closingBalance: 1200,
    price: 24.5,
    amount: 4900,
  },
  {
    id: "4",
    date: "07 Jun 2026, 16:45",
    unitName: "Main Storage Tank",
    type: "adjustment",
    quantity: -50,
    closingBalance: 3650,
  },
];

const MOCK_TRANSFER_TRANSACTIONS: TransferTransaction[] = [
  {
    id: "1",
    date: "09 Jun 2026, 07:00",
    unitName: "Transfer Unit A",
    driver: "John Smith",
    vehicle: "TRK-001",
    type: "issue",
    quantity: 200,
    closingBalance: 450,
    reason: "Field Operations",
  },
  {
    id: "2",
    date: "08 Jun 2026, 17:30",
    unitName: "Transfer Unit A",
    driver: "John Smith",
    vehicle: "TRK-001",
    type: "return",
    quantity: 50,
    closingBalance: 650,
    reason: "Unused fuel",
  },
  {
    id: "3",
    date: "08 Jun 2026, 06:45",
    unitName: "Transfer Unit A",
    driver: "Mike Johnson",
    vehicle: "TRK-002",
    type: "issue",
    quantity: 300,
    closingBalance: 600,
    reason: "Harvest Season",
  },
  {
    id: "4",
    date: "07 Jun 2026, 08:00",
    unitName: "Transfer Unit A",
    driver: "Sarah Wilson",
    vehicle: "TRK-003",
    type: "issue",
    quantity: 150,
    closingBalance: 900,
    reason: "Transport",
  },
];

// ────────────────────────────────────────────────────────────────────────────

type TransactionTab = "storage" | "transfer";

interface HomeScreenProps {
  onMenuPress?: () => void;
}

function formatTimestamp(ts: any): string | undefined {
  if (!ts) return undefined;
  try {
    const d = ts?.toDate ? ts.toDate() : new Date(ts);
    const hours = Math.floor((Date.now() - d.getTime()) / 3_600_000);
    if (hours < 1) return "Just now";
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days} day${days === 1 ? "" : "s"} ago`;
  } catch {
    return undefined;
  }
}

export function HomeScreen({ onMenuPress }: HomeScreenProps) {
  const companyId = userAuthStore((s) => s.companyId);
  const {
    units,
    loading: tanksLoading,
    error: tanksError,
  } = useTankUnits(companyId ?? undefined);

  const tankCards = useMemo(() => {
    return units.map((u) => ({
      ...u,
      lastUpdated: formatTimestamp(u.updatedAt),
    }));
  }, [units]);

  const [activeTab, setActiveTab] = useState<TransactionTab>("storage");
  const [activeTankIndex, setActiveTankIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(contentOffsetX / (SCREEN_WIDTH - Spacing.xxl));
    setActiveTankIndex(index);
  };

  // ── Tank section rendering ─────────────────────────────────────────────────

  const renderTankSection = () => {
    if (tanksLoading) {
      return (
        <ActivityIndicator
          size="large"
          color={Colors.primary}
          style={{ marginVertical: Spacing.xl }}
        />
      );
    }

    if (tanksError) {
      return (
        <View style={styles.feedbackBox}>
          <Text style={styles.errorText}>{tanksError}</Text>
        </View>
      );
    }

    if (tankCards.length === 0) {
      return (
        <View style={styles.feedbackBox}>
          <Text style={styles.emptyText}>No active fuel units configured.</Text>
        </View>
      );
    }

    return (
      <>
        <FlatList
          ref={flatListRef}
          data={tankCards}
          renderItem={({ item }) => <TankOverviewCard tank={item} />}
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
        <View style={styles.pagination}>
          {tankCards.map((_, index) => (
            <View
              key={index}
              style={[
                styles.paginationDot,
                index === activeTankIndex && styles.paginationDotActive,
              ]}
            />
          ))}
        </View>
      </>
    );
  };

  return (
    <View style={styles.container}>
      <AppHeader title="FRSM" onMenuPress={onMenuPress} />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Tank Overview */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Tank Overview</Text>
            <TouchableOpacity>
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          </View>
          {renderTankSection()}
        </View>

        {/* Transaction History — still on mock data */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Transaction History</Text>
          </View>

          <View style={styles.tabContainer}>
            <TouchableOpacity
              style={[styles.tab, activeTab === "storage" && styles.tabActive]}
              onPress={() => setActiveTab("storage")}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === "storage" && styles.tabTextActive,
                ]}
              >
                Storage
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === "transfer" && styles.tabActive]}
              onPress={() => setActiveTab("transfer")}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === "transfer" && styles.tabTextActive,
                ]}
              >
                Transfer
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.transactionList}>
            {activeTab === "storage"
              ? MOCK_STORAGE_TRANSACTIONS.map((t) => (
                  <StorageTransactionCard
                    key={t.id}
                    transaction={t}
                    onPress={() => {}}
                  />
                ))
              : MOCK_TRANSFER_TRANSACTIONS.map((t) => (
                  <TransferTransactionCard
                    key={t.id}
                    transaction={t}
                    onPress={() => {}}
                  />
                ))}
          </View>

          <TouchableOpacity style={styles.loadMoreButton}>
            <Text style={styles.loadMoreText}>Load More</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },
  content: { flex: 1 },
  section: { paddingTop: Spacing.lg },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
  },
  sectionTitle: { ...Typography.h3, color: Colors.text.primary },
  viewAllText: {
    ...Typography.small,
    color: Colors.primary,
    fontWeight: "600",
  },
  tankList: { paddingHorizontal: Spacing.md },
  pagination: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: Spacing.md,
    gap: Spacing.sm,
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.border.default,
  },
  paginationDotActive: { backgroundColor: Colors.primary, width: 24 },
  feedbackBox: {
    marginHorizontal: Spacing.lg,
    padding: Spacing.xl,
    alignItems: "center",
  },
  errorText: {
    ...Typography.caption,
    color: Colors.error ?? "#DC2626",
    textAlign: "center",
  },
  emptyText: {
    ...Typography.caption,
    color: Colors.text.light,
    textAlign: "center",
  },
  tabContainer: {
    flexDirection: "row",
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
    alignItems: "center",
    borderRadius: BorderRadius.md,
  },
  tabActive: { backgroundColor: Colors.primary },
  tabText: { ...Typography.bodySemiBold, color: Colors.text.secondary },
  tabTextActive: { color: Colors.white },
  transactionList: { paddingHorizontal: Spacing.lg },
  loadMoreButton: {
    alignSelf: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xxl,
    marginTop: Spacing.sm,
  },
  loadMoreText: { ...Typography.bodySemiBold, color: Colors.primary },
  bottomSpacer: { height: Spacing.huge },
});
