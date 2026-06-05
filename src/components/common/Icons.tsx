import React from 'react';
import { View, StyleSheet } from 'react-native';

import { Colors } from '@/theme/colors';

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

const styles = StyleSheet.create({
  userContainer: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  userHead: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.text.light,
    marginBottom: 2,
  },
  userBody: {
    width: 14,
    height: 7,
    borderTopLeftRadius: 7,
    borderTopRightRadius: 7,
    backgroundColor: Colors.text.light,
  },

  lockContainer: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  lockTop: {
    width: 10,
    height: 6,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
    borderWidth: 2,
    borderBottomWidth: 0,
    borderColor: Colors.text.light,
    backgroundColor: 'transparent',
  },
  lockBody: {
    width: 14,
    height: 10,
    borderRadius: 2,
    backgroundColor: Colors.text.light,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockHole: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: Colors.white,
  },

  arrowContainer: {
    width: 20,
    height: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowLine: {
    width: 12,
    height: 2,
    backgroundColor: Colors.white,
    borderRadius: 1,
  },
  arrowHead: {
    position: 'absolute',
    right: 2,
    alignItems: 'flex-end',
  },
  arrowTop: {
    width: 6,
    height: 2,
    backgroundColor: Colors.white,
    borderRadius: 1,
    transform: [{ rotate: '45deg' }, { translateX: -2 }, { translateY: 1 }],
  },
  arrowBottom: {
    width: 6,
    height: 2,
    backgroundColor: Colors.white,
    borderRadius: 1,
    transform: [{ rotate: '-45deg' }, { translateX: -2 }, { translateY: -1 }],
  },

  emailContainer: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emailBody: {
    width: 18,
    height: 13,
    borderRadius: 2,
    borderWidth: 2,
    borderColor: Colors.text.light,
    backgroundColor: 'transparent',
    overflow: 'hidden',
    alignItems: 'center',
  },
  emailFlap: {
    width: 14,
    height: 14,
    borderWidth: 2,
    borderColor: Colors.text.light,
    backgroundColor: 'transparent',
    transform: [{ rotate: '45deg' }, { translateY: -9 }],
  },

  backArrowContainer: {
    width: 20,
    height: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrowLine: {
    width: 12,
    height: 2,
    backgroundColor: Colors.primary,
    borderRadius: 1,
  },
  backArrowHead: {
    position: 'absolute',
    left: 2,
    alignItems: 'flex-start',
  },
  backArrowTop: {
    width: 6,
    height: 2,
    backgroundColor: Colors.primary,
    borderRadius: 1,
    transform: [{ rotate: '-45deg' }, { translateX: 2 }, { translateY: 1 }],
  },
  backArrowBottom: {
    width: 6,
    height: 2,
    backgroundColor: Colors.primary,
    borderRadius: 1,
    transform: [{ rotate: '45deg' }, { translateX: 2 }, { translateY: -1 }],
  },

  sendContainer: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendArrow: {
    width: 0,
    height: 0,
    borderLeftWidth: 10,
    borderRightWidth: 0,
    borderTopWidth: 6,
    borderBottomWidth: 6,
    borderLeftColor: Colors.white,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderRightColor: 'transparent',
    transform: [{ rotate: '0deg' }],
  },
  sendLine: {
    position: 'absolute',
    width: 8,
    height: 2,
    backgroundColor: Colors.white,
    borderRadius: 1,
    left: 2,
  },
});
