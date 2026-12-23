import { StyleSheet } from "react-native";

import { Colors } from "@/theme/colors";
import { BorderRadius, Spacing } from "@/theme/spacing";
import { Typography } from "@/theme/typography";

export const formInputStyles = StyleSheet.create({
  container: {
    marginBottom: Spacing.lg,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.xs,
  },
  label: {
    ...Typography.bodySemiBold,
    color: Colors.text.primary,
  },
  optional: {
    ...Typography.caption,
    color: Colors.text.light,
    marginLeft: Spacing.xs,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border.default,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md,
    minHeight: 52,
  },
  inputContainerDisabled: {
    backgroundColor: "#F5F5F5",
    opacity: 0.6,
  },
  inputContainerFocused: {
    borderColor: Colors.primary,
    borderWidth: 2,
  },
  inputContainerError: {
    borderColor: Colors.status.error,
  },
  inputContainerMultiline: {
    alignItems: "flex-start",
    minHeight: 100,
    paddingVertical: Spacing.sm,
  },
  icon: {
    marginRight: Spacing.sm,
  },
  textInput: {
    flex: 1,
    ...Typography.body,
    color: Colors.text.primary,
    paddingVertical: Spacing.md,
    outlineStyle: "none",
  } as any,
  textInputMultiline: {
    paddingTop: Spacing.xs,
  },
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.xs,
    paddingHorizontal: Spacing.xs,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.status.error,
    marginLeft: Spacing.xs,
  },
});
