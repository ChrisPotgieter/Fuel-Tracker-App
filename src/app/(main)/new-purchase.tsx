import { router, useNavigation } from 'expo-router';

import { NewPurchaseScreen } from '@/screens/Purchase/NewPurchaseScreen';

export default function NewPurchase() {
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
    <NewPurchaseScreen
      onBack={handleBack}
      onSuccess={handleSuccess}
    />
  );
}
