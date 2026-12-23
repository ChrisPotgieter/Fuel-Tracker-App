import { StyleSheet } from "react-native";

import { BorderRadius, Spacing } from "@/theme/spacing";
import { Typography } from "@/theme/typography";

export const warningBannerStyles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#FEF9C3",
    borderColor: "#FDE68A",
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    marginBottom: Spacing.md,
  },
  text: {
    ...Typography.caption,
    color: "#92400E",
    marginLeft: Spacing.xs,
    flex: 1,
  },
});
