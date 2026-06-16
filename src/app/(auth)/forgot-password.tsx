import { router } from "expo-router";

import { ForgotPasswordScreen } from "@/screens/Auth/ForgotPasswordScreen";
import AuthService from "../services/authService";

export default function ForgotPassword() {
  const handleBack = () => {
    router.back();
  };

  const handleSubmit = (email: string) => {
    return AuthService.forgotPassword(email);
  };

  return <ForgotPasswordScreen onBack={handleBack} onSubmit={handleSubmit} />;
}
