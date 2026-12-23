import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

import { Colors } from "@/theme/colors";

import { warningBannerStyles as styles } from "./WarningBanner.styles";

/** Single-line caution used when a purchase would overflow the tank. */
export function WarningBanner({ message }: { message: string }) {
  if (!message) return null;

  return (
    <View style={styles.container}>
      <Ionicons name="warning-outline" size={16} color={Colors.status.error} />
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}
