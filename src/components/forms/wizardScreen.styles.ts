import { StyleSheet } from "react-native";

import { Colors } from "@/theme/colors";
import { BorderRadius, Spacing } from "@/theme/spacing";
import { Typography } from "@/theme/typography";

export const wizardStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.huge,
  },
  stepContent: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  buttonContainer: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xl,
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderTopColor: Colors.border.light,
  },
  nextButton: {
    backgroundColor: Colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.lg,
    minHeight: 58,
    position: "relative",
  },
  nextButtonText: {
    ...Typography.button,
    color: Colors.white,
    fontSize: 18,
    fontWeight: "600",
  },
  submitButton: {
    backgroundColor: Colors.secondary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.lg,
    minHeight: 58,
    position: "relative",
  },
  submitButtonText: {
    ...Typography.button,
    color: Colors.white,
    fontSize: 18,
    fontWeight: "600",
  },
  buttonIconRight: {
    position: "absolute",
    right: Spacing.xl,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
