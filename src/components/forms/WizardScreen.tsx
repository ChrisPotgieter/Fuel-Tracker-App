import { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

import { StepIndicator } from "@/components/common/StepIndicator";
import { WizardHeader } from "@/components/common/WizardHeader";

import { wizardStyles as styles } from "./wizardScreen.styles";

interface WizardScreenProps {
  title: string;
  currentStep: number;
  totalSteps: number;
  onBack: () => void;
  children: ReactNode;
  footer: ReactNode;
  overlay?: ReactNode;
}

/**
 * Shared chrome for the multi-step purchase and dispense flows:
 * header, step indicator, scrolling body, and a pinned footer.
 */
export function WizardScreen({
  title,
  currentStep,
  totalSteps,
  onBack,
  children,
  footer,
  overlay,
}: WizardScreenProps) {
  return (
    <View style={styles.container}>
      <WizardHeader title={title} onBack={onBack} />
      <StepIndicator currentStep={currentStep} totalSteps={totalSteps} />

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>

        <View style={styles.buttonContainer}>{footer}</View>
      </KeyboardAvoidingView>

      {overlay}
    </View>
  );
}
