import { StyleSheet } from "react-native";

import { BorderRadius, Spacing } from "@/theme/spacing";
import { Typography } from "@/theme/typography";

export const warningListStyles = StyleSheet.create({
  container: {
    backgroundColor: "#FEF9C3",
    borderColor: "#FDE68A",
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    marginBottom: Spacing.md,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 4,
  },
  text: {
    ...Typography.caption,
    color: "#92400E",
    marginLeft: Spacing.xs,
    flex: 1,
  },
});
