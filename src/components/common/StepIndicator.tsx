import { Text, View } from "react-native";

import { styles } from "./StepIndicator.styles";

interface StepIndicatorProps {
  currentStep: number;
  totalSteps: number;
}

export function StepIndicator({ currentStep, totalSteps }: StepIndicatorProps) {
  const steps = Array.from({ length: totalSteps }, (_, i) => i + 1);

  return (
    <View style={styles.container}>
      {steps.map((stepNumber, index) => {
        const isReached = stepNumber <= currentStep;
        // Line sits between this circle and the next — active only if
        // the *next* step has also been reached.
        const isLineActive = stepNumber < currentStep;
        const isLast = index === steps.length - 1;

        return (
          <View key={stepNumber} style={styles.stepGroup}>
            <View style={[styles.circle, isReached && styles.circleActive]}>
              <Text
                style={[
                  styles.stepNumber,
                  isReached && styles.stepNumberActive,
                ]}
              >
                {stepNumber}
              </Text>
            </View>
            {!isLast && (
              <View style={[styles.line, isLineActive && styles.lineActive]} />
            )}
          </View>
        );
      })}
    </View>
  );
}
