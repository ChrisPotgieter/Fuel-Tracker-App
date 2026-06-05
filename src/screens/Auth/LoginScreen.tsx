import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import {
  Dimensions,
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import AuthService from "../../app/services/authService";

import { Button } from "@/components/common/Button";
import { ArrowIcon, LockIcon, UserIcon } from "@/components/common/Icons";
import { Input } from "@/components/common/Input";
import { Colors } from "@/theme/colors";
import { Spacing } from "@/theme/spacing";
import { Typography } from "@/theme/typography";

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get("window");

interface LoginScreenProps {
  onForgotPassword?: () => void;
  onLogin?: (email: string, password: string) => void;
}

export function LoginScreen({ onForgotPassword, onLogin }: LoginScreenProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const insets = useSafeAreaInsets();

  const handleLogin = async () => {
    try {
      setLoading(true);
      const user = await AuthService.login(email, password);
    } catch (error) {
      alert(error);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    try {
      if (!email) {
        console.log("Enter email first");
        return;
      }

      await AuthService.forgotPassword(email);
      console.log("Password reset email sent");

      onForgotPassword?.();
    } catch (error) {
      console.log("Forgot password error:", error);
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
                onChangeText={setEmail}
                leftIcon={<UserIcon />}
                keyboardType="email-address"
                autoComplete="email"
              />

              <Input
                placeholder="Password"
                value={password}
                onChangeText={setPassword}
                leftIcon={<LockIcon />}
                secureTextEntry
                showPasswordToggle
                containerStyle={styles.passwordInput}
              />

              <Button
                title="Login"
                onPress={handleLogin}
                icon={<ArrowIcon />}
                iconPosition="left"
                style={styles.loginButton}
              />

              <TouchableOpacity
                onPress={handleForgotPassword}
                style={styles.forgotPasswordButton}
              >
                <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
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
});
