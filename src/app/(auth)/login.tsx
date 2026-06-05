import { router } from 'expo-router';

import { LoginScreen } from '@/screens/Auth/LoginScreen';

export default function Login() {
  const handleForgotPassword = () => {
    router.push('/(auth)/forgot-password');
  };

  return <LoginScreen onForgotPassword={handleForgotPassword} />;
}
