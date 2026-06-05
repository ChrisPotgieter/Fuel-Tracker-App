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
import { UserIcon, LockIcon, ArrowIcon } from '@/components/common/Icons';
import { Colors } from '@/theme/colors';
import { Spacing } from '@/theme/spacing';
import { Typography } from '@/theme/typography';

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get('window');

interface LoginScreenProps {
  onForgotPassword?: () => void;
  onLogin?: (email: string, password: string) => void;
}

export function LoginScreen({ onForgotPassword, onLogin }: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const insets = useSafeAreaInsets();

  const handleLogin = () => {
    console.log('Login pressed', { email, password });
    onLogin?.(email, password);
  };

  const handleForgotPassword = () => {
    console.log('Forgot password pressed');
    onForgotPassword?.();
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
    marginBottom: Spacing.xs,
    fontWeight: '700',
  },
  subtitle: {
    ...Typography.body,
    color: Colors.text.secondary,
  },
  formContainer: {
    width: '100%',
  },
  passwordInput: {
    marginTop: Spacing.xl,
  },
  loginButton: {
    marginTop: Spacing.xxxl,
  },
  forgotPasswordButton: {
    alignSelf: 'center',
    marginTop: Spacing.xxl,
    padding: Spacing.sm,
  },
  forgotPasswordText: {
    ...Typography.link,
    color: Colors.primary,
  },
});
