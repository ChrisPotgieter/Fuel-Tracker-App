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
  dispenseFrom: FormField;
  kmHrReading: FormField;
  storageUnit: FormField;
  transferUnitFrom: FormField;
  transferUnitTo: FormField;
  fuelType: FormField;
  dispatchTo: FormField;
  openingBalance: FormField;
  vehicleReg: FormField;
  driver: FormField;
  dispense: FormField;
  reason1Area: FormField;
  reason2Description: FormField;
  reason3Produce: FormField;
  notes: FormField;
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
  dispenseFrom: createInitialField(),
  kmHrReading: createInitialField(),
  storageUnit: createInitialField(),
  transferUnitFrom: createInitialField(),
  transferUnitTo: createInitialField(),
  fuelType: createInitialField(),
  dispatchTo: createInitialField(),
  openingBalance: createInitialField(),
  vehicleReg: createInitialField(),
  driver: createInitialField(),
  dispense: createInitialField(),
  reason1Area: createInitialField(),
  reason2Description: createInitialField(),
  reason3Produce: createInitialField(),
  notes: createInitialField(),
};

interface NewDispenseScreenProps {
  onBack?: () => void;
  onSuccess?: (data: DispenseData) => void;
}

const STEP_TITLES = [
  "Fuel Source",
  "Vehicle Details",
  "Work Information",
  "Dispense Details",
];

export function NewDispenseScreen({
  onBack,
  onSuccess,
}: NewDispenseScreenProps) {
  const [form, setForm] = useState<FormState>(initialFormState);
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [savedData, setSavedData] = useState<DispenseData | null>(null);

  const vehicles = useLookupStore((s) => s.vehicles);
  const drivers = useLookupStore((s) => s.drivers);
  const storageUnits = useLookupStore((s) => s.storageUnits);
  const transferUnits = useLookupStore((s) => s.transferUnits);
  const areas = useLookupStore((s) => s.areas);
  const workDescriptions = useLookupStore((s) => s.workDescriptions);
  const productTypes = useLookupStore((s) => s.productTypes);

  const isDispenseFromStorage = form.dispenseFrom.value === "storage_unit";
  const isDispenseFromTransfer = form.dispenseFrom.value === "transfer_unit";
  const isDispatchToTransferUnit = form.dispatchTo.value === "transfer_unit";
  const isDispatchToUsageVehicle = form.dispatchTo.value === "usage_vehicle";
  const showVehicleFields = isDispenseFromStorage && isDispatchToUsageVehicle;
  const showTransferUnitTo = isDispenseFromStorage && isDispatchToTransferUnit;

  const updateField = (fieldName: keyof FormState, value: string) => {
    setForm((prev) => {
      const newForm = {
        ...prev,
        [fieldName]: {
          ...prev[fieldName],
          value,
          touched: true,
          error: "",
        },
      };

      if (fieldName === "dispenseFrom") {
        newForm.storageUnit = createInitialField();
        newForm.transferUnitFrom = createInitialField();
        newForm.transferUnitTo = createInitialField();
        newForm.kmHrReading = createInitialField();
        newForm.vehicleReg = createInitialField();
        newForm.driver = createInitialField();
      }

      if (fieldName === "dispatchTo") {
        newForm.kmHrReading = createInitialField();
        newForm.vehicleReg = createInitialField();
        newForm.driver = createInitialField();
        newForm.transferUnitTo = createInitialField();
      }

      return newForm;
    });
  };

  const validateField = (fieldName: keyof FormState, value: string): string => {
    switch (fieldName) {
      case "dispenseFrom":
        return Validators.required(value, "Dispense From").error || "";
      case "storageUnit":
        if (!isDispenseFromStorage) return "";
        return Validators.required(value, "Storage Unit").error || "";
      case "transferUnitFrom":
        if (!isDispenseFromTransfer) return "";
        return Validators.required(value, "Transfer Unit From").error || "";
      case "transferUnitTo":
        if (!isDispenseFromTransfer && !showTransferUnitTo) return "";
        return Validators.required(value, "Transfer Unit To").error || "";
      case "fuelType":
        return Validators.required(value, "Fuel Type").error || "";
      case "dispatchTo":
        return Validators.required(value, "Dispatch To").error || "";
      case "vehicleReg":
        if (!showVehicleFields) return "";
        return Validators.required(value, "Vehicle").error || "";
      case "kmHrReading":
        if (!showVehicleFields) return "";
        if (!Validators.required(value, "KM/HR Reading").isValid)
          return "KM/HR Reading is required";
        return Validators.isPositiveNumber(value, "KM/HR Reading").error || "";
      case "driver":
        if (!showVehicleFields) return "";
        return Validators.required(value, "Driver").error || "";
      case "reason1Area":
        return Validators.required(value, "Farm Area").error || "";
      case "reason2Description":
        return Validators.required(value, "Work Description").error || "";
      case "reason3Produce":
        return Validators.required(value, "Crop").error || "";
      case "dispense":
        if (!Validators.required(value, "Liters").isValid)
          return "Liters is required";
        return Validators.isPositiveNumber(value, "Liters").error || "";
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
        fieldsToValidate = ["dispenseFrom", "fuelType", "dispatchTo"];
        if (isDispenseFromStorage) fieldsToValidate.push("storageUnit");
        if (isDispenseFromTransfer) {
          fieldsToValidate.push("transferUnitFrom", "transferUnitTo");
        }
        if (showTransferUnitTo) fieldsToValidate.push("transferUnitTo");
        break;
      case 2:
        if (showVehicleFields) {
          fieldsToValidate = ["vehicleReg", "kmHrReading", "driver"];
        }
        break;
      case 3:
        fieldsToValidate = ["reason1Area", "reason2Description", "reason3Produce"];
        break;
      case 4:
        fieldsToValidate = ["dispense", "date"];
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
      const result = await dispenseService.saveDispense({
        companyName: form.companyName.value,
        vatNumber: form.vatNumber.value,
        orderNumber: form.orderNumber.value,
        purpose: form.purpose.value,
        date: form.date.value,
        vehicleType: form.vehicleType.value,
        dispenseFrom: form.dispenseFrom.value,
        kmHrReading: showVehicleFields ? parseFloat(form.kmHrReading.value) : undefined,
        storageUnit: isDispenseFromStorage ? form.storageUnit.value : undefined,
        transferUnitFrom: isDispenseFromTransfer ? form.transferUnitFrom.value : undefined,
        transferUnitTo: (isDispenseFromTransfer || showTransferUnitTo) ? form.transferUnitTo.value : undefined,
        fuelType: form.fuelType.value,
        dispatchTo: form.dispatchTo.value,
        openingBalance: parseFloat(form.openingBalance.value) || 0,
        vehicleReg: showVehicleFields ? form.vehicleReg.value : undefined,
        driver: showVehicleFields ? form.driver.value : undefined,
        dispense: parseFloat(form.dispense.value),
        reason1Area: form.reason1Area.value,
        reason2Description: form.reason2Description.value,
        reason3Produce: form.reason3Produce.value,
      });

      if (result.success && result.data) {
        setSavedData(result.data);
        setShowSuccessModal(true);
      } else {
        Alert.alert("Error", result.error || "Failed to save dispense.");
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
      <Dropdown
        label="Dispense From"
        value={form.dispenseFrom.value}
        options={DISPENSED_FROM_OPTIONS}
        onSelect={(value) => {
          updateField("dispenseFrom", value);
          handleBlur("dispenseFrom");
        }}
        error={form.dispenseFrom.touched ? form.dispenseFrom.error : ""}
        icon="layers-outline"
      />

      {isDispenseFromStorage && (
        <>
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
        </>
      )}

      {isDispenseFromTransfer && (
        <>
          <Dropdown
            label="Transfer Unit From"
            value={form.transferUnitFrom.value}
            options={transferUnits.map((unit) => ({
              label: unit.name,
              value: unit.id,
            }))}
            onSelect={(value) => {
              updateField("transferUnitFrom", value);
              handleBlur("transferUnitFrom");
            }}
            error={form.transferUnitFrom.touched ? form.transferUnitFrom.error : ""}
            icon="swap-horizontal-outline"
          />

          <Dropdown
            label="Transfer Unit To"
            value={form.transferUnitTo.value}
            options={transferUnits.map((unit) => ({
              label: unit.name,
              value: unit.id,
            }))}
            onSelect={(value) => {
              updateField("transferUnitTo", value);
              handleBlur("transferUnitTo");
            }}
            error={form.transferUnitTo.touched ? form.transferUnitTo.error : ""}
            icon="swap-horizontal-outline"
          />
        </>
      )}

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

      {showTransferUnitTo && (
        <Dropdown
          label="Transfer Unit"
          value={form.transferUnitTo.value}
          options={transferUnits.map((unit) => ({
            label: unit.name,
            value: unit.id,
          }))}
          onSelect={(value) => {
            updateField("transferUnitTo", value);
            handleBlur("transferUnitTo");
          }}
          error={form.transferUnitTo.touched ? form.transferUnitTo.error : ""}
          icon="swap-horizontal-outline"
        />
      )}
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContent}>
      {showVehicleFields ? (
        <>
          <Dropdown
            label="Choose Vehicle"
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
            icon="car-outline"
          />

          <FormInput
            label="Current KM / Hours"
            value={form.kmHrReading.value}
            onChangeText={(text) => updateField("kmHrReading", text)}
            onBlur={() => handleBlur("kmHrReading")}
            error={form.kmHrReading.touched ? form.kmHrReading.error : ""}
            placeholder="Enter KM / Hours"
            icon="speedometer-outline"
            keyboardType="numeric"
          />

          <Dropdown
            label="Choose User / Driver"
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
        </>
      ) : (
        <View style={styles.infoCard}>
          <Ionicons name="information-circle-outline" size={24} color={Colors.primary} />
          <Text style={styles.infoText}>
            Vehicle details are not required for this dispense type.
          </Text>
        </View>
      )}
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContent}>
      <Dropdown
        label="Farm Area"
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
        label="Work Description"
        value={form.reason2Description.value}
        options={workDescriptions.map((work) => ({
          label: work.name,
          value: work.id,
        }))}
        onSelect={(value) => {
          updateField("reason2Description", value);
          handleBlur("reason2Description");
        }}
        error={form.reason2Description.touched ? form.reason2Description.error : ""}
        icon="document-text-outline"
      />

      <Dropdown
        label="Crop"
        value={form.reason3Produce.value}
        options={productTypes.map((product) => ({
          label: product.name,
          value: product.id,
        }))}
        onSelect={(value) => {
          updateField("reason3Produce", value);
          handleBlur("reason3Produce");
        }}
        error={form.reason3Produce.touched ? form.reason3Produce.error : ""}
        icon="leaf-outline"
      />
    </View>
  );

  const renderStep4 = () => (
    <View style={styles.stepContent}>
      <FormInput
        label="Liters Dispensed"
        value={form.dispense.value}
        onChangeText={(text) => updateField("dispense", text)}
        onBlur={() => handleBlur("dispense")}
        error={form.dispense.touched ? form.dispense.error : ""}
        placeholder="Enter Liters"
        icon="water-outline"
        keyboardType="numeric"
      />

      <FormInput
        label="Date & Time"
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
                {isSubmitting ? "Submitting..." : "Submit Transaction"}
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
        title="Transaction submitted successfully!"
        message="Your fuel transaction has been recorded."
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
  infoCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.background.subtle,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
  },
  infoText: {
    ...Typography.body,
    color: Colors.text.secondary,
    marginLeft: Spacing.md,
    flex: 1,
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
