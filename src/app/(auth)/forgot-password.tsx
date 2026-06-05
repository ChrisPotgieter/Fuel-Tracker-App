import { router } from 'expo-router';

import { ForgotPasswordScreen } from '@/screens/Auth/ForgotPasswordScreen';

export default function ForgotPassword() {
  const handleBack = () => {
    router.back();
  };

  const handleSubmit = (email: string) => {
    console.log('Password reset requested for:', email);
  };

  return (
    <ForgotPasswordScreen
      onBack={handleBack}
      onSubmit={handleSubmit}
    />
  );
}
