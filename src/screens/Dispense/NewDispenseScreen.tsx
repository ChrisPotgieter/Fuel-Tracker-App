import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { useLookupStore } from "@/app/services/lookupService";
import { AppHeader } from "@/components/common/AppHeader";
import { Button } from "@/components/common/Button";
import { Dropdown } from "@/components/common/Dropdown";
import {
  DISPATCH_OPTIONS,
  DISPENSED_FROM_OPTIONS,
  DispenseData,
  dispenseService,
  FUEL_OPTIONS,
  PURPOSE_OPTIONS,
} from "@/services/dispenseService";
import { Colors } from "@/theme/colors";
import { BorderRadius, Spacing } from "@/theme/spacing";
import { Typography } from "@/theme/typography";
import { Validators } from "@/utils/validation";

interface FormField {
  value: string;
  error: string;
  touched: boolean;
}

interface FormState {
  companyName: FormField;
  vatNumber: FormField;
  orderNumber: FormField;
  purpose: FormField;
  date: FormField;
  vehicleType: FormField;
  dispenseForm: FormField;
  kmHrReading: FormField;
  storageUnit: FormField;
  fuelType: FormField;
  dispatchTo: FormField;
  openingBalance: FormField;
  vehicleReg: FormField;
  driver: FormField;
  dispense: FormField;
  reason1Area: FormField;
  reason2Description: FormField;
  reason3Produce: FormField;
}

const createInitialField = (value = ""): FormField => ({
  value,
  error: "",
  touched: false,
});

const initialFormState: FormState = {
  companyName: createInitialField(),
  vatNumber: createInitialField(),
  orderNumber: createInitialField(),
  purpose: createInitialField(),
  date: createInitialField(new Date().toISOString().split("T")[0]),
  vehicleType: createInitialField(),
  dispenseForm: createInitialField(),
  kmHrReading: createInitialField(),
  storageUnit: createInitialField(),
  fuelType: createInitialField(),
  dispatchTo: createInitialField(),
  openingBalance: createInitialField(),
  vehicleReg: createInitialField(),
  driver: createInitialField(),
  dispense: createInitialField(),
  reason1Area: createInitialField(),
  reason2Description: createInitialField(),
  reason3Produce: createInitialField(),
};

interface NewDispenseScreenProps {
  onBack?: () => void;
  onSuccess?: (data: DispenseData) => void;
}

export function NewDispenseScreen({
  onBack,
  onSuccess,
}: NewDispenseScreenProps) {
  const [form, setForm] = useState<FormState>(initialFormState);
  const [isSubmitting, setIsSubmitting] = useState(false);

  //Lookups for dropdowns
  const vehicles = useLookupStore((s) => s.vehicles);
  console.log(useLookupStore((s) => s.vehicles));
  const drivers = useLookupStore((s) => s.drivers);
  const storageUnits = useLookupStore((s) => s.storageUnits);

  const areas = useLookupStore((s) => s.areas);
  const workDescriptions = useLookupStore((s) => s.workDescriptions);
  const productTypes = useLookupStore((s) => s.productTypes);

  const updateField = (fieldName: keyof FormState, value: string) => {
    setForm((prev) => ({
      ...prev,
      [fieldName]: {
        ...prev[fieldName],
        value,
        touched: true,
        error: "",
      },
    }));
  };

  const validateField = (fieldName: keyof FormState, value: string): string => {
    switch (fieldName) {
      case "companyName":
        return Validators.required(value, "Company Name").error || "";

      case "vatNumber":
        if (!value) return "";
        return Validators.isValidVAT(value).error || "";

      case "orderNumber":
        return Validators.required(value, "Order Number").error || "";

      case "purpose":
        return Validators.required(value, "Purpose").error || "";

      case "date":
        if (!Validators.required(value, "Date").isValid)
          return "Date is required";
        return Validators.isValidDate(value, "Date").error || "";

      case "vehicleType":
        return Validators.required(value, "Vehicle Type").error || "";

      case "dispenseForm":
        return Validators.required(value, "Dispense Form").error || "";

      case "kmHrReading":
        if (!Validators.required(value, "KM/HR Reading").isValid)
          return "KM/HR Reading is required";
        return Validators.isPositiveNumber(value, "KM/HR Reading").error || "";

      case "storageUnit":
        return Validators.required(value, "Storage Unit").error || "";

      case "fuelType":
        return Validators.required(value, "Fuel Type").error || "";

      case "dispatchTo":
        return Validators.required(value, "Dispatch To").error || "";

      case "openingBalance":
        if (!Validators.required(value, "Opening Balance").isValid)
          return "Opening Balance is required";
        return Validators.isNumber(value, "Opening Balance").error || "";

      case "vehicleReg":
        return Validators.required(value, "Vehicle Reg").error || "";

      case "driver":
        return Validators.required(value, "Driver").error || "";

      case "dispense":
        if (!Validators.required(value, "Dispense").isValid)
          return "Dispense amount is required";
        return Validators.isPositiveNumber(value, "Dispense").error || "";

      case "reason1Area":
        return Validators.required(value, "Reason 1 Area").error || "";

      case "reason2Description":
        return Validators.required(value, "Reason 2 Description").error || "";

      case "reason3Produce":
        return Validators.required(value, "Reason 3 Produce").error || "";

      default:
        return "";
    }
  };

  const handleBlur = (fieldName: keyof FormState) => {
    const error = validateField(fieldName, form[fieldName].value);
    setForm((prev) => ({
      ...prev,
      [fieldName]: {
        ...prev[fieldName],
        error,
        touched: true,
      },
    }));
  };

  const validateAllFields = (): boolean => {
    let isValid = true;
    const newForm = { ...form };

    (Object.keys(form) as (keyof FormState)[]).forEach((fieldName) => {
      const error = validateField(fieldName, form[fieldName].value);
      newForm[fieldName] = {
        ...newForm[fieldName],
        error,
        touched: true,
      };
      if (error) isValid = false;
    });

    setForm(newForm);
    return isValid;
  };

  const calculateClosingBalance = (): number => {
    const opening = parseFloat(form.openingBalance.value) || 0;
    const dispense = parseFloat(form.dispense.value) || 0;
    return opening - dispense;
  };

  const handleSubmit = async () => {
    if (!validateAllFields()) {
      Alert.alert(
        "Validation Error",
        "Please fix the errors in the form before submitting.",
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await dispenseService.saveDispense({
        companyName: form.companyName.value,
        vatNumber: form.vatNumber.value,
        orderNumber: form.orderNumber.value,
        purpose: form.purpose.value,
        date: form.date.value,
        vehicleType: form.vehicleType.value,
        dispenseForm: form.dispenseForm.value,
        kmHrReading: parseFloat(form.kmHrReading.value),
        storageUnit: form.storageUnit.value,
        fuelType: form.fuelType.value,
        dispatchTo: form.dispatchTo.value,
        openingBalance: parseFloat(form.openingBalance.value),
        vehicleReg: form.vehicleReg.value,
        driver: form.driver.value,
        dispense: parseFloat(form.dispense.value),
        reason1Area: form.reason1Area.value,
        reason2Description: form.reason2Description.value,
        reason3Produce: form.reason3Produce.value,
      });

      if (result.success && result.data) {
        Alert.alert("Success", "Dispense has been saved successfully.", [
          {
            text: "OK",
            onPress: () => {
              setForm(initialFormState);
              onSuccess?.(result.data!);
            },
          },
        ]);
      } else {
        Alert.alert(
          "Error",
          result.error || "Failed to save dispense. Please try again.",
        );
      }
    } catch (error) {
      Alert.alert("Error", "An unexpected error occurred. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const closingBalance = calculateClosingBalance();

  return (
    <View style={styles.container}>
      <AppHeader title="New Dispense" showBackButton onBackPress={onBack} />

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Company Details Section */}
          <View style={styles.formCard}>
            <Text style={styles.sectionTitle}>Company Details</Text>

            <FormInput
              label="Company Name"
              value={form.companyName.value}
              onChangeText={(text) => updateField("companyName", text)}
              onBlur={() => handleBlur("companyName")}
              error={form.companyName.touched ? form.companyName.error : ""}
              placeholder="Enter company name"
              icon="business-outline"
            />

            <FormInput
              label="VAT Number"
              value={form.vatNumber.value}
              onChangeText={(text) => updateField("vatNumber", text)}
              onBlur={() => handleBlur("vatNumber")}
              error={form.vatNumber.touched ? form.vatNumber.error : ""}
              placeholder="Enter VAT number"
              icon="document-text-outline"
              keyboardType="numeric"
              optional
            />

            <FormInput
              label="Order Number"
              value={form.orderNumber.value}
              onChangeText={(text) => updateField("orderNumber", text)}
              onBlur={() => handleBlur("orderNumber")}
              error={form.orderNumber.touched ? form.orderNumber.error : ""}
              placeholder="Enter order number"
              icon="receipt-outline"
            />

            <Dropdown
              label="Purpose"
              value={form.purpose.value}
              options={PURPOSE_OPTIONS}
              onSelect={(value) => {
                updateField("purpose", value);
                handleBlur("purpose");
              }}
              error={form.purpose.touched ? form.purpose.error : ""}
              icon="flag-outline"
            />

            <FormInput
              label="Date"
              value={form.date.value}
              onChangeText={(text) => updateField("date", text)}
              onBlur={() => handleBlur("date")}
              error={form.date.touched ? form.date.error : ""}
              placeholder="YYYY-MM-DD"
              icon="calendar-outline"
            />
          </View>

          {/* Vehicle Details Section */}
          <View style={styles.formCard}>
            <Text style={styles.sectionTitle}>Vehicle Details</Text>

            <FormInput
              label="Vehicle Type"
              value={form.vehicleType.value}
              onChangeText={(text) => updateField("vehicleType", text)}
              onBlur={() => handleBlur("vehicleType")}
              error={form.vehicleType.touched ? form.vehicleType.error : ""}
              placeholder="e.g. Truck, Tractor, Bakkie"
              icon="car-outline"
            />

            <Dropdown
              label="Dispense Form"
              value={form.dispenseForm.value}
              options={DISPENSED_FROM_OPTIONS}
              onSelect={(value) => {
                updateField("dispenseForm", value);
                handleBlur("dispenseForm");
              }}
              error={form.dispenseForm.touched ? form.dispenseForm.error : ""}
              icon="document-outline"
            />

            <FormInput
              label="KM/HR Reading"
              value={form.kmHrReading.value}
              onChangeText={(text) => updateField("kmHrReading", text)}
              onBlur={() => handleBlur("kmHrReading")}
              error={form.kmHrReading.touched ? form.kmHrReading.error : ""}
              placeholder="Enter current reading"
              icon="speedometer-outline"
              keyboardType="numeric"
            />

            <Dropdown
              label="Vehicle Reg"
              value={form.vehicleReg.value}
              options={vehicles.map((vehicle) => ({
                label: vehicle.name,
                value: vehicle.id,
              }))}
              onSelect={(value) => {
                updateField("vehicleReg", value);
                handleBlur("vehicleReg");
              }}
              error={form.vehicleReg.touched ? form.vehicleReg.error : ""}
              icon="car-sport-outline"
            />

            <Dropdown
              label="Driver"
              value={form.driver.value}
              options={drivers.map((driver) => ({
                label: driver.name,
                value: driver.id,
              }))}
              onSelect={(value) => {
                updateField("driver", value);
                handleBlur("driver");
              }}
              error={form.driver.touched ? form.driver.error : ""}
              icon="person-outline"
            />
          </View>

          {/* Fuel Details Section */}
          <View style={styles.formCard}>
            <Text style={styles.sectionTitle}>Fuel Details</Text>

            <Dropdown
              label="Storage Unit"
              value={form.storageUnit.value}
              options={storageUnits.map((unit) => ({
                label: unit.name,
                value: unit.id,
              }))}
              onSelect={(value) => {
                updateField("storageUnit", value);
                handleBlur("storageUnit");
              }}
              error={form.storageUnit.touched ? form.storageUnit.error : ""}
              icon="cube-outline"
            />

            <Dropdown
              label="Fuel Type"
              value={form.fuelType.value}
              options={FUEL_OPTIONS}
              onSelect={(value) => {
                updateField("fuelType", value);
                handleBlur("fuelType");
              }}
              error={form.fuelType.touched ? form.fuelType.error : ""}
              icon="flame-outline"
            />

            <Dropdown
              label="Dispatch To"
              value={form.dispatchTo.value}
              options={DISPATCH_OPTIONS}
              onSelect={(value) => {
                updateField("dispatchTo", value);
                handleBlur("dispatchTo");
              }}
              error={form.dispatchTo.touched ? form.dispatchTo.error : ""}
              icon="location-outline"
            />

            <FormInput
              label="Opening Balance (L)"
              value={form.openingBalance.value}
              onChangeText={(text) => updateField("openingBalance", text)}
              onBlur={() => handleBlur("openingBalance")}
              error={
                form.openingBalance.touched ? form.openingBalance.error : ""
              }
              placeholder="Enter opening balance"
              icon="water-outline"
              keyboardType="numeric"
            />

            <FormInput
              label="Dispense (L)"
              value={form.dispense.value}
              onChangeText={(text) => updateField("dispense", text)}
              onBlur={() => handleBlur("dispense")}
              error={form.dispense.touched ? form.dispense.error : ""}
              placeholder="Enter litres to dispense"
              icon="arrow-down-circle-outline"
              keyboardType="numeric"
            />
          </View>

          {/* Reason Section */}
          <View style={styles.formCard}>
            <Text style={styles.sectionTitle}>Reason Details</Text>

            <Dropdown
              label="Reason 1 - Area"
              value={form.reason1Area.value}
              options={areas.map((area) => ({
                label: area.name,
                value: area.id,
              }))}
              onSelect={(value) => {
                updateField("reason1Area", value);
                handleBlur("reason1Area");
              }}
              error={form.reason1Area.touched ? form.reason1Area.error : ""}
              icon="map-outline"
            />

            <Dropdown
              label="Reason 2 - Description"
              value={form.reason2Description.value}
              options={workDescriptions.map((work) => ({
                label: work.name,
                value: work.id,
              }))}
              onSelect={(value) => {
                updateField("reason2Description", value);
                handleBlur("reason2Description");
              }}
              error={
                form.reason2Description.touched
                  ? form.reason2Description.error
                  : ""
              }
              icon="list-outline"
            />

            <Dropdown
              label="Reason 3 - Produce"
              value={form.reason3Produce.value}
              options={productTypes.map((product) => ({
                label: product.name,
                value: product.id,
              }))}
              onSelect={(value) => {
                updateField("reason3Produce", value);
                handleBlur("reason3Produce");
              }}
              error={
                form.reason3Produce.touched ? form.reason3Produce.error : ""
              }
              icon="leaf-outline"
            />
          </View>

          {/* Closing Balance Card */}
          <View style={styles.totalCard}>
            <Text style={styles.totalLabel}>Closing Balance</Text>
            <Text style={styles.totalAmount}>
              {closingBalance.toLocaleString("en-ZA", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 0,
              })}{" "}
              L
            </Text>
          </View>

          {/* Submit Button */}
          <Button
            title={isSubmitting ? "Submitting..." : "Submit Dispense"}
            onPress={handleSubmit}
            disabled={isSubmitting}
            loading={isSubmitting}
            style={styles.submitButton}
          />

          <View style={styles.bottomSpacer} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

interface FormInputProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  onBlur: () => void;
  error?: string;
  placeholder?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  keyboardType?: "default" | "numeric" | "email-address" | "decimal-pad";
  optional?: boolean;
}

function FormInput({
  label,
  value,
  onChangeText,
  onBlur,
  error,
  placeholder,
  icon,
  keyboardType = "default",
  optional = false,
}: FormInputProps) {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={inputStyles.container}>
      <View style={inputStyles.labelRow}>
        <Text style={inputStyles.label}>{label}</Text>
        {optional && <Text style={inputStyles.optional}>(Optional)</Text>}
      </View>
      <View
        style={[
          inputStyles.inputContainer,
          isFocused && inputStyles.inputContainerFocused,
          error && inputStyles.inputContainerError,
        ]}
      >
        {icon && (
          <Ionicons
            name={icon}
            size={20}
            color={
              error
                ? Colors.status.error
                : isFocused
                  ? Colors.primary
                  : Colors.text.light
            }
            style={inputStyles.icon}
          />
        )}
        <TextInput
          style={inputStyles.textInput}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setIsFocused(true)}
          onBlur={() => {
            setIsFocused(false);
            onBlur();
          }}
          placeholder={placeholder}
          placeholderTextColor={Colors.text.light}
          keyboardType={keyboardType}
          autoCapitalize="none"
        />
      </View>
      {error ? (
        <View style={inputStyles.errorContainer}>
          <Ionicons name="alert-circle" size={14} color={Colors.status.error} />
          <Text style={inputStyles.errorText}>{error}</Text>
        </View>
      ) : null}
    </View>
  );
}

const inputStyles = StyleSheet.create({
  container: {
    marginBottom: Spacing.lg,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.xs,
  },
  label: {
    ...Typography.bodySemiBold,
    color: Colors.text.primary,
  },
  optional: {
    ...Typography.caption,
    color: Colors.text.light,
    marginLeft: Spacing.xs,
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
  inputContainerFocused: {
    borderColor: Colors.primary,
    borderWidth: 2,
  },
  inputContainerError: {
    borderColor: Colors.status.error,
  },
  icon: {
    marginRight: Spacing.sm,
  },
  textInput: {
    flex: 1,
    ...Typography.body,
    color: Colors.text.primary,
    paddingVertical: Spacing.md,
    outlineStyle: "none",
  } as any,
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
  },
  formCard: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionTitle: {
    ...Typography.h3,
    color: Colors.text.primary,
    marginBottom: Spacing.xl,
  },
  totalCard: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    alignItems: "center",
  },
  totalLabel: {
    ...Typography.body,
    color: Colors.white,
    opacity: 0.8,
  },
  totalAmount: {
    ...Typography.h1,
    color: Colors.white,
    fontWeight: "700",
    marginTop: Spacing.xs,
  },
  submitButton: {
    marginTop: Spacing.xl,
  },
  bottomSpacer: {
    height: Spacing.huge,
  },
});
