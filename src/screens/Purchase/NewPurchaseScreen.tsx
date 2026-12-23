import { useEffect, useMemo, useState } from "react";
import { Alert, Keyboard, View } from "react-native";

import { Dropdown } from "@/components/common/Dropdown";
import { DateTimeField } from "@/components/common/DateTimeField";
import { SuccessModal } from "@/components/common/SuccessModal";
import {
  FormInput,
  InfoBox,
  InfoEmphasis,
  InfoLine,
  InfoMuted,
  WarningBanner,
  WizardActionButton,
  WizardScreen,
  wizardStyles,
} from "@/components/forms";
import { useUnitDetails } from "@/hooks/useUnitDetails";
import {
  createTransaction,
  db,
  recalcUnitTransactions,
  recordTransactionHistory,
  useLookupStore,
  type PurchaseFormData,
  type Transaction,
} from "@/services";
import { userAuthStore } from "@/stores/userAuthStore";
import { createInitialField, type FormField } from "@/utils/formField";
import { Validators } from "@/utils/validation";
import { doc, getDoc } from "firebase/firestore";

interface FormState {
  orderNumber: FormField;
  unit: FormField;
  litres: FormField;
  pricePerLitre: FormField;
  invoiceNumber: FormField;
}

const initialFormState: FormState = {
  orderNumber: createInitialField(),
  unit: createInitialField(),
  litres: createInitialField(),
  pricePerLitre: createInitialField(),
  invoiceNumber: createInitialField(),
};

/** Above this share of tank size, the purchase shows a "nearly full" warning. */
const NEAR_FULL_RATIO = 0.9;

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
  const userId = userAuthStore((s) => s.uid);

  const [companyName, setCompanyName] = useState<string>("");
  const [companyVat, setCompanyVat] = useState<string>("");
  const selectedUnit = useUnitDetails(form.unit.value);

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

  useEffect(() => {
    if (!companyId) return;

    getDoc(doc(db, "companies", companyId))
      .then((companyDoc) => {
        const data = companyDoc.data();
        if (!data) return;
        setCompanyName(data.companyName || "Company Name Not Found");
        setCompanyVat(data.vatNo || "");
      })
      .catch((error) => {
        console.error("Error loading company details:", error);
        setCompanyName("Error Loading Company");
      });
  }, [companyId]);

  const tankWarning = useMemo(() => {
    const litres = parseFloat(form.litres.value);
    if (!selectedUnit?.tankSize || !litres || litres <= 0) return "";

    const { tankSize, currentBalance } = selectedUnit;
    const unitLabel =
      selectedUnit.type === "transfer" ? "Transfer unit" : "Tank";
    const closingBalance = currentBalance + litres;

    if (closingBalance > tankSize) {
      return `${unitLabel} capacity exceeded! ${unitLabel} size: ${tankSize}L, Current: ${currentBalance}L, Available: ${tankSize - currentBalance}L`;
    }
    if (closingBalance > tankSize * NEAR_FULL_RATIO) {
      return `This purchase will fill the ${unitLabel.toLowerCase()} to ${((closingBalance / tankSize) * 100).toFixed(1)}% capacity`;
    }
    return "";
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
        // Step 4 has no required inputs; re-check the earlier steps before submit.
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

      // A purchase never splits across FIFO batches, so this is a single id.
      const transactionId = (await createTransaction(
        companyId,
        purchaseData,
        userId,
      )) as string;

      // The purchase is already committed; a failed recalc or history write
      // is logged but does not fail the save.
      try {
        await recalcUnitTransactions(companyId, purchaseData.unitId);
      } catch (err) {
        console.warn("Post-purchase recalculation failed:", err);
      }

      // History is built from the stored transaction so it carries the
      // balances and price createTransaction actually wrote.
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
    setPurchaseDate(new Date());
    if (savedTransactionId) {
      onSuccess?.(savedTransactionId);
    }
    setSavedTransactionId(null);
  };

  const renderStep1 = () => (
    <View style={wizardStyles.stepContent}>
      <FormInput
        label="Company Name"
        value={companyName}
        placeholder="Enter company name"
        icon="business-outline"
        disabled
      />

      <FormInput
        label="VAT Number"
        value={companyVat}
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
    <View style={wizardStyles.stepContent}>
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
        <InfoBox>
          <InfoLine>
            Current Balance:{" "}
            <InfoEmphasis>{selectedUnit.currentBalance}L</InfoEmphasis> at{" "}
            <InfoEmphasis>
              R{selectedUnit.currentPrice.toFixed(2)}/L
            </InfoEmphasis>
          </InfoLine>
          {selectedUnit.fuelType ? (
            <InfoMuted>Fuel Type: {selectedUnit.fuelType}</InfoMuted>
          ) : null}
          {selectedUnit.tankSize ? (
            <InfoMuted>
              Tank Level:{" "}
              {(
                (selectedUnit.currentBalance / selectedUnit.tankSize) *
                100
              ).toFixed(1)}
              %
            </InfoMuted>
          ) : null}
        </InfoBox>
      )}
    </View>
  );

  const renderStep3 = () => (
    <View style={wizardStyles.stepContent}>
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

      {tankWarning ? <WarningBanner message={tankWarning} /> : null}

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
    <View style={wizardStyles.stepContent}>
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
    <WizardScreen
      title={STEP_TITLES[currentStep - 1]}
      currentStep={currentStep}
      totalSteps={4}
      onBack={handleBack}
      footer={
        currentStep < 4 ? (
          <WizardActionButton
            label="Next"
            icon="arrow-forward"
            onPress={handleNext}
            disabled={
              currentStep === 3 &&
              Boolean(getTankCapacityBlocker(form.litres.value))
            }
          />
        ) : (
          <WizardActionButton
            label={isSubmitting ? "Submitting..." : "Submit Purchase"}
            icon="send"
            variant="submit"
            onPress={handleSubmit}
            disabled={
              isSubmitting ||
              Boolean(getTankCapacityBlocker(form.litres.value))
            }
          />
        )
      }
      overlay={
        <SuccessModal
          visible={showSuccessModal}
          title="Purchase submitted successfully!"
          message="Your fuel purchase has been recorded."
          buttonText="Done"
          onDone={handleSuccessModalDone}
        />
      }
    >
      {renderCurrentStep()}
    </WizardScreen>
  );
}
