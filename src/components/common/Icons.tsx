import React from 'react';
import { View } from 'react-native';

import { Colors } from '@/theme/colors';
import { styles } from "./Icons.styles";

export function UserIcon() {
  return (
    <View style={styles.userContainer}>
      <View style={styles.userHead} />
      <View style={styles.userBody} />
    </View>
  );
}

export function LockIcon() {
  return (
    <View style={styles.lockContainer}>
      <View style={styles.lockTop} />
      <View style={styles.lockBody}>
        <View style={styles.lockHole} />
      </View>
    </View>
  );
}

export function ArrowIcon({ color = Colors.white }: { color?: string }) {
  return (
    <View style={styles.arrowContainer}>
      <View style={[styles.arrowLine, { backgroundColor: color }]} />
      <View style={styles.arrowHead}>
        <View style={[styles.arrowTop, { backgroundColor: color }]} />
        <View style={[styles.arrowBottom, { backgroundColor: color }]} />
      </View>
    </View>
  );
}

export function EmailIcon() {
  return (
    <View style={styles.emailContainer}>
      <View style={styles.emailBody}>
        <View style={styles.emailFlap} />
      </View>
    </View>
  );
}

export function BackArrowIcon({ color = Colors.primary }: { color?: string }) {
  return (
    <View style={styles.backArrowContainer}>
      <View style={styles.backArrowHead}>
        <View style={[styles.backArrowTop, { backgroundColor: color }]} />
        <View style={[styles.backArrowBottom, { backgroundColor: color }]} />
      </View>
      <View style={[styles.backArrowLine, { backgroundColor: color }]} />
    </View>
  );
}

export function SendIcon() {
  return (
    <View style={styles.sendContainer}>
      <View style={styles.sendArrow} />
      <View style={styles.sendLine} />
    </View>
  );
}
