import { useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { AppHeader } from "@/components/common/AppHeader";
import { SegmentedControl } from "@/components/common/SegmentedControl";
import {
  StorageTransaction,
  StorageTransactionCard,
  TankFilterModal,
  TankOverviewCard,
  TransferTransaction,
  TransferTransactionCard,
} from "@/components/home";
import { useCompanyHistory } from "@/hooks/useCompanyHistory";
import { useTankFilter } from "@/hooks/useTankFilter";
import { useTankUnits } from "@/hooks/useTankUnits";
import type { HistoryRecord } from "@/services";
import { userAuthStore } from "@/stores/userAuthStore";
import { Colors } from "@/theme/colors";
import { Spacing } from "@/theme/spacing";

import { styles } from "./HomeScreen.styles";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

type TransactionTab = "storage" | "transfer";

interface HomeScreenProps {
  onMenuPress?: () => void;
}

/** "Just now", "5h ago", "3 days ago". */
function formatTimeAgo(ts: any): string | undefined {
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

function formatHistoryDate(ts: { toDate: () => Date } | undefined): string {
  if (!ts) return "";
  return ts.toDate().toLocaleString("en-ZA", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function toStorageTransaction(r: HistoryRecord): StorageTransaction {
  return {
    id: r.historyId,
    date: formatHistoryDate(r.createdAt),
    unitName: r.snapshot.unitName,
    type: r.eventType === "PURCHASE_CREATED" ? "purchase" : "issue",
    quantity: r.snapshot.quantity,
    vehicle: r.snapshot.vehicleRegistration,
    closingBalance: r.snapshot.closingBalance,
    price: r.snapshot.price,
    amount: r.snapshot.amount,
  };
}

function toTransferTransaction(r: HistoryRecord): TransferTransaction {
  return {
    id: r.historyId,
    date: formatHistoryDate(r.createdAt),
    unitName: r.snapshot.unitName,
    driver: r.snapshot.driverName ?? "",
    vehicle: r.snapshot.vehicleRegistration ?? "",
    // Returns are not recorded yet, so every transfer-unit event is an issue.
    type: "issue",
    quantity: r.snapshot.quantity,
    closingBalance: r.snapshot.closingBalance,
    reason: r.snapshot.reasonArea || r.snapshot.reasonDescription || "",
  };
}

export function HomeScreen({ onMenuPress }: HomeScreenProps) {
  const companyId = userAuthStore((s) => s.companyId);
  const companyName = userAuthStore((s) => s.companyName);

  const { units, loading: tanksLoading, error: tanksError } =
    useTankUnits(companyId);
  const tankFilter = useTankFilter(companyId);

  const [activeTab, setActiveTab] = useState<TransactionTab>("storage");
  const history = useCompanyHistory(companyId, activeTab);

  const [activeTankIndex, setActiveTankIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [pendingSelection, setPendingSelection] = useState<Set<string>>(
    new Set(),
  );

  const tankCards = useMemo(
    () => units.map((u) => ({ ...u, lastUpdated: formatTimeAgo(u.updatedAt) })),
    [units],
  );

  const visibleTankCards = useMemo(() => {
    const { visibleIds } = tankFilter;
    return visibleIds ? tankCards.filter((t) => visibleIds.has(t.id)) : tankCards;
  }, [tankCards, tankFilter.visibleIds]);

  const openFilterModal = () => {
    setPendingSelection(
      new Set(tankFilter.visibleIds ?? tankCards.map((t) => t.id)),
    );
    setFilterModalVisible(true);
  };

  const toggleTankSelection = (id: string) => {
    setPendingSelection((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const saveTankFilter = async () => {
    if (await tankFilter.save(pendingSelection)) {
      setFilterModalVisible(false);
    }
  };

  const handleTankScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    setActiveTankIndex(Math.round(offsetX / (SCREEN_WIDTH - Spacing.xxl)));
  };

  const renderTankSection = () => {
    if (tanksLoading || tankFilter.loading) {
      return (
        <ActivityIndicator
          size="large"
          color={Colors.primary}
          style={styles.loadingIndicator}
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

    if (visibleTankCards.length === 0) {
      return (
        <View style={styles.feedbackBox}>
          <Text style={styles.emptyText}>
            {tankFilter.visibleIds?.size === 0
              ? "Tank Overview is hidden. Tap Filter to show tanks again."
              : "No tanks match the current filter."}
          </Text>
          <TouchableOpacity
            onPress={openFilterModal}
            style={styles.editFilterButton}
          >
            <Text style={styles.filterButtonText}>Edit filter</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <>
        <FlatList
          ref={flatListRef}
          data={visibleTankCards}
          renderItem={({ item }) => <TankOverviewCard tank={item} />}
          keyExtractor={(item) => item.id}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          snapToAlignment="center"
          decelerationRate="fast"
          snapToInterval={SCREEN_WIDTH - Spacing.xxl}
          contentContainerStyle={styles.tankList}
          onScroll={handleTankScroll}
          scrollEventThrottle={16}
        />
        <View style={styles.pagination}>
          {visibleTankCards.map((tank, index) => (
            <View
              key={tank.id}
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

  const renderHistory = () => {
    if (history.loading && history.records.length === 0) {
      return (
        <ActivityIndicator
          size="small"
          color={Colors.primary}
          style={styles.loadingIndicator}
        />
      );
    }

    if (history.error) {
      return (
        <View style={styles.feedbackBox}>
          <Text style={styles.errorText}>{history.error}</Text>
        </View>
      );
    }

    if (history.records.length === 0) {
      return (
        <View style={styles.feedbackBox}>
          <Text style={styles.emptyText}>No transactions yet.</Text>
        </View>
      );
    }

    return history.records.map((r) =>
      activeTab === "storage" ? (
        <StorageTransactionCard
          key={r.historyId}
          transaction={toStorageTransaction(r)}
        />
      ) : (
        <TransferTransactionCard
          key={r.historyId}
          transaction={toTransferTransaction(r)}
        />
      ),
    );
  };

  return (
    <View style={styles.container}>
      <AppHeader title={companyName ?? ""} onMenuPress={onMenuPress} />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Tank Overview</Text>
            <TouchableOpacity
              onPress={openFilterModal}
              style={styles.filterButton}
              disabled={tankCards.length === 0}
            >
              <View style={styles.filterIcon}>
                <View style={[styles.filterIconLine, { width: 16 }]} />
                <View
                  style={[styles.filterIconLine, { width: 11, marginTop: 3 }]}
                />
                <View
                  style={[styles.filterIconLine, { width: 6, marginTop: 3 }]}
                />
              </View>
              <Text style={styles.filterButtonText}>
                {tankFilter.visibleIds ? "Filtered" : "Filter"}
              </Text>
            </TouchableOpacity>
          </View>
          {renderTankSection()}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Transaction History</Text>
          </View>

          <SegmentedControl
            value={activeTab}
            onChange={setActiveTab}
            options={[
              { label: "Storage", value: "storage" },
              { label: "Transfer", value: "transfer" },
            ]}
          />

          <View style={styles.transactionList}>{renderHistory()}</View>

          {history.hasMore && (
            <TouchableOpacity
              style={styles.loadMoreButton}
              onPress={history.loadMore}
              disabled={history.loading}
            >
              <Text style={styles.loadMoreText}>
                {history.loading ? "Loading..." : "Load More"}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      <TankFilterModal
        visible={filterModalVisible}
        tanks={tankCards}
        pendingSelection={pendingSelection}
        saving={tankFilter.saving}
        onClose={() => setFilterModalVisible(false)}
        onToggle={toggleTankSelection}
        onSelectAll={() => setPendingSelection(new Set(tankCards.map((t) => t.id)))}
        onDeselectAll={() => setPendingSelection(new Set())}
        onSave={saveTankFilter}
      />
    </View>
  );
}
