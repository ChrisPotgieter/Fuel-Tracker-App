import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, View } from "react-native";

import { DateTimeField } from "@/components/common/DateTimeField";
import { Dropdown } from "@/components/common/Dropdown";
import { SuccessModal } from "@/components/common/SuccessModal";
import {
  FormInput,
  InfoBox,
  InfoEmphasis,
  InfoLine,
  InfoMuted,
  NoticeCard,
  WarningList,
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
  validateVehicleKmReading,
  type DispenseFormData as TxDispenseFormData,
  type LookupOption,
  type Transaction,
} from "@/services";
import { userAuthStore } from "@/stores/userAuthStore";
import { createInitialField, type FormField } from "@/utils/formField";
import { Validators } from "@/utils/validation";
import { Timestamp, doc, getDoc, setDoc } from "firebase/firestore";

const STOCK_TRANSFER_LABEL = "Stock Transfer";
const STOCK_TRANSFER_WORK_DESCRIPTION_ID = "stock-transfer";
const STOCK_TRANSFER_PRODUCT_TYPE_ID = "stock-transfer";
const buildStockTransferAreaId = (companyId: string) =>
  `${companyId}_stock-transfer`;

const isStockTransferName = (name: string) =>
  name.trim().toLowerCase() === STOCK_TRANSFER_LABEL.toLowerCase();

function findStockTransferId(options: LookupOption[]): string | undefined {
  return options.find((o) => isStockTransferName(o.name))?.id;
}

/** Adds a "Stock Transfer" option unless the list already has one. */
function withStockTransferOption(
  options: LookupOption[],
  id: string,
): LookupOption[] {
  const exists = options.some((o) => o.id === id || isStockTransferName(o.name));
  return exists ? options : [...options, { id, name: STOCK_TRANSFER_LABEL }];
}

interface FormState {
  orderNumber: FormField;
  dispenseFrom: FormField; // 'storage_unit' | 'transfer_unit'
  unitId: FormField;
  dispatchTo: FormField; // 'usage_vehicle' | 'transfer_unit'
  purpose: FormField; // 'business' | 'private'
  vehicleId: FormField; // real vehicle OR destination transfer unit id
  driverId: FormField;
  kmHrReading: FormField;
  quantity: FormField;
  reason1AreaId: FormField;
  reason2WorkDescriptionId: FormField;
  reason3ProduceId: FormField;
}

const initialFormState: FormState = {
  orderNumber: createInitialField(),
  dispenseFrom: createInitialField("storage_unit"),
  unitId: createInitialField(),
  dispatchTo: createInitialField("usage_vehicle"),
  purpose: createInitialField("business"),
  vehicleId: createInitialField(),
  driverId: createInitialField(),
  kmHrReading: createInitialField(),
  quantity: createInitialField(),
  reason1AreaId: createInitialField(),
  reason2WorkDescriptionId: createInitialField(),
  reason3ProduceId: createInitialField(),
};

interface VehicleInfo {
  registration: string;
  vehicleType: string;
  currentKmReading: number;
}

interface NewDispenseScreenProps {
  onBack?: () => void;
  onSuccess?: (transactionId: string | string[]) => void;
}

const STEP_TITLES = [
  "Fuel Source",
  "Vehicle Details",
  "Work Information",
  "Dispense Details",
];

const PURPOSE_OPTIONS = [
  { label: "Business", value: "business" },
  { label: "Private", value: "private" },
];

export function NewDispenseScreen({
  onBack,
  onSuccess,
}: NewDispenseScreenProps) {
  const [form, setForm] = useState<FormState>(initialFormState);
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [savedTransactionId, setSavedTransactionId] = useState<
    string | string[] | null
  >(null);
  const [dispenseDate, setDispenseDate] = useState<Date>(new Date());

  const companyId = userAuthStore((s) => s.companyId);
  const userId = userAuthStore((s) => s.uid);

  const vehicles = useLookupStore((s) => s.vehicles);
  const drivers = useLookupStore((s) => s.drivers);
  const storageUnits = useLookupStore((s) => s.storageUnits);
  const transferUnits = useLookupStore((s) => s.transferUnits);
  const areas = useLookupStore((s) => s.areas);
  const workDescriptions = useLookupStore((s) => s.workDescriptions);
  const productTypes = useLookupStore((s) => s.productTypes);

  const isDispenseFromStorage = form.dispenseFrom.value === "storage_unit";
  const isDispatchToTransferUnit = form.dispatchTo.value === "transfer_unit";
  const isDispatchToUsageVehicle = form.dispatchTo.value === "usage_vehicle";
  const isStockTransferDispense =
    isDispenseFromStorage && isDispatchToTransferUnit;

  // A stock transfer records "Stock Transfer" as its area, work description,
  // and produce. Reuse the company's own entry when one exists.
  const stockTransferAreaId =
    findStockTransferId(areas) ?? buildStockTransferAreaId(companyId ?? "");
  const stockTransferWorkDescriptionId =
    findStockTransferId(workDescriptions) ?? STOCK_TRANSFER_WORK_DESCRIPTION_ID;
  const stockTransferProductTypeId =
    findStockTransferId(productTypes) ?? STOCK_TRANSFER_PRODUCT_TYPE_ID;

  // The "Stock Transfer" choice only appears in the reason dropdowns for a
  // stock transfer, never for a normal vehicle dispense.
  const areaOptions = useMemo(
    () =>
      isStockTransferDispense
        ? withStockTransferOption(areas, stockTransferAreaId)
        : areas,
    [areas, isStockTransferDispense, stockTransferAreaId],
  );
  const workDescriptionOptions = useMemo(
    () =>
      isStockTransferDispense
        ? withStockTransferOption(workDescriptions, stockTransferWorkDescriptionId)
        : workDescriptions,
    [workDescriptions, isStockTransferDispense, stockTransferWorkDescriptionId],
  );
  const productTypeOptions = useMemo(
    () =>
      isStockTransferDispense
        ? withStockTransferOption(productTypes, stockTransferProductTypeId)
        : productTypes,
    [productTypes, isStockTransferDispense, stockTransferProductTypeId],
  );

  const didEnsureAreaRef = useRef(false);

  // Areas are their own collection, so the first stock transfer creates a
  // real "Stock Transfer" area for the company. Work descriptions and produce
  // live on the company profile and are not written here.
  useEffect(() => {
    if (!isStockTransferDispense || didEnsureAreaRef.current || !companyId) {
      return;
    }
    didEnsureAreaRef.current = true;

    if (areas.some((a) => isStockTransferName(a.name))) return;

    const seedArea = async () => {
      try {
        const ref = doc(db, "areas", stockTransferAreaId);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          const now = Timestamp.now();
          await setDoc(ref, {
            companyId,
            name: STOCK_TRANSFER_LABEL,
            nameLower: STOCK_TRANSFER_LABEL.toLowerCase(),
            size: 0,
            unit: "",
            usage: 0,
            isActive: true,
            createdAt: now,
            updatedAt: now,
          });
        }
      } catch (err) {
        console.error("Failed to seed Stock Transfer area:", err);
      }
    };

    void seedArea();
  }, [isStockTransferDispense, areas, companyId, stockTransferAreaId]);

  // Lock the reason fields to Stock Transfer for that flow, and clear them
  // again when the user switches back to a vehicle dispense.
  useEffect(() => {
    if (isStockTransferDispense) {
      setForm((prev) => ({
        ...prev,
        reason1AreaId: {
          ...prev.reason1AreaId,
          value: stockTransferAreaId,
          error: "",
          touched: true,
        },
        reason2WorkDescriptionId: {
          ...prev.reason2WorkDescriptionId,
          value: stockTransferWorkDescriptionId,
          error: "",
          touched: true,
        },
        reason3ProduceId: {
          ...prev.reason3ProduceId,
          value: stockTransferProductTypeId,
          error: "",
          touched: true,
        },
      }));
      return;
    }

    setForm((prev) => {
      const clearIfSentinel = (
        field: FormField,
        sentinelId: string,
      ): FormField => {
        const isSentinel =
          field.value === sentinelId || isStockTransferName(field.value);
        return isSentinel ? createInitialField() : field;
      };

      return {
        ...prev,
        reason1AreaId: clearIfSentinel(prev.reason1AreaId, stockTransferAreaId),
        reason2WorkDescriptionId: clearIfSentinel(
          prev.reason2WorkDescriptionId,
          stockTransferWorkDescriptionId,
        ),
        reason3ProduceId: clearIfSentinel(
          prev.reason3ProduceId,
          stockTransferProductTypeId,
        ),
      };
    });
  }, [
    isStockTransferDispense,
    stockTransferAreaId,
    stockTransferWorkDescriptionId,
    stockTransferProductTypeId,
  ]);

  const unitOptions = isDispenseFromStorage ? storageUnits : transferUnits;
  const selectedUnit = useUnitDetails(form.unitId.value);

  // On a stock transfer, vehicleId holds the destination transfer unit's id.
  const destinationUnitOptions = useMemo(
    () => transferUnits.filter((u) => u.id !== form.unitId.value),
    [transferUnits, form.unitId.value],
  );
  const destinationUnit = useUnitDetails(
    isDispatchToTransferUnit ? form.vehicleId.value : undefined,
  );

  const [selectedVehicle, setSelectedVehicle] = useState<VehicleInfo | null>(
    null,
  );
  const userTouchedKmRef = useRef(false);
  const prevVehicleIdRef = useRef<string>("");

  useEffect(() => {
    if (!isDispatchToUsageVehicle) {
      setSelectedVehicle(null);
      return;
    }
    const vehicleId = form.vehicleId.value;
    if (!vehicleId) {
      setSelectedVehicle(null);
      return;
    }

    let cancelled = false;

    const fetchVehicle = async () => {
      try {
        const vehicleDoc = await getDoc(doc(db, "vehicles", vehicleId));
        if (cancelled) return;
        if (vehicleDoc.exists()) {
          const data = vehicleDoc.data();
          const info: VehicleInfo = {
            registration: data.vehicleNumber || "",
            vehicleType: data.vehicleType || "",
            currentKmReading: data.currentKmReading ?? 0,
          };
          setSelectedVehicle(info);

          const vehicleChanged = prevVehicleIdRef.current !== vehicleId;
          if (vehicleChanged) {
            prevVehicleIdRef.current = vehicleId;
            userTouchedKmRef.current = false;
          }

          if (!userTouchedKmRef.current) {
            updateField("kmHrReading", String(info.currentKmReading));
          }
        } else {
          setSelectedVehicle(null);
        }
      } catch (err) {
        console.error("Failed to fetch vehicle:", err);
        setSelectedVehicle(null);
      }
    };

    fetchVehicle();
    return () => {
      cancelled = true;
    };
  }, [isDispatchToUsageVehicle, form.vehicleId.value]);

  const [warnings, setWarnings] = useState<string[]>([]);

  useEffect(() => {
    const quantity = parseFloat(form.quantity.value);
    const newWarnings: string[] = [];

    if (selectedUnit && quantity > 0) {
      if (quantity > selectedUnit.currentBalance) {
        newWarnings.push(
          `Insufficient fuel. Available: ${selectedUnit.currentBalance}L, Requested: ${quantity}L`,
        );
      } else if (quantity > selectedUnit.currentBalance * 0.8) {
        newWarnings.push(
          "This dispatch will use more than 80% of available fuel",
        );
      }
    }

    if (isDispatchToTransferUnit && destinationUnit && quantity > 0) {
      const projected = destinationUnit.currentBalance + quantity;
      if (destinationUnit.tankSize) {
        const available =
          destinationUnit.tankSize - destinationUnit.currentBalance;
        if (projected > destinationUnit.tankSize) {
          newWarnings.push(
            `Tank capacity exceeded! Tank size: ${destinationUnit.tankSize}L, Current: ${destinationUnit.currentBalance}L, Available capacity: ${available}L`,
          );
        } else if (projected > destinationUnit.tankSize * 0.9) {
          newWarnings.push(
            `This transfer will fill the destination unit to ${((projected / destinationUnit.tankSize) * 100).toFixed(1)}% capacity`,
          );
        }
      }
    }

    setWarnings(newWarnings);
  }, [
    form.quantity.value,
    selectedUnit,
    isDispatchToTransferUnit,
    destinationUnit,
  ]);

  const updateField = (fieldName: keyof FormState, value: string) => {
    setForm((prev) => {
      const newForm: FormState = {
        ...prev,
        [fieldName]: { ...prev[fieldName], value, touched: true, error: "" },
      };

      if (fieldName === "dispenseFrom") {
        newForm.unitId = createInitialField();
        newForm.vehicleId = createInitialField();
        newForm.driverId = createInitialField();
        newForm.kmHrReading = createInitialField();
      }

      if (fieldName === "dispatchTo") {
        newForm.vehicleId = createInitialField();
        newForm.driverId = createInitialField();
        newForm.kmHrReading = createInitialField();
        userTouchedKmRef.current = false;
      }

      return newForm;
    });
  };

  const updateFieldAndValidate = (
    fieldName: keyof FormState,
    value: string,
  ) => {
    setForm((prev) => {
      const error = validateField(fieldName, value);
      const newForm: FormState = {
        ...prev,
        [fieldName]: { value, error, touched: true },
      };

      if (fieldName === "dispenseFrom") {
        newForm.unitId = createInitialField();
        newForm.vehicleId = createInitialField();
        newForm.driverId = createInitialField();
        newForm.kmHrReading = createInitialField();
      }

      if (fieldName === "dispatchTo") {
        newForm.vehicleId = createInitialField();
        newForm.driverId = createInitialField();
        newForm.kmHrReading = createInitialField();
        userTouchedKmRef.current = false;
      }

      return newForm;
    });
  };

  const getQuantityBlocker = (quantityValue: string): string => {
    const quantity = parseFloat(quantityValue);
    if (!quantity || quantity <= 0) return "";

    if (selectedUnit && quantity > selectedUnit.currentBalance) {
      return `Insufficient fuel. Available: ${selectedUnit.currentBalance}L, Requested: ${quantity}L`;
    }

    if (
      isDispatchToTransferUnit &&
      destinationUnit?.tankSize &&
      destinationUnit.currentBalance + quantity > destinationUnit.tankSize
    ) {
      const available =
        destinationUnit.tankSize - destinationUnit.currentBalance;
      return `Destination capacity exceeded. Tank size: ${destinationUnit.tankSize}L, Current: ${destinationUnit.currentBalance}L, Available: ${available}L`;
    }

    return "";
  };

  const validateField = (fieldName: keyof FormState, value: string): string => {
    switch (fieldName) {
      case "unitId":
        return (
          Validators.required(
            value,
            isDispenseFromStorage ? "Storage Unit" : "Transfer Unit",
          ).error || ""
        );
      case "dispatchTo":
        return Validators.required(value, "Dispatch To").error || "";
      case "vehicleId":
        return (
          Validators.required(
            value,
            isDispatchToTransferUnit ? "Transfer Unit" : "Vehicle",
          ).error || ""
        );
      case "driverId":
        if (!isDispatchToUsageVehicle) return "";
        return Validators.required(value, "Driver").error || "";
      case "kmHrReading":
        if (!isDispatchToUsageVehicle) return "";
        if (!Validators.required(value, "KM/HR Reading").isValid)
          return "KM/HR Reading is required";
        return (
          Validators.isNonNegativeNumber(value, "KM/HR Reading").error || ""
        );
      case "quantity": {
        if (!Validators.required(value, "Litres").isValid)
          return "Litres is required";
        const positiveError =
          Validators.isPositiveNumber(value, "Litres").error || "";
        if (positiveError) return positiveError;
        return getQuantityBlocker(value);
      }
      case "reason1AreaId":
        return Validators.required(value, "Area").error || "";
      case "reason2WorkDescriptionId":
        return Validators.required(value, "Work Description").error || "";
      case "reason3ProduceId":
        return Validators.required(value, "Produce").error || "";
      default:
        return "";
    }
  };

  const handleBlur = (fieldName: keyof FormState) => {
    const error = validateField(fieldName, form[fieldName].value);
    setForm((prev) => ({
      ...prev,
      [fieldName]: { ...prev[fieldName], error, touched: true },
    }));
  };

  const validateCurrentStep = (): boolean => {
    let fieldsToValidate: (keyof FormState)[] = [];

    switch (currentStep) {
      case 1:
        fieldsToValidate = ["unitId", "dispatchTo"];
        if (isDispatchToTransferUnit) fieldsToValidate.push("vehicleId");
        break;
      case 2:
        if (isDispatchToUsageVehicle) {
          fieldsToValidate = ["vehicleId", "kmHrReading", "driverId"];
        }
        break;
      case 3:
        fieldsToValidate = [
          "reason1AreaId",
          "reason2WorkDescriptionId",
          "reason3ProduceId",
        ];
        break;
      case 4:
        fieldsToValidate = ["quantity"];
        break;
    }

    let isValid = true;
    const newForm = { ...form };

    fieldsToValidate.forEach((fieldName) => {
      const error = validateField(fieldName, form[fieldName].value);
      newForm[fieldName] = { ...newForm[fieldName], error, touched: true };
      if (error) isValid = false;
    });

    setForm(newForm);
    return isValid;
  };

  const handleNext = () => {
    if (validateCurrentStep() && currentStep < 4) {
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
    if (!validateCurrentStep()) return;

    if (!companyId) {
      Alert.alert("Error", "No company selected.");
      return;
    }
    if (!userId) {
      Alert.alert("Error", "Could not determine the current user.");
      return;
    }

    const quantity = parseFloat(form.quantity.value) || 0;
    const submitTime = new Date().toTimeString().slice(0, 5);

    if (selectedUnit && quantity > selectedUnit.currentBalance) {
      Alert.alert(
        "Insufficient Fuel",
        `Available: ${selectedUnit.currentBalance}L, Requested: ${quantity}L`,
      );
      return;
    }

    if (isDispatchToTransferUnit && destinationUnit?.tankSize) {
      const projected = destinationUnit.currentBalance + quantity;
      if (projected > destinationUnit.tankSize) {
        Alert.alert(
          "Tank Capacity Exceeded",
          `Tank size: ${destinationUnit.tankSize}L, Current: ${destinationUnit.currentBalance}L, Requested: ${quantity}L`,
        );
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const kmReading = isDispatchToUsageVehicle
        ? parseFloat(form.kmHrReading.value) || 0
        : undefined;

      if (isDispatchToUsageVehicle && form.vehicleId.value) {
        await validateVehicleKmReading({
          companyId,
          vehicleId: form.vehicleId.value,
          txDate: dispenseDate,
          txTime: submitTime,
          kmReading: kmReading ?? 0,
        });
      }

      const selectedAreaName =
        areaOptions.find((a) => a.id === form.reason1AreaId.value)?.name || "";
      const selectedWorkDescriptionName =
        workDescriptionOptions.find(
          (w) => w.id === form.reason2WorkDescriptionId.value,
        )?.name || "";
      const selectedProductTypeName =
        productTypeOptions.find((p) => p.id === form.reason3ProduceId.value)
          ?.name || "";

      const dispenseData: TxDispenseFormData = {
        type: "dispatch",
        date: dispenseDate,
        time: submitTime,
        unitId: form.unitId.value,
        quantity,
        orderNumber: form.orderNumber.value || undefined,
        vehicleId: form.vehicleId.value,
        driverId: isDispatchToUsageVehicle
          ? form.driverId.value || undefined
          : undefined,
        kmHrReading: kmReading,
        purpose: form.purpose.value as "business" | "private",
        reason1Area: selectedAreaName,
        reason2WorkDescription: selectedWorkDescriptionName,
        reason3Produce: selectedProductTypeName,
        reason1AreaId: form.reason1AreaId.value,
        reason2WorkDescriptionId: form.reason2WorkDescriptionId.value,
        reason3ProduceId: form.reason3ProduceId.value,
      };

      const transactionResult = await createTransaction(
        companyId,
        dispenseData,
        userId,
      );

      const firstTransactionId = Array.isArray(transactionResult)
        ? transactionResult[0]
        : transactionResult;

      try {
        await recalcUnitTransactions(companyId, form.unitId.value);
        if (isDispatchToTransferUnit && form.vehicleId.value) {
          await recalcUnitTransactions(companyId, form.vehicleId.value);
        }
      } catch (err) {
        console.warn("Balance recalculation after dispense failed:", err);
      }

      // A dispense that spans several FIFO batches is saved as one
      // transaction per batch. Merge them into a single history entry.
      try {
        const transactionIds = Array.isArray(transactionResult)
          ? transactionResult
          : [transactionResult];

        const snaps = await Promise.all(
          transactionIds.map((id) => getDoc(doc(db, "transactions", id))),
        );
        const txs = snaps
          .filter((snap) => snap.exists())
          .map(
            (snap) =>
              ({ ...snap.data(), transactionId: snap.id }) as Transaction,
          );

        if (txs.length > 0) {
          const first = txs[0];
          const last = txs[txs.length - 1];
          const totalQuantity = txs.reduce((sum, tx) => sum + tx.quantity, 0);
          const totalAmount = txs.reduce((sum, tx) => sum + tx.amount, 0);

          const transaction: Transaction = {
            ...first,
            quantity: totalQuantity,
            amount: totalAmount,
            price: totalQuantity > 0 ? totalAmount / totalQuantity : first.price,
            openingBalance: first.openingBalance,
            closingBalance: last.closingBalance,
          };

          await recordTransactionHistory({
            companyId,
            transaction,
            transactionId: firstTransactionId,
            transactionIds:
              transactionIds.length > 1 ? transactionIds : undefined,
            userId,
          });
        }
      } catch (historyError) {
        console.error("Failed to record dispense history:", historyError);
      }

      setSavedTransactionId(transactionResult);
      setShowSuccessModal(true);
    } catch (error) {
      Alert.alert(
        "Error",
        error instanceof Error ? error.message : "Failed to save dispense.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSuccessModalDone = () => {
    setShowSuccessModal(false);
    setForm(initialFormState);
    setCurrentStep(1);
    setSelectedVehicle(null);
    userTouchedKmRef.current = false;
    prevVehicleIdRef.current = "";
    didEnsureAreaRef.current = false;
    if (savedTransactionId) {
      onSuccess?.(savedTransactionId);
    }
    setSavedTransactionId(null);
  };

  const renderStep1 = () => (
    <View style={wizardStyles.stepContent}>
      <Dropdown
        label="Dispense From"
        value={form.dispenseFrom.value}
        options={[
          { label: "Storage Unit", value: "storage_unit" },
          { label: "Transfer Unit", value: "transfer_unit" },
        ]}
        onSelect={(value) => updateFieldAndValidate("dispenseFrom", value)}
        icon="layers-outline"
      />

      <Dropdown
        label={isDispenseFromStorage ? "Storage Unit" : "Transfer Unit"}
        value={form.unitId.value}
        options={unitOptions.map((unit) => ({
          label: unit.name,
          value: unit.id,
        }))}
        onSelect={(value) => {
          updateFieldAndValidate("unitId", value);
        }}
        error={form.unitId.touched ? form.unitId.error : ""}
        icon="cube-outline"
      />

      {selectedUnit && (
        <InfoBox>
          <InfoLine>
            Available:{" "}
            <InfoEmphasis>{selectedUnit.currentBalance}L</InfoEmphasis> at{" "}
            <InfoEmphasis>
              R{selectedUnit.currentPrice.toFixed(2)}/L
            </InfoEmphasis>
          </InfoLine>
          {selectedUnit.fuelType ? (
            <InfoMuted spaced>Fuel Type: {selectedUnit.fuelType}</InfoMuted>
          ) : null}
        </InfoBox>
      )}

      <Dropdown
        label="Dispatch To"
        value={form.dispatchTo.value}
        options={
          isDispenseFromStorage
            ? [
                { label: "Usage Vehicle", value: "usage_vehicle" },
                { label: "Transfer Unit", value: "transfer_unit" },
              ]
            : [{ label: "Usage Vehicle", value: "usage_vehicle" }]
        }
        onSelect={(value) => {
          updateFieldAndValidate("dispatchTo", value);
        }}
        error={form.dispatchTo.touched ? form.dispatchTo.error : ""}
        icon="location-outline"
      />

      {isDispatchToTransferUnit && (
        <>
          <Dropdown
            label="Transfer Unit (Destination)"
            value={form.vehicleId.value}
            options={destinationUnitOptions.map((unit) => ({
              label: unit.name,
              value: unit.id,
            }))}
            onSelect={(value) => {
              updateFieldAndValidate("vehicleId", value);
            }}
            error={form.vehicleId.touched ? form.vehicleId.error : ""}
            icon="swap-horizontal-outline"
          />

          {destinationUnit && (
            <InfoBox>
              <InfoLine>
                Current:{" "}
                <InfoEmphasis>{destinationUnit.currentBalance}L</InfoEmphasis>
              </InfoLine>
              {destinationUnit.tankSize ? (
                <InfoMuted spaced>
                  Tank Size: {destinationUnit.tankSize}L
                </InfoMuted>
              ) : null}
            </InfoBox>
          )}
        </>
      )}

      <FormInput
        label="Order Number"
        value={form.orderNumber.value}
        onChangeText={(text) => updateField("orderNumber", text)}
        placeholder="Enter order number"
        icon="receipt-outline"
        optional
      />
    </View>
  );

  const renderStep2 = () => (
    <View style={wizardStyles.stepContent}>
      {isDispatchToUsageVehicle ? (
        <>
          <Dropdown
            label="Vehicle"
            value={form.vehicleId.value}
            options={vehicles.map((vehicle) => ({
              label: vehicle.name,
              value: vehicle.id,
            }))}
            onSelect={(value) => {
              updateFieldAndValidate("vehicleId", value);
            }}
            error={form.vehicleId.touched ? form.vehicleId.error : ""}
            icon="car-outline"
          />

          {selectedVehicle && (
            <InfoMuted spaced>
              Vehicle Type: {selectedVehicle.vehicleType}
            </InfoMuted>
          )}

          <FormInput
            label="KM/HR Reading"
            value={form.kmHrReading.value}
            onChangeText={(text) => {
              userTouchedKmRef.current = true;
              updateFieldAndValidate("kmHrReading", text);
            }}
            onBlur={() => handleBlur("kmHrReading")}
            error={form.kmHrReading.touched ? form.kmHrReading.error : ""}
            placeholder="Enter KM / Hours"
            icon="speedometer-outline"
            keyboardType="numeric"
          />

          <Dropdown
            label="Driver"
            value={form.driverId.value}
            options={drivers.map((driver) => ({
              label: driver.name,
              value: driver.id,
            }))}
            onSelect={(value) => {
              updateFieldAndValidate("driverId", value);
            }}
            error={form.driverId.touched ? form.driverId.error : ""}
            icon="person-outline"
          />
        </>
      ) : (
        <NoticeCard message="Vehicle details are not required for a stock transfer." />
      )}
    </View>
  );

  const renderStep3 = () => (
    <View style={wizardStyles.stepContent}>
      <Dropdown
        label="Area"
        value={form.reason1AreaId.value}
        options={areaOptions.map((area) => ({
          label: area.name,
          value: area.id,
        }))}
        onSelect={(value) => {
          if (isStockTransferDispense) return;
          updateFieldAndValidate("reason1AreaId", value);
        }}
        error={form.reason1AreaId.touched ? form.reason1AreaId.error : ""}
        icon="map-outline"
      />

      <Dropdown
        label="Work Description"
        value={form.reason2WorkDescriptionId.value}
        options={workDescriptionOptions.map((w) => ({
          label: w.name,
          value: w.id,
        }))}
        onSelect={(value) => {
          if (isStockTransferDispense) return;
          updateFieldAndValidate("reason2WorkDescriptionId", value);
        }}
        error={
          form.reason2WorkDescriptionId.touched
            ? form.reason2WorkDescriptionId.error
            : ""
        }
        icon="document-text-outline"
      />

      <Dropdown
        label="Produce"
        value={form.reason3ProduceId.value}
        options={productTypeOptions.map((p) => ({
          label: p.name,
          value: p.id,
        }))}
        onSelect={(value) => {
          if (isStockTransferDispense) return;
          updateFieldAndValidate("reason3ProduceId", value);
        }}
        error={form.reason3ProduceId.touched ? form.reason3ProduceId.error : ""}
        icon="leaf-outline"
      />

      {isStockTransferDispense && (
        <InfoMuted spaced>
          Reasons are locked to "Stock Transfer" for this dispense type.
        </InfoMuted>
      )}
    </View>
  );

  const renderStep4 = () => (
    <View style={wizardStyles.stepContent}>
      <FormInput
        label="Litres Dispensed"
        value={form.quantity.value}
        onChangeText={(text) => updateFieldAndValidate("quantity", text)}
        onBlur={() => handleBlur("quantity")}
        error={form.quantity.touched ? form.quantity.error : ""}
        placeholder="Enter litres"
        icon="water-outline"
        keyboardType="numeric"
      />

      <WarningList warnings={warnings} />

      <Dropdown
        label="Purpose"
        value={form.purpose.value}
        options={PURPOSE_OPTIONS}
        onSelect={(value) => updateFieldAndValidate("purpose", value)}
        icon="briefcase-outline"
      />

      <DateTimeField
        label="Date"
        mode="date"
        value={dispenseDate}
        onChange={setDispenseDate}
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
          />
        ) : (
          <WizardActionButton
            label={isSubmitting ? "Submitting..." : "Submit Transaction"}
            icon="send"
            variant="submit"
            onPress={handleSubmit}
            disabled={
              isSubmitting || Boolean(getQuantityBlocker(form.quantity.value))
            }
          />
        )
      }
      overlay={
        <SuccessModal
          visible={showSuccessModal}
          title="Transaction submitted successfully!"
          message="Your fuel transaction has been recorded."
          buttonText="Done"
          onDone={handleSuccessModalDone}
        />
      }
    >
      {renderCurrentStep()}
    </WizardScreen>
  );
}
