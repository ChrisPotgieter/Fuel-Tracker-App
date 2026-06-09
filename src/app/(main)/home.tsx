import { router } from 'expo-router';

import { HomeScreen } from '@/screens/Home/HomeScreen';

export default function Home() {
  const handleMenuPress = () => {
    console.log('Menu pressed');
  };

  const handleNotificationPress = () => {
    console.log('Notifications pressed');
  };

  return (
    <HomeScreen
      onMenuPress={handleMenuPress}
      onNotificationPress={handleNotificationPress}
    />
  );
}
