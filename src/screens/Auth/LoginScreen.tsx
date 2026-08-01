import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/common/Button";
import { ArrowIcon, LockIcon, UserIcon } from "@/components/common/Icons";
import { Input } from "@/components/common/Input";
import { userAuthStore } from "@/stores/userAuthStore";
import { Colors } from "@/theme/colors";
import { Spacing } from "@/theme/spacing";
import { Typography } from "@/theme/typography";

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get("window");

interface LoginScreenProps {
  onForgotPassword?: () => void;
  onLogin?: (email: string, password: string) => void;
  error?: string | null;
  loading?: boolean;
}

interface FormErrors {
  email: string;
  password: string;
}

export function LoginScreen({
  onForgotPassword,
  onLogin,
  error,
  loading,
}: LoginScreenProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FormErrors>({ email: "", password: "" });
  const [touched, setTouched] = useState({ email: false, password: false });
  const insets = useSafeAreaInsets();
  const companyId = userAuthStore((s) => s.companyId);

  const validateEmail = (value: string): string => {
    if (!value.trim()) return "Email / Username is required";
    return "";
  };

  const validatePassword = (value: string): string => {
    if (!value) return "Password is required";
    if (value.length < 6) return "Password must be at least 6 characters";
    return "";
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (touched.email) {
      setErrors((prev) => ({ ...prev, email: validateEmail(value) }));
    }
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    if (touched.password) {
      setErrors((prev) => ({ ...prev, password: validatePassword(value) }));
    }
  };

  const handleEmailBlur = () => {
    setTouched((prev) => ({ ...prev, email: true }));
    setErrors((prev) => ({ ...prev, email: validateEmail(email) }));
  };

  const handlePasswordBlur = () => {
    setTouched((prev) => ({ ...prev, password: true }));
    setErrors((prev) => ({ ...prev, password: validatePassword(password) }));
  };

  const handleLogin = () => {
    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);

    setTouched({ email: true, password: true });
    setErrors({ email: emailError, password: passwordError });

    if (!emailError && !passwordError) {
      onLogin?.(email, password);
    }
  };

  const handleRegister = async () => {
    const url = "https://ftsm-web-platform.web.app/register";

    const supported = await Linking.canOpenURL(url);

    if (supported) {
      await Linking.openURL(url);
    } else {
      console.error("Cannot open URL:", url);
    }
  };

  return (
    <ImageBackground
      source={require("@/assets/images/frsm/FRSM_LOGIN.png")}
      style={styles.backgroundImage}
      resizeMode="cover"
    >
      <StatusBar style="dark" />

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingTop: insets.top + Spacing.xl },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          bounces={false}
        >
          <View style={styles.content}>
            <View style={styles.logoContainer}>
              <Image
                source={require("@/assets/images/frsm/FRSM_logo.png")}
                style={styles.logo}
                resizeMode="contain"
              />
            </View>

            <View style={styles.headerContainer}>
              <Text style={styles.title}>Welcome Back</Text>
              <Text style={styles.subtitle}>Please sign in to continue</Text>
            </View>

            <View style={styles.formContainer}>
              <Input
                placeholder="Email / Username"
                value={email}
                onChangeText={handleEmailChange}
                onBlur={handleEmailBlur}
                leftIcon={<UserIcon />}
                keyboardType="email-address"
                autoComplete="email"
                error={touched.email ? errors.email : undefined}
              />

              <Input
                placeholder="Password"
                value={password}
                onChangeText={handlePasswordChange}
                onBlur={handlePasswordBlur}
                leftIcon={<LockIcon />}
                secureTextEntry
                showPasswordToggle
                containerStyle={styles.passwordInput}
                error={touched.password ? errors.password : undefined}
              />

              {/* Firebase auth error (wrong credentials, etc.) */}
              {error ? <Text style={styles.authError}>{error}</Text> : null}

              <Button
                title={loading ? "" : "Login"}
                onPress={handleLogin}
                icon={
                  loading ? (
                    <ActivityIndicator color={Colors.white} size="small" />
                  ) : (
                    <ArrowIcon />
                  )
                }
                iconPosition="left"
                style={styles.loginButton}
                disabled={loading}
              />

              <TouchableOpacity
                onPress={onForgotPassword}
                style={styles.forgotPasswordButton}
                disabled={loading}
              >
                <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleRegister}
                style={styles.registerButton}
                disabled={loading}
              >
                <Text style={styles.registerText}>
                  Don't have an account?{" "}
                  <Text style={styles.registerLink}>Register</Text>
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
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
    color: Colors.error ?? "#DC2626",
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
