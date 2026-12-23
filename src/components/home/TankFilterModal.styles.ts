import { StyleSheet } from "react-native";

import { Colors } from "@/theme/colors";
import { BorderRadius, Spacing } from "@/theme/spacing";
import { Typography } from "@/theme/typography";

export const tankFilterModalStyles = StyleSheet.create({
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
  selectAllRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: Spacing.sm,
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
  modalSaveText: {
    ...Typography.bodySemiBold,
    color: Colors.white,
  },
});
