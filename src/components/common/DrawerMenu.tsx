import { Ionicons } from "@expo/vector-icons";
import { Image, Modal, Pressable, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { userAuthStore } from "@/stores/userAuthStore";
import { Colors } from "@/theme/colors";
import { Spacing } from "@/theme/spacing";

import { styles } from "./DrawerMenu.styles";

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
      icon: "exit-outline",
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
            <Text style={styles.versionText}>Version 1.0.3</Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}
