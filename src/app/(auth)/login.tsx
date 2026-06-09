import { router } from 'expo-router';

import { LoginScreen } from '@/screens/Auth/LoginScreen';

export default function Login() {
  const handleForgotPassword = () => {
    router.push('/(auth)/forgot-password');
  };

  const handleLogin = (email: string, password: string) => {
    console.log('Login attempt:', { email, password });
    router.replace('/(main)/home');
  };

  return (
    <LoginScreen 
      onForgotPassword={handleForgotPassword}
      onLogin={handleLogin}
    />
  );
}
