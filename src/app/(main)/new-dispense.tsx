import { router, useNavigation } from 'expo-router';

import { NewDispenseScreen } from '@/screens/Dispense/NewDispenseScreen';

export default function NewDispense() {
  const navigation = useNavigation();

  const handleBack = () => {
    if (navigation.canGoBack()) {
      router.back();
    } else {
      router.replace('/(main)/home');
    }
  };

  const handleSuccess = () => {
    router.replace('/(main)/home');
  };

  return (
    <NewDispenseScreen
      onBack={handleBack}
      onSuccess={handleSuccess}
    />
  );
}
