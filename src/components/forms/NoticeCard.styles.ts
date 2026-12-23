import { StyleSheet } from "react-native";

import { Colors } from "@/theme/colors";
import { BorderRadius, Spacing } from "@/theme/spacing";
import { Typography } from "@/theme/typography";

export const noticeCardStyles = StyleSheet.create({
  infoCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.background.subtle,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
  },
  infoText: {
    ...Typography.body,
    color: Colors.text.secondary,
    marginLeft: Spacing.md,
    flex: 1,
  },
});
