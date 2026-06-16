import { userAuthStore } from "@/stores/userAuthStore";
import { Stack, useRouter, useSegments } from "expo-router";
import { useEffect } from "react";

export default function AuthGuardLayout() {
  const router = useRouter();
  const segments = useSegments();

  const initialized = userAuthStore((s) => s.initialized);
  const uid = userAuthStore((s) => s.uid);

  useEffect(() => {
    if (!initialized) return;

    const inAuthGroup = segments?.[0] === "(auth)";

    if (!uid && !inAuthGroup) {
      router.replace("/(auth)/login");
    }

    if (uid && inAuthGroup) {
      router.replace("/(main)/home");
    }
  }, [initialized, uid, segments, router]);

  return <Stack />;
}
