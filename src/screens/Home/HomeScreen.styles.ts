import { StyleSheet } from "react-native";
import { Colors } from "@/theme/colors";
import { Typography } from "@/theme/typography";
import { Spacing } from "@/theme/spacing";

export const styles = StyleSheet.create({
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
  loadingIndicator: { marginVertical: Spacing.xl },
  feedbackBox: {
    marginHorizontal: Spacing.lg,
    padding: Spacing.xl,
    alignItems: "center",
  },
  editFilterButton: { marginTop: Spacing.sm },
  errorText: {
    ...Typography.caption,
    color: Colors.status.error,
    textAlign: "center",
  },
  emptyText: {
    ...Typography.caption,
    color: Colors.text.light,
    textAlign: "center",
  },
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
