import { StyleSheet } from "react-native";
import { Colors } from "@/theme/colors";
import { Typography } from "@/theme/typography";
import { Spacing } from "@/theme/spacing";

export const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.xl,
  },
  // Each group = one circle + the line that follows it (except the last).
  // No group-level flex:1, so the circle is never isolated from its line.
  stepGroup: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  circle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#E0E0E0",
    alignItems: "center",
    justifyContent: "center",
  },
  circleActive: {
    backgroundColor: Colors.primary,
  },
  stepNumber: {
    ...Typography.bodySemiBold,
    color: "#9E9E9E",
    fontSize: 18,
  },
  stepNumberActive: {
    color: Colors.white,
  },
  line: {
    flex: 1,
    height: 2,
    backgroundColor: "#E0E0E0",
    marginHorizontal: Spacing.xs,
  },
  lineActive: {
    backgroundColor: Colors.primary,
  },
});
