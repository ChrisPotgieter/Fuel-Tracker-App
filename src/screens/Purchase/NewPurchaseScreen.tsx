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
  TouchableOpacity,
  View,
} from "react-native";

import { useLookupStore } from "@/app/services/lookupService";
import { Dropdown } from "@/components/common/Dropdown";
import { StepIndicator } from "@/components/common/StepIndicator";
import { SuccessModal } from "@/components/common/SuccessModal";
import { WizardHeader } from "@/components/common/WizardHeader";
import { purchaseService, PurchaseData } from "@/services/purchaseService";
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
  company: FormField;
  vatNumber: FormField;
  orderNumber: FormField;
  date: FormField;
  unit: FormField;
  fuelType: FormField;
  litres: FormField;
  pricePerLitre: FormField;
  invoiceNumber: FormField;
  notes: FormField;
}

const createInitialField = (value = ""): FormField => ({
  value,
  error: "",
  touched: false,
});

const initialFormState: FormState = {
  company: createInitialField(),
  vatNumber: createInitialField(),
  orderNumber: createInitialField(),
  date: createInitialField(new Date().toISOString().split("T")[0]),
  unit: createInitialField(),
  fuelType: createInitialField(),
  litres: createInitialField(),
  pricePerLitre: createInitialField(),
  invoiceNumber: createInitialField(),
  notes: createInitialField(),
};

interface NewPurchaseScreenProps {
  onBack?: () => void;
  onSuccess?: (data: PurchaseData) => void;
}

const STEP_TITLES = [
  "Supplier Details",
  "Unit Selection",
  "Purchase Details",
  "Confirm Purchase",
];

const FUEL_OPTIONS = [
  { label: "Select Fuel Type", value: "" },
  { label: "Diesel", value: "diesel" },
  { label: "Petrol", value: "petrol" },
];

export function NewPurchaseScreen({ onBack, onSuccess }: NewPurchaseScreenProps) {
  const [form, setForm] = useState<FormState>(initialFormState);
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [savedData, setSavedData] = useState<PurchaseData | null>(null);

  const storageUnits = useLookupStore((s) => s.storageUnits);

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
      case "company":
        return Validators.required(value, "Company").error || "";
      case "vatNumber":
        if (!value) return "";
        return Validators.isValidVAT(value).error || "";
      case "orderNumber":
        return Validators.required(value, "Order Number").error || "";
      case "unit":
        return Validators.required(value, "Unit").error || "";
      case "fuelType":
        return Validators.required(value, "Fuel Type").error || "";
      case "litres":
        if (!Validators.required(value, "Litres").isValid)
          return "Litres is required";
        return Validators.isPositiveNumber(value, "Litres").error || "";
      case "pricePerLitre":
        if (!Validators.required(value, "Price per Litre").isValid)
          return "Price per Litre is required";
        return Validators.isPositiveNumber(value, "Price per Litre").error || "";
      case "invoiceNumber":
        return Validators.required(value, "Invoice Number").error || "";
      case "date":
        if (!Validators.required(value, "Date").isValid)
          return "Date is required";
        return Validators.isValidDate(value, "Date").error || "";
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

  const validateCurrentStep = (): boolean => {
    let fieldsToValidate: (keyof FormState)[] = [];

    switch (currentStep) {
      case 1:
        fieldsToValidate = ["company", "orderNumber"];
        break;
      case 2:
        fieldsToValidate = ["unit", "fuelType"];
        break;
      case 3:
        fieldsToValidate = ["litres", "pricePerLitre", "invoiceNumber"];
        break;
      case 4:
        fieldsToValidate = ["date"];
        break;
    }

    let isValid = true;
    const newForm = { ...form };

    fieldsToValidate.forEach((fieldName) => {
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

  const handleNext = () => {
    if (validateCurrentStep()) {
      if (currentStep < 4) {
        setCurrentStep(currentStep + 1);
      }
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    } else {
      onBack?.();
    }
  };

  const handleSubmit = async () => {
    if (!validateCurrentStep()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await purchaseService.savePurchase({
        company: form.company.value,
        vatNumber: form.vatNumber.value,
        orderNumber: form.orderNumber.value,
        date: form.date.value,
        unit: form.unit.value,
        openingBalance: 0,
        litres: parseFloat(form.litres.value),
        pricePerLitre: parseFloat(form.pricePerLitre.value),
        invoiceNumber: form.invoiceNumber.value,
      });

      if (result.success && result.data) {
        setSavedData(result.data);
        setShowSuccessModal(true);
      } else {
        Alert.alert("Error", result.error || "Failed to save purchase.");
      }
    } catch (error) {
      Alert.alert("Error", "An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSuccessModalDone = () => {
    setShowSuccessModal(false);
    setForm(initialFormState);
    setCurrentStep(1);
    if (savedData) {
      onSuccess?.(savedData);
    }
    setSavedData(null);
  };

  const renderStep1 = () => (
    <View style={styles.stepContent}>
      <FormInput
        label="Company Name"
        value={form.company.value}
        onChangeText={(text) => updateField("company", text)}
        onBlur={() => handleBlur("company")}
        error={form.company.touched ? form.company.error : ""}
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
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContent}>
      <Dropdown
        label="Select Unit"
        value={form.unit.value}
        options={storageUnits.map((unit) => ({
          label: unit.name,
          value: unit.id,
        }))}
        onSelect={(value) => {
          updateField("unit", value);
          handleBlur("unit");
        }}
        error={form.unit.touched ? form.unit.error : ""}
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
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContent}>
      <FormInput
        label="Litres Purchased"
        value={form.litres.value}
        onChangeText={(text) => updateField("litres", text)}
        onBlur={() => handleBlur("litres")}
        error={form.litres.touched ? form.litres.error : ""}
        placeholder="Enter litres"
        icon="water-outline"
        keyboardType="numeric"
      />

      <FormInput
        label="Price per Litre (R)"
        value={form.pricePerLitre.value}
        onChangeText={(text) => updateField("pricePerLitre", text)}
        onBlur={() => handleBlur("pricePerLitre")}
        error={form.pricePerLitre.touched ? form.pricePerLitre.error : ""}
        placeholder="Enter price per litre"
        icon="pricetag-outline"
        keyboardType="numeric"
      />

      <FormInput
        label="Invoice Number"
        value={form.invoiceNumber.value}
        onChangeText={(text) => updateField("invoiceNumber", text)}
        onBlur={() => handleBlur("invoiceNumber")}
        error={form.invoiceNumber.touched ? form.invoiceNumber.error : ""}
        placeholder="Enter invoice number"
        icon="document-outline"
      />
    </View>
  );

  const renderStep4 = () => (
    <View style={styles.stepContent}>
      <FormInput
        label="Date"
        value={form.date.value}
        onChangeText={(text) => updateField("date", text)}
        onBlur={() => handleBlur("date")}
        error={form.date.touched ? form.date.error : ""}
        placeholder="YYYY-MM-DD"
        icon="calendar-outline"
      />

      <FormInput
        label="Notes"
        value={form.notes.value}
        onChangeText={(text) => updateField("notes", text)}
        onBlur={() => {}}
        error=""
        placeholder="Enter any notes (optional)"
        icon="create-outline"
        optional
        multiline
      />
    </View>
  );

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1:
        return renderStep1();
      case 2:
        return renderStep2();
      case 3:
        return renderStep3();
      case 4:
        return renderStep4();
      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      <WizardHeader title={STEP_TITLES[currentStep - 1]} onBack={handleBack} />
      <StepIndicator currentStep={currentStep} totalSteps={4} />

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
          {renderCurrentStep()}
        </ScrollView>

        <View style={styles.buttonContainer}>
          {currentStep < 4 ? (
            <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
              <Text style={styles.nextButtonText}>Next</Text>
              <View style={styles.buttonIconRight}>
                <Ionicons name="arrow-forward" size={22} color={Colors.white} />
              </View>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.submitButton, isSubmitting && styles.buttonDisabled]}
              onPress={handleSubmit}
              disabled={isSubmitting}
            >
              <Text style={styles.submitButtonText}>
                {isSubmitting ? "Submitting..." : "Submit Purchase"}
              </Text>
              <View style={styles.buttonIconRight}>
                <Ionicons name="send" size={22} color={Colors.white} />
              </View>
            </TouchableOpacity>
          )}
        </View>
      </KeyboardAvoidingView>

      <SuccessModal
        visible={showSuccessModal}
        title="Purchase submitted successfully!"
        message="Your fuel purchase has been recorded."
        buttonText="Done"
        onDone={handleSuccessModalDone}
      />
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
  multiline?: boolean;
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
  multiline = false,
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
          multiline && inputStyles.inputContainerMultiline,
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
          style={[inputStyles.textInput, multiline && inputStyles.textInputMultiline]}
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
          multiline={multiline}
          numberOfLines={multiline ? 3 : 1}
          textAlignVertical={multiline ? "top" : "center"}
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
  inputContainerMultiline: {
    alignItems: "flex-start",
    minHeight: 100,
    paddingVertical: Spacing.sm,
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
  textInputMultiline: {
    paddingTop: Spacing.xs,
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
    paddingBottom: Spacing.huge,
  },
  stepContent: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  buttonContainer: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xl,
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderTopColor: Colors.border.light,
  },
  nextButton: {
    backgroundColor: Colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.lg,
    minHeight: 58,
    position: "relative",
  },
  nextButtonText: {
    ...Typography.button,
    color: Colors.white,
    fontSize: 18,
    fontWeight: "600",
  },
  submitButton: {
    backgroundColor: Colors.secondary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.lg,
    minHeight: 58,
    position: "relative",
  },
  submitButtonText: {
    ...Typography.button,
    color: Colors.white,
    fontSize: 18,
    fontWeight: "600",
  },
  buttonIconRight: {
    position: "absolute",
    right: Spacing.xl,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
