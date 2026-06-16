import { Slot } from "expo-router";
import { useEffect } from "react";
import { userAuthStore } from "../stores/userAuthStore";

export default function RootLayout() {
  useEffect(() => {
    const unsubscribe = userAuthStore.getState().init();

    return unsubscribe;
  }, []);
  return <Slot />;
}
