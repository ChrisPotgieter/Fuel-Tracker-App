import { router } from "expo-router";

import { ForgotPasswordScreen } from "@/screens/Auth/ForgotPasswordScreen";
import { AuthService } from "@/services";

export default function ForgotPassword() {
  return (
    <ForgotPasswordScreen
      onBack={() => router.back()}
      onSubmit={(email) => AuthService.forgotPassword(email)}
    />
  );
}
