import { StyleSheet } from "react-native";

import { BorderRadius, Spacing } from "@/theme/spacing";
import { Typography } from "@/theme/typography";

export const infoBoxStyles = StyleSheet.create({
  container: {
    padding: Spacing.md,
    backgroundColor: "#EBF5FF",
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.lg,
  },
  text: {
    ...Typography.body,
    color: "#1E40AF",
  },
  textMuted: {
    ...Typography.caption,
    color: "#2563EB",
    marginTop: 2,
  },
  textMutedSpaced: {
    ...Typography.caption,
    color: "#2563EB",
    marginTop: 2,
    marginBottom: Spacing.md,
  },
  bold: {
    fontWeight: "700",
  },
});
