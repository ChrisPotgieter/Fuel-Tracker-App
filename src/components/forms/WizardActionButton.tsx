import { Ionicons } from "@expo/vector-icons";
import { Text, TouchableOpacity, View } from "react-native";

import { Colors } from "@/theme/colors";

import { wizardStyles as styles } from "./wizardScreen.styles";

interface WizardActionButtonProps {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  disabled?: boolean;
  variant?: "next" | "submit";
}

/** Footer action for a wizard step. `submit` uses the secondary colour. */
export function WizardActionButton({
  label,
  icon,
  onPress,
  disabled = false,
  variant = "next",
}: WizardActionButtonProps) {
  const isSubmit = variant === "submit";

  return (
    <TouchableOpacity
      style={[
        isSubmit ? styles.submitButton : styles.nextButton,
        disabled && styles.buttonDisabled,
      ]}
      onPress={onPress}
      disabled={disabled}
    >
      <Text style={isSubmit ? styles.submitButtonText : styles.nextButtonText}>
        {label}
      </Text>
      <View style={styles.buttonIconRight}>
        <Ionicons name={icon} size={22} color={Colors.white} />
      </View>
    </TouchableOpacity>
  );
}
