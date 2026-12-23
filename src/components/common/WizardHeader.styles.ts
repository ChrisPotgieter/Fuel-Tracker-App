import { StyleSheet } from "react-native";
import { Colors } from "@/theme/colors";
import { Typography } from "@/theme/typography";
import { Spacing } from "@/theme/spacing";

export const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
    // subtle separation from the body, matching the flat mockup header
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  backButton: {
    padding: Spacing.xs,
  },
  title: {
    ...Typography.h3,
    color: Colors.white,
    fontWeight: "700",
    fontSize: 18,
    flex: 1,
    textAlign: "center",
  },
  placeholder: {
    width: 32,
  },
});
