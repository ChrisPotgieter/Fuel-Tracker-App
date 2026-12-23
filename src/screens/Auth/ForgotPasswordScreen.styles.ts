import { Dimensions, StyleSheet } from "react-native";
import { Colors } from "@/theme/colors";
import { Typography } from "@/theme/typography";
import { Spacing } from "@/theme/spacing";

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
    marginBottom: Spacing.sm,
    fontWeight: "700",
  },
  subtitle: {
    ...Typography.body,
    color: Colors.text.secondary,
    textAlign: "center",
    paddingHorizontal: Spacing.lg,
  },
  formContainer: {
    width: "100%",
  },
  submitButton: {
    marginTop: Spacing.xxxl,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.status.error,
    marginTop: Spacing.md,
    textAlign: "center",
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: Spacing.xxl,
    padding: Spacing.sm,
  },
  backButtonText: {
    ...Typography.link,
    color: Colors.primary,
    marginLeft: Spacing.sm,
  },
  successContainer: {
    alignItems: "center",
    paddingVertical: Spacing.xxxl,
  },
  successIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.secondary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xl,
  },
  checkmark: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  checkmarkShort: {
    position: "absolute",
    width: 10,
    height: 3,
    backgroundColor: Colors.white,
    borderRadius: 1.5,
    transform: [{ rotate: "45deg" }, { translateX: -6 }, { translateY: 4 }],
  },
  checkmarkLong: {
    position: "absolute",
    width: 18,
    height: 3,
    backgroundColor: Colors.white,
    borderRadius: 1.5,
    transform: [{ rotate: "-45deg" }, { translateX: 2 }, { translateY: 0 }],
  },
  successText: {
    ...Typography.body,
    color: Colors.text.secondary,
    textAlign: "center",
    paddingHorizontal: Spacing.lg,
  },
});
