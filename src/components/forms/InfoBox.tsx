import { ReactNode } from "react";
import { Text, View } from "react-native";

import { infoBoxStyles as styles } from "./InfoBox.styles";

/** Blue summary box for unit balance, fuel type, and tank details. */
export function InfoBox({ children }: { children: ReactNode }) {
  return <View style={styles.container}>{children}</View>;
}

export function InfoLine({ children }: { children: ReactNode }) {
  return <Text style={styles.text}>{children}</Text>;
}

export function InfoEmphasis({ children }: { children: ReactNode }) {
  return <Text style={styles.bold}>{children}</Text>;
}

export function InfoMuted({
  children,
  spaced = false,
}: {
  children: ReactNode;
  /** Extra bottom margin used by the dispense wizard's muted lines. */
  spaced?: boolean;
}) {
  return (
    <Text style={spaced ? styles.textMutedSpaced : styles.textMuted}>
      {children}
    </Text>
  );
}
