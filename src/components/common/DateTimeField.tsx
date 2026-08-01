// components/common/DateTimeField.tsx
import { Colors } from "@/theme/colors";
import { BorderRadius, Spacing } from "@/theme/spacing";
import { Typography } from "@/theme/typography";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useState } from "react";
import {
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

interface DateTimeFieldProps {
  label: string;
  mode: "date" | "time";
  value: Date;
  onChange: (date: Date) => void;
  error?: string;
  icon?: keyof typeof Ionicons.glyphMap;
}

const formatDate = (d: Date) =>
  d.toLocaleDateString("en-ZA", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

const formatTime = (d: Date) =>
  d.toLocaleTimeString("en-ZA", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

export function DateTimeField({
  label,
  mode,
  value,
  onChange,
  error,
  icon,
}: DateTimeFieldProps) {
  const [show, setShow] = useState(false);

  const handleChange = (event: any, selected?: Date) => {
    // Android closes the native picker itself after a tap; iOS keeps it
    // open in a spinner/inline view until the user dismisses it, so only
    // auto-hide on Android.
    if (Platform.OS === "android") {
      setShow(false);
    }
    if (event.type === "dismissed") return;
    if (selected) {
      onChange(selected);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>

      <TouchableOpacity
        style={[styles.inputContainer, error && styles.inputContainerError]}
        onPress={() => setShow(true)}
        activeOpacity={0.7}
      >
        {icon && (
          <Ionicons
            name={icon}
            size={20}
            color={Colors.text.light}
            style={styles.icon}
          />
        )}
        <Text style={styles.valueText}>
          {mode === "date" ? formatDate(value) : formatTime(value)}
        </Text>
      </TouchableOpacity>

      {error ? (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={14} color={Colors.status.error} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {show && (
        <DateTimePicker
          value={value}
          mode={mode}
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onChange={handleChange}
          is24Hour
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.lg,
  },
  label: {
    ...Typography.bodySemiBold,
    color: Colors.text.primary,
    marginBottom: Spacing.xs,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border.default,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md,
    minHeight: 52,
  },
  inputContainerError: {
    borderColor: Colors.status.error,
  },
  icon: {
    marginRight: Spacing.sm,
  },
  valueText: {
    ...Typography.body,
    color: Colors.text.primary,
  },
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.xs,
    paddingHorizontal: Spacing.xs,
  },
  errorText: {
    ...Typography.caption,
    color: Colors.status.error,
    marginLeft: Spacing.xs,
  },
});
