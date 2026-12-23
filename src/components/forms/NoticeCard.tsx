import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

import { Colors } from "@/theme/colors";

import { noticeCardStyles as styles } from "./NoticeCard.styles";

/** Neutral note shown when a wizard step has nothing to fill in. */
export function NoticeCard({ message }: { message: string }) {
  return (
    <View style={styles.infoCard}>
      <Ionicons
        name="information-circle-outline"
        size={24}
        color={Colors.primary}
      />
      <Text style={styles.infoText}>{message}</Text>
    </View>
  );
}
