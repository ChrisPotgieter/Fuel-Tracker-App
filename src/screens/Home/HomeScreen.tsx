// HomeScreen.tsx — full updated file
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { db } from "@/app/services/firebase";
import {
  getCompanyHistory,
  type HistoryRecord,
} from "@/app/services/historyService";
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
import { doc, getDoc, setDoc } from "firebase/firestore";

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
  const [companyName, setCompanyName] = useState<string>("");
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

  // ── Tank filter (which tanks to show) ────────────────────────────────────
  // null = no preference saved yet -> show all tanks
  const [visibleTankIds, setVisibleTankIds] = useState<Set<string> | null>(
    null,
  );
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [pendingSelection, setPendingSelection] = useState<Set<string>>(
    new Set(),
  );
  const [filterLoading, setFilterLoading] = useState(false);
  const [savingFilter, setSavingFilter] = useState(false);

  const filteredTankCards = useMemo(() => {
    if (!visibleTankIds) return tankCards;
    return tankCards.filter((t) => visibleTankIds.has(t.id));
  }, [tankCards, visibleTankIds]);

  useEffect(() => {
    if (!companyId) return;
    let cancelled = false;

    const loadTankFilter = async () => {
      setFilterLoading(true);
      try {
        const snap = await getDoc(
          doc(db, "companies", companyId, "settings", "tankOverview"),
        );
        if (cancelled) return;
        if (snap.exists()) {
          const ids = snap.data()?.["visibleTankIds"];
          if (Array.isArray(ids)) {
            setVisibleTankIds(new Set(ids));
          }
        }
      } catch (error) {
        console.error("Failed to load tank filter preferences:", error);
      } finally {
        if (!cancelled) setFilterLoading(false);
      }
    };

    loadTankFilter();
    return () => {
      cancelled = true;
    };
  }, [companyId]);

  const openFilterModal = () => {
    // Default to "everything currently selected" (or all tanks if no saved filter yet)
    setPendingSelection(new Set(visibleTankIds ?? tankCards.map((t) => t.id)));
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

  const handleSelectAllTanks = () => {
    setPendingSelection(new Set(tankCards.map((t) => t.id)));
  };

  const handleDeselectAllTanks = () => {
    setPendingSelection(new Set());
  };

  const handleSaveTankFilter = async () => {
    if (!companyId) return;
    setSavingFilter(true);
    try {
      const idsArray = Array.from(pendingSelection);
      await setDoc(
        doc(db, "companies", companyId, "settings", "tankOverview"),
        { visibleTankIds: idsArray, updatedAt: new Date() },
        { merge: true },
      );
      setVisibleTankIds(new Set(idsArray));
      setFilterModalVisible(false);
    } catch (error) {
      console.error("Failed to save tank filter preferences:", error);
    } finally {
      setSavingFilter(false);
    }
  };

  const [activeTab, setActiveTab] = useState<TransactionTab>("storage");
  const [activeTankIndex, setActiveTankIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  const [historyRecords, setHistoryRecords] = useState<HistoryRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [historyLastDoc, setHistoryLastDoc] = useState<any>(undefined);
  const [historyHasMore, setHistoryHasMore] = useState(false);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(contentOffsetX / (SCREEN_WIDTH - Spacing.xxl));
    setActiveTankIndex(index);
  };

  useEffect(() => {
    if (!companyId) return;

    const loadCompanyBasicInfo = async () => {
      try {
        const companyDoc = await getDoc(doc(db, "companies", companyId));
        if (companyDoc.exists()) {
          const companyData = companyDoc.data();
          setCompanyName(
            companyData["companyName"] || "Company Name Not Found",
          );
        }
      } catch (error) {
        console.error("Error loading company basic info:", error);
        setCompanyName("Error Loading Company");
      }
    };

    loadCompanyBasicInfo();
  }, [companyId]);

  useEffect(() => {
    if (!companyId) return;
    let cancelled = false;

    const loadHistory = async () => {
      setHistoryLoading(true);
      setHistoryError(null);
      try {
        const { records, hasMore, lastDoc } = await getCompanyHistory(
          companyId,
          { unitType: activeTab, limit: 20 },
        );
        if (cancelled) return;
        setHistoryRecords(records);
        setHistoryHasMore(hasMore);
        setHistoryLastDoc(lastDoc);
      } catch (err) {
        console.error("Failed to load history:", err);
        if (!cancelled) setHistoryError("Failed to load transaction history.");
      } finally {
        if (!cancelled) setHistoryLoading(false);
      }
    };

    loadHistory();
    return () => {
      cancelled = true;
    };
  }, [companyId, activeTab]);

  // ---History ------------------------------
  const handleLoadMoreHistory = async () => {
    if (!companyId || !historyHasMore || historyLoading) return;
    setHistoryLoading(true);
    try {
      const { records, hasMore, lastDoc } = await getCompanyHistory(companyId, {
        unitType: activeTab,
        limit: 20,
        lastDoc: historyLastDoc,
      });
      setHistoryRecords((prev) => [...prev, ...records]);
      setHistoryHasMore(hasMore);
      setHistoryLastDoc(lastDoc);
    } catch (err) {
      console.error("Failed to load more history:", err);
    } finally {
      setHistoryLoading(false);
    }
  };

  // ── Mapping HistoryRecord -> the card shapes the UI already expects ──────────

  function formatHistoryDate(ts: Timestamp | undefined): string {
    if (!ts) return "";
    const d = ts.toDate();
    return d.toLocaleString("en-ZA", {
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
      // Your transactionService has no "return" concept today — every
      // dispatch/transfer event maps to "issue" until that's added.
      type: "issue",
      quantity: r.snapshot.quantity,
      closingBalance: r.snapshot.closingBalance,
      reason: r.snapshot.reasonArea || r.snapshot.reasonDescription || "",
    };
  }

  // ── Tank section rendering ─────────────────────────────────────────────────

  const renderTankSection = () => {
    if (tanksLoading || filterLoading) {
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

    if (filteredTankCards.length === 0) {
      return (
        <View style={styles.feedbackBox}>
          <Text style={styles.emptyText}>
            {visibleTankIds && visibleTankIds.size === 0
              ? "Tank Overview is hidden. Tap Filter to show tanks again."
              : "No tanks match your current filter."}
          </Text>
          <TouchableOpacity
            onPress={openFilterModal}
            style={{ marginTop: Spacing.sm }}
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
          data={filteredTankCards}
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
          {filteredTankCards.map((_, index) => (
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
      <AppHeader title={companyName} onMenuPress={onMenuPress} />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Tank Overview */}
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
                {visibleTankIds ? "Filtered" : "Filter"}
              </Text>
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
            {historyLoading && historyRecords.length === 0 ? (
              <ActivityIndicator
                size="small"
                color={Colors.primary}
                style={{ marginVertical: Spacing.xl }}
              />
            ) : historyError ? (
              <View style={styles.feedbackBox}>
                <Text style={styles.errorText}>{historyError}</Text>
              </View>
            ) : historyRecords.length === 0 ? (
              <View style={styles.feedbackBox}>
                <Text style={styles.emptyText}>No transactions yet.</Text>
              </View>
            ) : activeTab === "storage" ? (
              historyRecords.map((r) => (
                <StorageTransactionCard
                  key={r.historyId}
                  transaction={toStorageTransaction(r)}
                  onPress={() => {}}
                />
              ))
            ) : (
              historyRecords.map((r) => (
                <TransferTransactionCard
                  key={r.historyId}
                  transaction={toTransferTransaction(r)}
                  onPress={() => {}}
                />
              ))
            )}
          </View>

          {historyHasMore && (
            <TouchableOpacity
              style={styles.loadMoreButton}
              onPress={handleLoadMoreHistory}
              disabled={historyLoading}
            >
              <Text style={styles.loadMoreText}>
                {historyLoading ? "Loading..." : "Load More"}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Tank filter modal */}
      <Modal
        visible={filterModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Show Tanks</Text>
            <Text style={styles.modalSubtitle}>
              Choose which tanks appear on your dashboard.
            </Text>

            <ScrollView style={styles.modalList}>
              {tankCards.map((tank) => {
                const checked = pendingSelection.has(tank.id);
                return (
                  <TouchableOpacity
                    key={tank.id}
                    style={styles.checkboxRow}
                    onPress={() => toggleTankSelection(tank.id)}
                    activeOpacity={0.7}
                  >
                    <View
                      style={[
                        styles.checkbox,
                        checked && styles.checkboxChecked,
                      ]}
                    >
                      {checked && <Text style={styles.checkboxMark}>✓</Text>}
                    </View>
                    <Text style={styles.checkboxLabel} numberOfLines={1}>
                      {tank.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={styles.selectAllRow}>
              <TouchableOpacity
                onPress={handleSelectAllTanks}
                style={styles.selectAllButton}
              >
                <Text style={styles.selectAllText}>Select all</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleDeselectAllTanks}
                style={styles.selectAllButton}
              >
                <Text style={styles.selectAllText}>Deselect all</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setFilterModalVisible(false)}
                disabled={savingFilter}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSaveButton}
                onPress={handleSaveTankFilter}
                disabled={savingFilter}
              >
                <Text style={styles.modalSaveText}>
                  {savingFilter ? "Saving..." : "Save"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  selectAllRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: Spacing.sm,
  },
  sectionTitle: { ...Typography.h3, color: Colors.text.primary },
  viewAllText: {
    ...Typography.small,
    color: Colors.primary,
    fontWeight: "600",
  },
  filterButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  filterIcon: {
    alignItems: "center",
    justifyContent: "center",
  },
  filterIconLine: {
    height: 2,
    borderRadius: 1,
    backgroundColor: Colors.primary,
  },
  filterButtonText: {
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

  // ── Filter modal ──────────────────────────────────────────────────────────
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    padding: Spacing.lg,
    maxHeight: "75%",
  },
  modalTitle: {
    ...Typography.h3,
    color: Colors.text.primary,
  },
  modalSubtitle: {
    ...Typography.caption,
    color: Colors.text.light,
    marginTop: 2,
    marginBottom: Spacing.md,
  },
  modalList: {
    maxHeight: 320,
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    gap: Spacing.md,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: BorderRadius.sm ?? 4,
    borderWidth: 2,
    borderColor: Colors.border.default,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxChecked: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  checkboxMark: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: "700",
  },
  checkboxLabel: {
    ...Typography.body,
    color: Colors.text.primary,
    flex: 1,
  },
  selectAllButton: {
    alignSelf: "flex-start",
    marginTop: Spacing.sm,
  },
  selectAllText: {
    ...Typography.small,
    color: Colors.primary,
    fontWeight: "600",
  },
  modalActions: {
    flexDirection: "row",
    gap: Spacing.md,
    marginTop: Spacing.lg,
  },
  modalCancelButton: {
    flex: 1,
    paddingVertical: Spacing.md,
    alignItems: "center",
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  modalCancelText: {
    ...Typography.bodySemiBold,
    color: Colors.text.secondary,
  },
  modalSaveButton: {
    flex: 1,
    paddingVertical: Spacing.md,
    alignItems: "center",
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primary,
  },
  modalSaveButtonDisabled: {
    opacity: 0.5,
  },
  modalSaveText: {
    ...Typography.bodySemiBold,
    color: Colors.white,
  },
});
