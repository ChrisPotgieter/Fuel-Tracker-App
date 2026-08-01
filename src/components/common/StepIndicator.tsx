import { StyleSheet, Text, View } from "react-native";

import { Colors } from "@/theme/colors";
import { Spacing } from "@/theme/spacing";
import { Typography } from "@/theme/typography";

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

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.xl,
  },
  // Each group = one circle + the line that follows it (except the last).
  // No group-level flex:1, so the circle is never isolated from its line.
  stepGroup: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  circle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#E0E0E0",
    alignItems: "center",
    justifyContent: "center",
  },
  circleActive: {
    backgroundColor: Colors.primary,
  },
  stepNumber: {
    ...Typography.bodySemiBold,
    color: "#9E9E9E",
    fontSize: 18,
  },
  stepNumberActive: {
    color: Colors.white,
  },
  line: {
    flex: 1,
    height: 2,
    backgroundColor: "#E0E0E0",
    marginHorizontal: Spacing.xs,
  },
  lineActive: {
    backgroundColor: Colors.primary,
  },
});
