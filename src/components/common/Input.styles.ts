import { StyleSheet } from "react-native";
import { Colors } from "@/theme/colors";
import { Typography } from "@/theme/typography";
import { Spacing, BorderRadius, IconSize } from "@/theme/spacing";

export const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  label: {
    ...Typography.small,
    color: Colors.text.secondary,
    marginBottom: Spacing.xs,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border.light,
    borderRadius: BorderRadius.xl,
    paddingHorizontal: Spacing.lg,
    minHeight: 56,
  },
  inputContainerFocused: {
    borderColor: Colors.border.focus,
    borderWidth: 2,
  },
  inputContainerError: {
    borderColor: Colors.status.error,
  },
  leftIcon: {
    marginRight: Spacing.md,
  },
  rightIcon: {
    marginLeft: Spacing.md,
  },
  input: {
    flex: 1,
    ...Typography.body,
    color: Colors.text.primary,
    paddingVertical: Spacing.lg,
    outlineStyle: 'none',
  } as any,
  errorText: {
    ...Typography.caption,
    color: Colors.status.error,
    marginTop: Spacing.xs,
    marginLeft: Spacing.lg,
  },
  eyeIcon: {
    width: IconSize.lg,
    height: IconSize.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  eyeOuter: {
    width: 20,
    height: 14,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.text.light,
    justifyContent: 'center',
    alignItems: 'center',
  },
  eyeOuterActive: {
    borderColor: Colors.primary,
  },
  eyeInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.text.light,
  },
  eyeSlash: {
    position: 'absolute',
    width: 24,
    height: 2,
    backgroundColor: Colors.text.light,
    transform: [{ rotate: '45deg' }],
  },
});
