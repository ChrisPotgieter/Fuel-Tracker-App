import { Slot, useRouter, useSegments } from "expo-router";
import { useEffect } from "react";

import { userAuthStore } from "@/stores/userAuthStore";

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();
  const initialized = userAuthStore((s) => s.initialized);
  const uid = userAuthStore((s) => s.uid);

  useEffect(() => userAuthStore.getState().init(), []);

  useEffect(() => {
    if (!initialized) return;

    const inAuthGroup = segments[0] === "(auth)";
    if (!uid && !inAuthGroup) {
      router.replace("/(auth)/login");
    } else if (uid && inAuthGroup) {
      router.replace("/(main)/home");
    }
  }, [initialized, uid, segments, router]);

  return <Slot />;
}
