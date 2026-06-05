import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  Image,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Dimensions,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { EmailIcon, BackArrowIcon } from '@/components/common/Icons';
import { Colors } from '@/theme/colors';
import { Spacing } from '@/theme/spacing';
import { Typography } from '@/theme/typography';

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get('window');

interface ForgotPasswordScreenProps {
  onBack?: () => void;
  onSubmit?: (email: string) => void;
}

export function ForgotPasswordScreen({ onBack, onSubmit }: ForgotPasswordScreenProps) {
  const [email, setEmail] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const insets = useSafeAreaInsets();

  const handleSubmit = () => {
    console.log('Reset password for:', email);
    onSubmit?.(email);
    setIsSubmitted(true);
  };

  const handleBack = () => {
    console.log('Back to login pressed');
    onBack?.();
  };

  return (
    <ImageBackground
      source={require('@/assets/images/frsm/FRSM_LOGIN.png')}
      style={styles.backgroundImage}
      resizeMode="cover"
    >
      <StatusBar style="dark" />
      
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingTop: insets.top + Spacing.xl }
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          bounces={false}
        >
          <View style={styles.content}>
            <View style={styles.logoContainer}>
              <Image
                source={require('@/assets/images/frsm/FRSM_logo.png')}
                style={styles.logo}
                resizeMode="contain"
              />
            </View>

            <View style={styles.headerContainer}>
              <Text style={styles.title}>Forgot Password?</Text>
              <Text style={styles.subtitle}>
                {isSubmitted
                  ? 'Check your email for reset instructions'
                  : 'Enter your email to reset your password'}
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

                  <Button
                    title="Send Reset Link"
                    onPress={handleSubmit}
                    style={styles.submitButton}
                    disabled={!email.trim()}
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

              <TouchableOpacity
                onPress={handleBack}
                style={styles.backButton}
              >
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
    justifyContent: 'center',
    paddingBottom: SCREEN_HEIGHT * 0.15,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: Spacing.huge,
  },
  logo: {
    width: 260,
    height: 180,
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: Spacing.huge,
  },
  title: {
    ...Typography.h2,
    color: Colors.text.primary,
    marginBottom: Spacing.sm,
    fontWeight: '700',
  },
  subtitle: {
    ...Typography.body,
    color: Colors.text.secondary,
    textAlign: 'center',
    paddingHorizontal: Spacing.lg,
  },
  formContainer: {
    width: '100%',
  },
  submitButton: {
    marginTop: Spacing.xxxl,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.xxl,
    padding: Spacing.sm,
  },
  backButtonText: {
    ...Typography.link,
    color: Colors.primary,
    marginLeft: Spacing.sm,
  },
  successContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.xxxl,
  },
  successIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xl,
  },
  checkmark: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmarkShort: {
    position: 'absolute',
    width: 10,
    height: 3,
    backgroundColor: Colors.white,
    borderRadius: 1.5,
    transform: [{ rotate: '45deg' }, { translateX: -6 }, { translateY: 4 }],
  },
  checkmarkLong: {
    position: 'absolute',
    width: 18,
    height: 3,
    backgroundColor: Colors.white,
    borderRadius: 1.5,
    transform: [{ rotate: '-45deg' }, { translateX: 2 }, { translateY: 0 }],
  },
  successText: {
    ...Typography.body,
    color: Colors.text.secondary,
    textAlign: 'center',
    paddingHorizontal: Spacing.lg,
  },
});
