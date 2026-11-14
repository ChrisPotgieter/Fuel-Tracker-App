import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { db } from "@/app/services/firebase";
import { useLookupStore } from "@/app/services/lookupService";
import { Dropdown } from "@/components/common/Dropdown";
import { StepIndicator } from "@/components/common/StepIndicator";
import { SuccessModal } from "@/components/common/SuccessModal";
import { WizardHeader } from "@/components/common/WizardHeader";
// Use the real transaction pipeline — same one the web TransactionForm calls.
import { recordTransactionHistory } from "@/app/services/historyService";
import {
  createTransaction,
  recalcUnitTransactions,
  type PurchaseFormData,
  type Transaction,
} from "@/app/services/transactionService";
import { DateTimeField } from "@/components/common/DateTimeField";
import { userAuthStore } from "@/stores/userAuthStore";
import { Colors } from "@/theme/colors";
import { BorderRadius, Spacing } from "@/theme/spacing";
import { Typography } from "@/theme/typography";
import { Validators } from "@/utils/validation";
import { doc, getDoc } from "@firebase/firestore";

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
  litres: FormField;
  pricePerLitre: FormField;
  invoiceNumber: FormField;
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
  litres: createInitialField(),
  pricePerLitre: createInitialField(),
  invoiceNumber: createInitialField(),
};

interface SelectedUnitInfo {
  name: string;
  currentBalance: number;
  currentPrice: number;
  tankSize?: number;
  fuelType?: string;
  type?: "storage" | "transfer";
}

interface NewPurchaseScreenProps {
  onBack?: () => void;
  onSuccess?: (transactionId: string | string[]) => void;
}

const STEP_TITLES = [
  "Supplier Details",
  "Unit Selection",
  "Purchase Details",
  "Confirm Purchase",
];

export function NewPurchaseScreen({
  onBack,
  onSuccess,
}: NewPurchaseScreenProps) {
  const [form, setForm] = useState<FormState>(initialFormState);
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [savedTransactionId, setSavedTransactionId] = useState<
    string | string[] | null
  >(null);
  const [purchaseDate, setPurchaseDate] = useState<Date>(new Date());
  const storageUnits = useLookupStore((s) => s.storageUnits);
  const transferUnits = useLookupStore((s) => s.transferUnits);
  const units = useMemo(
    () => [...storageUnits, ...transferUnits],
    [storageUnits, transferUnits],
  );

  const companyId = userAuthStore((s) => s.companyId);
  // Adjust this to whatever field your auth store actually exposes for the
  // signed-in user's uid (userId / uid / user?.uid, etc).
  const userId = userAuthStore((s) => s.uid);

  const [companyName, setCompanyName] = useState<string>("");
  const [companyVat, setCompanyVat] = useState<string>("");
  const [selectedUnit, setSelectedUnit] = useState<SelectedUnitInfo | null>(
    null,
  );
  const [tankWarning, setTankWarning] = useState<string>("");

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

  const updateFieldAndValidate = (
    fieldName: keyof FormState,
    value: string,
  ) => {
    setForm((prev) => ({
      ...prev,
      [fieldName]: {
        value,
        error: validateField(fieldName, value),
        touched: true,
      },
    }));
  };

  // Company display info
  useEffect(() => {
    if (!companyId) return;

    const loadCompanyBasicInfo = async () => {
      try {
        const companyDoc = await getDoc(doc(db, "companies", companyId));
        if (companyDoc.exists()) {
          const companyData = companyDoc.data();
          setCompanyName(
            companyData["companyName"] || "Company Name Not Found",
          );
          setCompanyVat(companyData["vatNo"] || "");
        }
      } catch (error) {
        console.error("Error loading company basic info:", error);
        setCompanyName("Error Loading Company");
      }
    };

    loadCompanyBasicInfo();
  }, [companyId]);

  // Fetch fresh unit balance/price/tank size whenever the selected unit changes
  // (mirrors TransactionForm's fetchFreshUnitBalance on the web).
  useEffect(() => {
    const unitId = form.unit.value;
    if (!unitId) {
      setSelectedUnit(null);
      return;
    }

    let cancelled = false;

    const fetchUnit = async () => {
      try {
        const unitDoc = await getDoc(doc(db, "units", unitId));
        if (cancelled) return;
        if (unitDoc.exists()) {
          const data = unitDoc.data();
          setSelectedUnit({
            name: data.name || "",
            currentBalance: data.currentBalance ?? 0,
            currentPrice: data.currentPrice ?? 0,
            tankSize: data.tankSize,
            fuelType: data.fuelType,
            type: data.type,
          });
        } else {
          setSelectedUnit(null);
        }
      } catch (err) {
        console.error("Failed to fetch unit balance:", err);
        setSelectedUnit(null);
      }
    };

    fetchUnit();
    return () => {
      cancelled = true;
    };
  }, [form.unit.value]);

  // Tank capacity warning, same logic as web's purchase branch
  useEffect(() => {
    const litres = parseFloat(form.litres.value);
    if (!selectedUnit || !selectedUnit.tankSize || !litres || litres <= 0) {
      setTankWarning("");
      return;
    }

    const unitLabel =
      selectedUnit.type === "transfer" ? "Transfer unit" : "Tank";
    const closingBalance = selectedUnit.currentBalance + litres;
    if (closingBalance > selectedUnit.tankSize) {
      setTankWarning(
        `${unitLabel} capacity exceeded! ${unitLabel} size: ${selectedUnit.tankSize}L, Current: ${selectedUnit.currentBalance}L, Available: ${selectedUnit.tankSize - selectedUnit.currentBalance}L`,
      );
    } else if (closingBalance > selectedUnit.tankSize * 0.9) {
      setTankWarning(
        `This purchase will fill the ${unitLabel.toLowerCase()} to ${((closingBalance / selectedUnit.tankSize) * 100).toFixed(1)}% capacity`,
      );
    } else {
      setTankWarning("");
    }
  }, [form.litres.value, selectedUnit]);

  const getTankCapacityBlocker = (litresValue: string): string => {
    if (!selectedUnit?.tankSize) return "";
    const litres = parseFloat(litresValue);
    if (!litres || litres <= 0) return "";
    const available = selectedUnit.tankSize - selectedUnit.currentBalance;
    if (selectedUnit.currentBalance + litres <= selectedUnit.tankSize) return "";
    const unitLabel =
      selectedUnit.type === "transfer" ? "Transfer unit" : "Tank";
    return `${unitLabel} capacity exceeded. Size: ${selectedUnit.tankSize}L, Current: ${selectedUnit.currentBalance}L, Available: ${available}L`;
  };

  const validateField = (fieldName: keyof FormState, value: string): string => {
    switch (fieldName) {
      case "unit":
        return Validators.required(value, "Unit").error || "";
      case "litres": {
        if (!Validators.required(value, "Litres").isValid)
          return "Litres is required";
        const positiveError =
          Validators.isPositiveNumber(value, "Litres").error || "";
        if (positiveError) return positiveError;
        return getTankCapacityBlocker(value);
      }
      case "pricePerLitre":
        if (!Validators.required(value, "Price per Litre").isValid)
          return "Price per Litre is required";
        return (
          Validators.isPositiveNumber(value, "Price per Litre").error || ""
        );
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
        fieldsToValidate = [];
        break;
      case 2:
        fieldsToValidate = ["unit"];
        break;
      case 3:
        fieldsToValidate = ["litres", "pricePerLitre", "invoiceNumber"];
        break;
      case 4:
        // Re-check required fields before submit — step 4 itself has no required inputs
        fieldsToValidate = [
          "unit",
          "litres",
          "pricePerLitre",
          "invoiceNumber",
        ];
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
    if (!validateCurrentStep()) return;
    if (currentStep === 3) {
      const capacityError = getTankCapacityBlocker(form.litres.value);
      if (capacityError) {
        setForm((prev) => ({
          ...prev,
          litres: { ...prev.litres, error: capacityError, touched: true },
        }));
        return;
      }
    }
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1);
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
      if (validateField("unit", form.unit.value)) {
        setCurrentStep(2);
      } else if (
        validateField("litres", form.litres.value) ||
        validateField("pricePerLitre", form.pricePerLitre.value) ||
        validateField("invoiceNumber", form.invoiceNumber.value)
      ) {
        setCurrentStep(3);
      }
      return;
    }

    if (!companyId) {
      Alert.alert("Error", "No company selected.");
      return;
    }

    if (!userId) {
      Alert.alert("Error", "Could not determine the current user.");
      return;
    }

    const quantity = parseFloat(form.litres.value) || 0;
    const price = parseFloat(form.pricePerLitre.value) || 0;

    if (
      selectedUnit?.tankSize &&
      selectedUnit.currentBalance + quantity > selectedUnit.tankSize
    ) {
      Alert.alert(
        "Tank Capacity Exceeded",
        `Tank size: ${selectedUnit.tankSize}L, Current: ${selectedUnit.currentBalance}L, Available: ${selectedUnit.tankSize - selectedUnit.currentBalance}L, Requested: ${quantity}L`,
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const purchaseData: PurchaseFormData = {
        type: "purchase",
        date: purchaseDate,
        unitId: form.unit.value,
        quantity,
        price,
        invoiceNo: form.invoiceNumber.value,
        orderNumber: form.orderNumber.value || undefined,
      };

      // Purchases are always a single transaction (no FIFO batch splitting
      // like dispatches can have), so this is always a string, never string[].
      const transactionId = (await createTransaction(
        companyId,
        purchaseData,
        userId,
      )) as string;

      try {
        await recalcUnitTransactions(companyId, purchaseData.unitId);
      } catch (err) {
        console.warn("[recalc] Post-purchase recalculation issue:", err);
        // non-blocking — same pattern as web, transaction already committed
      }

      // Record history using the transaction as actually written to
      // Firestore, not a recomputed copy — avoids drift between what
      // createTransaction calculated (FIFO price, balances) and what
      // we'd naively reconstruct here.
      try {
        const txSnap = await getDoc(doc(db, "transactions", transactionId));
        if (txSnap.exists()) {
          const transaction = {
            ...txSnap.data(),
            transactionId: txSnap.id,
          } as Transaction;

          await recordTransactionHistory({
            companyId,
            transaction,
            transactionId,
            userId,
          });
        }
      } catch (historyError) {
        // Don't block the user's success flow on a history-write failure —
        // the transaction itself already committed successfully.
        console.error("Failed to record purchase history:", historyError);
      }

      setSavedTransactionId(transactionId);
      Keyboard.dismiss();
      setShowSuccessModal(true);
    } catch (error) {
      Alert.alert(
        "Error",
        error instanceof Error ? error.message : "Failed to save purchase.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSuccessModalDone = () => {
    setShowSuccessModal(false);
    setForm(initialFormState);
    setCurrentStep(1);
    setSelectedUnit(null);
    setPurchaseDate(new Date());
    setTankWarning("");
    if (savedTransactionId) {
      onSuccess?.(savedTransactionId);
    }
    setSavedTransactionId(null);
  };

  const renderStep1 = () => (
    <View style={styles.stepContent}>
      <FormInput
        label="Company Name"
        value={companyName}
        onChangeText={() => {}}
        onBlur={() => {}}
        placeholder="Enter company name"
        icon="business-outline"
        disabled
      />

      <FormInput
        label="VAT Number"
        value={companyVat}
        onChangeText={() => {}}
        onBlur={() => {}}
        placeholder="Enter VAT number"
        icon="document-text-outline"
        optional
        disabled
      />

      <FormInput
        label="Order Number"
        value={form.orderNumber.value}
        onChangeText={(text) => updateField("orderNumber", text)}
        onBlur={() => handleBlur("orderNumber")}
        error={form.orderNumber.touched ? form.orderNumber.error : ""}
        placeholder="Enter order number"
        icon="receipt-outline"
        optional
      />
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContent}>
      <Dropdown
        label="Select Unit"
        value={form.unit.value}
        options={units.map((unit) => ({
          label: unit.name,
          value: unit.id,
        }))}
        onSelect={(value) => updateFieldAndValidate("unit", value)}
        error={form.unit.touched ? form.unit.error : ""}
        icon="cube-outline"
      />

      {selectedUnit && (
        <View style={infoBoxStyles.container}>
          <Text style={infoBoxStyles.text}>
            Current Balance:{" "}
            <Text style={infoBoxStyles.bold}>
              {selectedUnit.currentBalance}L
            </Text>{" "}
            at{" "}
            <Text style={infoBoxStyles.bold}>
              R{selectedUnit.currentPrice.toFixed(2)}/L
            </Text>
          </Text>
          {selectedUnit.fuelType && (
            <Text style={infoBoxStyles.textMuted}>
              Fuel Type: {selectedUnit.fuelType}
            </Text>
          )}
          {selectedUnit.tankSize ? (
            <Text style={infoBoxStyles.textMuted}>
              Tank Level:{" "}
              {(
                (selectedUnit.currentBalance / selectedUnit.tankSize) *
                100
              ).toFixed(1)}
              %
            </Text>
          ) : null}
        </View>
      )}
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContent}>
      <FormInput
        label="Litres"
        value={form.litres.value}
        onChangeText={(text) => updateFieldAndValidate("litres", text)}
        onBlur={() => handleBlur("litres")}
        error={form.litres.touched ? form.litres.error : ""}
        placeholder="Enter litres"
        icon="water-outline"
        keyboardType="numeric"
      />

      {tankWarning ? (
        <View style={warningStyles.container}>
          <Ionicons
            name="warning-outline"
            size={16}
            color={Colors.status.error}
          />
          <Text style={warningStyles.text}>{tankWarning}</Text>
        </View>
      ) : null}

      <FormInput
        label="Price per Litre (R)"
        value={form.pricePerLitre.value}
        onChangeText={(text) => updateFieldAndValidate("pricePerLitre", text)}
        onBlur={() => handleBlur("pricePerLitre")}
        error={form.pricePerLitre.touched ? form.pricePerLitre.error : ""}
        placeholder="Enter price per litre"
        icon="pricetag-outline"
        keyboardType="numeric"
      />

      <FormInput
        label="Invoice Number"
        value={form.invoiceNumber.value}
        onChangeText={(text) => updateFieldAndValidate("invoiceNumber", text)}
        onBlur={() => handleBlur("invoiceNumber")}
        error={form.invoiceNumber.touched ? form.invoiceNumber.error : ""}
        placeholder="Enter invoice number"
        icon="document-outline"
      />
    </View>
  );

  const renderStep4 = () => (
    <View style={styles.stepContent}>
      <DateTimeField
        label="Date"
        mode="date"
        value={purchaseDate}
        onChange={setPurchaseDate}
        icon="calendar-outline"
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
            <TouchableOpacity
              style={[
                styles.nextButton,
                currentStep === 3 &&
                  Boolean(getTankCapacityBlocker(form.litres.value)) &&
                  styles.buttonDisabled,
              ]}
              onPress={handleNext}
              disabled={
                currentStep === 3 &&
                Boolean(getTankCapacityBlocker(form.litres.value))
              }
            >
              <Text style={styles.nextButtonText}>Next</Text>
              <View style={styles.buttonIconRight}>
                <Ionicons name="arrow-forward" size={22} color={Colors.white} />
              </View>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[
                styles.submitButton,
                (isSubmitting ||
                  Boolean(getTankCapacityBlocker(form.litres.value))) &&
                  styles.buttonDisabled,
              ]}
              onPress={handleSubmit}
              disabled={
                isSubmitting ||
                Boolean(getTankCapacityBlocker(form.litres.value))
              }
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
  disabled?: boolean;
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
  disabled = false,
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
          isFocused && !disabled && inputStyles.inputContainerFocused,
          error && inputStyles.inputContainerError,
          multiline && inputStyles.inputContainerMultiline,
          disabled && inputStyles.inputContainerDisabled,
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
          style={[
            inputStyles.textInput,
            multiline && inputStyles.textInputMultiline,
          ]}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => !disabled && setIsFocused(true)}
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
          editable={!disabled}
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
  inputContainerDisabled: {
    backgroundColor: "#F5F5F5",
    opacity: 0.6,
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

const infoBoxStyles = StyleSheet.create({
  container: {
    padding: Spacing.md,
    backgroundColor: "#EBF5FF",
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.lg,
  },
  text: {
    ...Typography.body,
    color: "#1E40AF",
  },
  textMuted: {
    ...Typography.caption,
    color: "#2563EB",
    marginTop: 2,
  },
  bold: {
    fontWeight: "700",
  },
});

const warningStyles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#FEF9C3",
    borderColor: "#FDE68A",
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    marginBottom: Spacing.md,
  },
  text: {
    ...Typography.caption,
    color: "#92400E",
    marginLeft: Spacing.xs,
    flex: 1,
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
