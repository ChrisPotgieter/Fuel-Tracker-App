import { Ionicons } from "@expo/vector-icons";
import {
  Dimensions,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { userAuthStore } from "@/stores/userAuthStore";
import { Colors } from "@/theme/colors";
import { Spacing } from "@/theme/spacing";
import { Typography } from "@/theme/typography";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const DRAWER_WIDTH = SCREEN_WIDTH * 0.8;

interface MenuItem {
  id: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}

interface DrawerMenuProps {
  visible: boolean;
  onClose: () => void;
  onNavigateHome: () => void;
  onNavigateNewDispense: () => void;
  onNavigateNewPurchase: () => void;
}

export function DrawerMenu({
  visible,
  onClose,
  onNavigateHome,
  onNavigateNewDispense,
  onNavigateNewPurchase,
}: DrawerMenuProps) {
  const insets = useSafeAreaInsets();

  const menuItems: MenuItem[] = [
    {
      id: "home",
      label: "Home",
      icon: "home-outline",
      onPress: () => {
        onClose();
        onNavigateHome();
      },
    },
    {
      id: "new-dispense",
      label: "New Dispense",
      icon: "water-outline",
      onPress: () => {
        onClose();
        onNavigateNewDispense();
      },
    },
    {
      id: "new-purchase",
      label: "New Purchase",
      icon: "cart-outline",
      onPress: () => {
        onClose();
        onNavigateNewPurchase();
      },
    },
    {
      id: "logout",
      label: "Logout",
      icon: "cart-outline",
      onPress: async () => {
        onClose();
        await userAuthStore.getState().logout();
      },
    },
  ];

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        {/* Backdrop */}
        <Pressable style={styles.backdrop} onPress={onClose} />

        {/* Drawer */}
        <View style={[styles.drawer, { paddingTop: insets.top + Spacing.lg }]}>
          {/* Header */}
          <View style={styles.header}>
            <Image
              source={require("@/assets/images/frsm/FRSM_logo.png")}
              style={styles.logo}
              resizeMode="contain"
            />
            <TouchableOpacity
              style={styles.closeButton}
              onPress={onClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close" size={28} color={Colors.text.secondary} />
            </TouchableOpacity>
          </View>

          {/* Divider */}
          <View style={styles.divider} />

          {/* Menu Items */}
          <View style={styles.menuContainer}>
            {menuItems.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.menuItem}
                onPress={item.onPress}
                activeOpacity={0.7}
              >
                <View style={styles.menuIconContainer}>
                  <Ionicons name={item.icon} size={24} color={Colors.primary} />
                </View>
                <Text style={styles.menuLabel}>{item.label}</Text>
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={Colors.text.light}
                />
              </TouchableOpacity>
            ))}
          </View>

          {/* Footer */}
          <View
            style={[
              styles.footer,
              { paddingBottom: insets.bottom + Spacing.lg },
            ]}
          >
            <Text style={styles.footerText}>
              Fuel Rebate Solution Management
            </Text>
            <Text style={styles.versionText}>Version 1.0.0</Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: "row",
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  drawer: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: DRAWER_WIDTH,
    backgroundColor: Colors.white,
    shadowColor: "#000",
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
  },
  logo: {
    width: 120,
    height: 60,
  },
  closeButton: {
    padding: Spacing.xs,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border.light,
    marginHorizontal: Spacing.lg,
  },
  menuContainer: {
    flex: 1,
    paddingTop: Spacing.lg,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg,
  },
  menuIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  menuLabel: {
    ...Typography.bodySemiBold,
    color: Colors.text.primary,
    flex: 1,
  },
  footer: {
    paddingHorizontal: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.border.light,
    paddingTop: Spacing.lg,
  },
  footerText: {
    ...Typography.small,
    color: Colors.text.secondary,
    textAlign: "center",
  },
  versionText: {
    ...Typography.caption,
    color: Colors.text.light,
    textAlign: "center",
    marginTop: Spacing.xs,
  },
});
