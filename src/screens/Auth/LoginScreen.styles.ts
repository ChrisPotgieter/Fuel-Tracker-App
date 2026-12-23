import { Dimensions, StyleSheet } from "react-native";

import { Colors } from "@/theme/colors";
import { Spacing } from "@/theme/spacing";
import { Typography } from "@/theme/typography";

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get("window");

export const styles = StyleSheet.create({
  backgroundImage: {
    flex: 1,
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    minHeight: SCREEN_HEIGHT,
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.xxl,
    justifyContent: "center",
    paddingBottom: SCREEN_HEIGHT * 0.15,
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: Spacing.huge,
  },
  logo: {
    width: 260,
    height: 180,
  },
  headerContainer: {
    alignItems: "center",
    marginBottom: Spacing.huge,
  },
  title: {
    ...Typography.h2,
    color: Colors.text.primary,
    marginBottom: Spacing.xs,
    fontWeight: "700",
  },
  subtitle: {
    ...Typography.body,
    color: Colors.text.secondary,
  },
  formContainer: {
    width: "100%",
  },
  passwordInput: {
    marginTop: Spacing.xl,
  },
  authError: {
    ...Typography.caption,
    color: "#DC2626",
    marginTop: Spacing.md,
    textAlign: "center",
  },
  loginButton: {
    marginTop: Spacing.xxxl,
  },
  forgotPasswordButton: {
    alignSelf: "center",
    marginTop: Spacing.xxl,
    padding: Spacing.sm,
  },
  forgotPasswordText: {
    ...Typography.link,
    color: Colors.primary,
  },

  registerButton: {
    alignSelf: "center",
    marginTop: Spacing.lg,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.primary,
    backgroundColor: "rgba(255,255,255,0.85)",
  },

  registerText: {
    ...Typography.body,
    color: Colors.text.secondary,
  },

  registerLink: {
    color: Colors.primary,
    fontWeight: "700",
  },
});
