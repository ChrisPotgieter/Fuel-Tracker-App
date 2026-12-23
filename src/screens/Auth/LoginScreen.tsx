import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { ActivityIndicator, Image, ImageBackground, KeyboardAvoidingView, Linking, Platform, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/common/Button";
import { ArrowIcon, LockIcon, UserIcon } from "@/components/common/Icons";
import { Input } from "@/components/common/Input";
import { Colors } from "@/theme/colors";
import { Spacing } from "@/theme/spacing";

import { styles } from "./LoginScreen.styles";

const REGISTER_URL = "https://ftsm-web-platform.web.app/register";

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
    if (await Linking.canOpenURL(REGISTER_URL)) {
      await Linking.openURL(REGISTER_URL);
    } else {
      console.error("Cannot open URL:", REGISTER_URL);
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
