import { LoginScreen } from "@/screens/Auth/LoginScreen";

import { router } from "expo-router";
import { useState } from "react";
import AuthService from "../services/authService";

export default function Login() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (email: string, password: string) => {
    setError(null);
    setLoading(true);
    try {
      await AuthService.login(email, password);

      router.replace("/(main)/home");
    } catch (err: any) {
      setError(err); // handleError returns a string
    } finally {
      setLoading(false);
    }
  };

  return (
    <LoginScreen
      onForgotPassword={() => router.push("/(auth)/forgot-password")}
      onLogin={handleLogin}
      error={error}
      loading={loading}
    />
  );
}
