import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

import { Colors } from "@/theme/colors";

import { warningListStyles as styles } from "./WarningList.styles";

/** Stack of caution rows used on the dispense quantity step. */
export function WarningList({ warnings }: { warnings: string[] }) {
  if (warnings.length === 0) return null;

  return (
    <View style={styles.container}>
      {warnings.map((warning, index) => (
        <View key={index} style={styles.row}>
          <Ionicons
            name="warning-outline"
            size={16}
            color={Colors.status.error}
          />
          <Text style={styles.text}>{warning}</Text>
        </View>
      ))}
    </View>
  );
}
