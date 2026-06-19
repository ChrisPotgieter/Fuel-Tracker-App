import { StyleSheet, Text, View } from "react-native";

import { Colors } from "@/theme/colors";
import { Spacing } from "@/theme/spacing";
import { Typography } from "@/theme/typography";

interface StepIndicatorProps {
  currentStep: number;
  totalSteps: number;
}

export function StepIndicator({ currentStep, totalSteps }: StepIndicatorProps) {
  return (
    <View style={styles.container}>
      {Array.from({ length: totalSteps }, (_, index) => {
        const stepNumber = index + 1;
        const isActive = stepNumber === currentStep;
        const isCompleted = stepNumber < currentStep;

        return (
          <View key={stepNumber} style={styles.stepWrapper}>
            {index > 0 && (
              <View
                style={[
                  styles.line,
                  (isCompleted || isActive) && styles.lineActive,
                ]}
              />
            )}
            <View
              style={[
                styles.circle,
                isActive && styles.circleActive,
                isCompleted && styles.circleCompleted,
              ]}
            >
              <Text
                style={[
                  styles.stepNumber,
                  (isActive || isCompleted) && styles.stepNumberActive,
                ]}
              >
                {stepNumber}
              </Text>
            </View>
            {index < totalSteps - 1 && (
              <View
                style={[styles.line, isCompleted && styles.lineActive]}
              />
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.xl,
  },
  stepWrapper: {
    flexDirection: "row",
    alignItems: "center",
  },
  circle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.border.default,
    alignItems: "center",
    justifyContent: "center",
  },
  circleActive: {
    backgroundColor: Colors.primary,
  },
  circleCompleted: {
    backgroundColor: Colors.secondary,
  },
  stepNumber: {
    ...Typography.bodySemiBold,
    color: Colors.white,
  },
  stepNumberActive: {
    color: Colors.white,
  },
  line: {
    width: 40,
    height: 2,
    backgroundColor: Colors.border.default,
  },
  lineActive: {
    backgroundColor: Colors.secondary,
  },
});
