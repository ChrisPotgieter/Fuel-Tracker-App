import { useState } from 'react';
import { router } from 'expo-router';

import { HomeScreen } from '@/screens/Home/HomeScreen';
import { DrawerMenu } from '@/components/common/DrawerMenu';

export default function Home() {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const handleMenuPress = () => {
    setIsDrawerOpen(true);
  };

  const handleCloseDrawer = () => {
    setIsDrawerOpen(false);
  };

  const handleNavigateHome = () => {
    // Already on home, just close drawer
  };

  const handleNavigateNewDispense = () => {
    router.push('/(main)/new-dispense');
  };

  const handleNavigateNewPurchase = () => {
    router.push('/(main)/new-purchase');
  };

  return (
    <>
      <HomeScreen onMenuPress={handleMenuPress} />
      <DrawerMenu
        visible={isDrawerOpen}
        onClose={handleCloseDrawer}
        onNavigateHome={handleNavigateHome}
        onNavigateNewDispense={handleNavigateNewDispense}
        onNavigateNewPurchase={handleNavigateNewPurchase}
      />
    </>
  );
}
