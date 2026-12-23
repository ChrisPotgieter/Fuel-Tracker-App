import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Image, ImageBackground, KeyboardAvoidingView, Platform, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/common/Button";
import { BackArrowIcon, EmailIcon } from "@/components/common/Icons";
import { Input } from "@/components/common/Input";

import { Spacing } from "@/theme/spacing";

import { styles } from "./ForgotPasswordScreen.styles";

interface ForgotPasswordScreenProps {
  onBack?: () => void;
  /** Sends the reset email. Reject with a readable message to show it on screen. */
  onSubmit?: (email: string) => Promise<unknown>;
}

export function ForgotPasswordScreen({
  onBack,
  onSubmit,
}: ForgotPasswordScreenProps) {
  const [email, setEmail] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const insets = useSafeAreaInsets();

  const handleSubmit = async () => {
    setError(null);
    setIsSending(true);
    try {
      await onSubmit?.(email.trim());
      setIsSubmitted(true);
    } catch (err) {
      setError(typeof err === "string" ? err : "Could not send the reset link.");
    } finally {
      setIsSending(false);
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
              <Text style={styles.title}>Forgot Password?</Text>
              <Text style={styles.subtitle}>
                {isSubmitted
                  ? "Check your email for reset instructions"
                  : "Enter your email to reset your password"}
              </Text>
            </View>

            <View style={styles.formContainer}>
              {!isSubmitted ? (
                <>
                  <Input
                    placeholder="Email Address"
                    value={email}
                    onChangeText={setEmail}
                    leftIcon={<EmailIcon />}
                    keyboardType="email-address"
                    autoComplete="email"
                    autoCapitalize="none"
                  />

                  {error ? <Text style={styles.errorText}>{error}</Text> : null}

                  <Button
                    title="Send Reset Link"
                    onPress={handleSubmit}
                    style={styles.submitButton}
                    disabled={!email.trim()}
                    loading={isSending}
                  />
                </>
              ) : (
                <View style={styles.successContainer}>
                  <View style={styles.successIcon}>
                    <View style={styles.checkmark}>
                      <View style={styles.checkmarkShort} />
                      <View style={styles.checkmarkLong} />
                    </View>
                  </View>
                  <Text style={styles.successText}>
                    We've sent a password reset link to your email address.
                  </Text>
                </View>
              )}

              <TouchableOpacity onPress={onBack} style={styles.backButton}>
                <BackArrowIcon />
                <Text style={styles.backButtonText}>Back to Login</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}
