import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useRef, useState } from "react";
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

import { db } from "@/app/services/firebase";
import { recordTransactionHistory } from "@/app/services/historyService";
import { useLookupStore } from "@/app/services/lookupService";
import {
  createTransaction,
  recalcUnitTransactions,
  validateVehicleKmReading,
  type Transaction,
  type DispenseFormData as TxDispenseFormData,
} from "@/app/services/transactionService";
import { DateTimeField } from "@/components/common/DateTimeField";
import { Dropdown } from "@/components/common/Dropdown";
import { StepIndicator } from "@/components/common/StepIndicator";
import { SuccessModal } from "@/components/common/SuccessModal";
import { WizardHeader } from "@/components/common/WizardHeader";
import { userAuthStore } from "@/stores/userAuthStore";
import { Colors } from "@/theme/colors";
import { BorderRadius, Spacing } from "@/theme/spacing";
import { Typography } from "@/theme/typography";
import { Validators } from "@/utils/validation";
import { Timestamp, doc, getDoc, setDoc } from "@firebase/firestore";

const STOCK_TRANSFER_LABEL = "Stock Transfer";
const STOCK_TRANSFER_WORK_DESCRIPTION_ID = "stock-transfer";
const STOCK_TRANSFER_PRODUCT_TYPE_ID = "stock-transfer";
const buildStockTransferAreaId = (companyId: string) =>
  `${companyId}_stock-transfer`;

interface FormField {
  value: string;
  error: string;
  touched: boolean;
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

const createInitialField = (value = ""): FormField => ({
  value,
  error: "",
  touched: false,
});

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

interface UnitInfo {
  name: string;
  currentBalance: number;
  currentPrice: number;
  tankSize?: number;
  fuelType?: string;
}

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
  const isDispenseFromTransfer = form.dispenseFrom.value === "transfer_unit";
  const isDispatchToTransferUnit = form.dispatchTo.value === "transfer_unit";
  const isDispatchToUsageVehicle = form.dispatchTo.value === "usage_vehicle";
  const isStockTransferDispense =
    isDispenseFromStorage && isDispatchToTransferUnit;

  // ── Stock Transfer sentinel lookups ────────────────────────────────────
  const stockTransferAreaId = useMemo(() => {
    const existing = areas.find(
      (a) => a.name.trim().toLowerCase() === STOCK_TRANSFER_LABEL.toLowerCase(),
    );
    return existing?.id || buildStockTransferAreaId(companyId ?? "");
  }, [areas, companyId]);

  const stockTransferWorkDescriptionId = useMemo(() => {
    const existing = workDescriptions.find(
      (w) => w.name.trim().toLowerCase() === STOCK_TRANSFER_LABEL.toLowerCase(),
    );
    return existing?.id || STOCK_TRANSFER_WORK_DESCRIPTION_ID;
  }, [workDescriptions]);

  const stockTransferProductTypeId = useMemo(() => {
    const existing = productTypes.find(
      (p) => p.name.trim().toLowerCase() === STOCK_TRANSFER_LABEL.toLowerCase(),
    );
    return existing?.id || STOCK_TRANSFER_PRODUCT_TYPE_ID;
  }, [productTypes]);

  // Area options: company areas only for normal dispenses.
  // Stock Transfer is injected only for storage -> transfer unit flows
  // (and only when it is not already a real area doc).
  const areaOptions = useMemo(() => {
    if (!isStockTransferDispense) return areas;
    const exists = areas.some(
      (a) =>
        a.id === stockTransferAreaId ||
        a.name.trim().toLowerCase() === STOCK_TRANSFER_LABEL.toLowerCase(),
    );
    return exists
      ? areas
      : [...areas, { id: stockTransferAreaId, name: STOCK_TRANSFER_LABEL }];
  }, [areas, isStockTransferDispense, stockTransferAreaId]);

  // workDescriptions / productTypes come from companyProfile string arrays.
  // Never invent "Stock Transfer" there for normal vehicle dispenses — that
  // made rip/haver look like two options with a fake Stock Transfer row.
  const workDescriptionOptions = useMemo(() => {
    if (!isStockTransferDispense) return workDescriptions;
    const exists = workDescriptions.some(
      (w) =>
        w.id === stockTransferWorkDescriptionId ||
        w.name.trim().toLowerCase() === STOCK_TRANSFER_LABEL.toLowerCase(),
    );
    return exists
      ? workDescriptions
      : [
          ...workDescriptions,
          { id: stockTransferWorkDescriptionId, name: STOCK_TRANSFER_LABEL },
        ];
  }, [
    workDescriptions,
    isStockTransferDispense,
    stockTransferWorkDescriptionId,
  ]);

  const productTypeOptions = useMemo(() => {
    if (!isStockTransferDispense) return productTypes;
    const exists = productTypes.some(
      (p) =>
        p.id === stockTransferProductTypeId ||
        p.name.trim().toLowerCase() === STOCK_TRANSFER_LABEL.toLowerCase(),
    );
    return exists
      ? productTypes
      : [
          ...productTypes,
          { id: stockTransferProductTypeId, name: STOCK_TRANSFER_LABEL },
        ];
  }, [productTypes, isStockTransferDispense, stockTransferProductTypeId]);

  const didEnsureAreaRef = useRef(false);

  // Seed the "Stock Transfer" area doc once, only when actually needed —
  // mirrors web's ensureLookups, but only for the collection RN genuinely
  // reads (areas). workDescriptions/productTypes are intentionally left
  // untouched — see note above.
  useEffect(() => {
    if (!isStockTransferDispense || didEnsureAreaRef.current || !companyId) {
      return;
    }
    didEnsureAreaRef.current = true;

    const shouldSeedArea = !areas.some(
      (a) => a.name.trim().toLowerCase() === STOCK_TRANSFER_LABEL.toLowerCase(),
    );
    if (!shouldSeedArea) return;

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

  // Lock reason fields to Stock Transfer for that flow; clear the sentinel
  // values again when switching back to a normal vehicle dispense.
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
          field.value === sentinelId ||
          field.value.toLowerCase() === STOCK_TRANSFER_LABEL.toLowerCase();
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

  // ── Unit selection ──────────────────────────────────────────────────────
  const unitOptions = isDispenseFromStorage ? storageUnits : transferUnits;

  const [selectedUnit, setSelectedUnit] = useState<UnitInfo | null>(null);

  useEffect(() => {
    const unitId = form.unitId.value;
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
  }, [form.unitId.value]);

  // ── Destination transfer unit (dispatchTo === transfer_unit) ──────────
  const destinationUnitOptions = useMemo(
    () => transferUnits.filter((u) => u.id !== form.unitId.value),
    [transferUnits, form.unitId.value],
  );

  const [destinationUnit, setDestinationUnit] = useState<UnitInfo | null>(null);

  useEffect(() => {
    if (!isDispatchToTransferUnit) {
      setDestinationUnit(null);
      return;
    }
    const destId = form.vehicleId.value;
    if (!destId) {
      setDestinationUnit(null);
      return;
    }

    let cancelled = false;

    const fetchDestination = async () => {
      try {
        const unitDoc = await getDoc(doc(db, "units", destId));
        if (cancelled) return;
        if (unitDoc.exists()) {
          const data = unitDoc.data();
          setDestinationUnit({
            name: data.name || "",
            currentBalance: data.currentBalance ?? 0,
            currentPrice: data.currentPrice ?? 0,
            tankSize: data.tankSize,
            fuelType: data.fuelType,
          });
        } else {
          setDestinationUnit(null);
        }
      } catch (err) {
        console.error("Failed to fetch destination unit:", err);
        setDestinationUnit(null);
      }
    };

    fetchDestination();
    return () => {
      cancelled = true;
    };
  }, [isDispatchToTransferUnit, form.vehicleId.value]);

  // ── Vehicle selection (dispatchTo === usage_vehicle) ───────────────────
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

  // ── Validation warnings ─────────────────────────────────────────────────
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

  // ── Field helpers ───────────────────────────────────────────────────────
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
      const error = validateField(fieldName, value); // validate the NEW value directly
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
          // form.vehicleId.value holds the destination transfer unit's id in this flow
          await recalcUnitTransactions(companyId, form.vehicleId.value);
        }
      } catch (err) {
        console.warn("[recalc] Post-dispense recalculation issue:", err);
      }

      // Record history from the written tx(s). Multi-batch FIFO splits write
      // several docs — merge them so app history shows the full litres and
      // final closing balance, not only the first batch slice.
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
    setSelectedUnit(null);
    setDestinationUnit(null);
    setSelectedVehicle(null);
    userTouchedKmRef.current = false;
    prevVehicleIdRef.current = "";
    didEnsureAreaRef.current = false;
    if (savedTransactionId) {
      onSuccess?.(savedTransactionId);
    }
    setSavedTransactionId(null);
  };

  // ── Steps ────────────────────────────────────────────────────────────────
  const renderStep1 = () => (
    <View style={styles.stepContent}>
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
        <View style={infoBoxStyles.container}>
          <Text style={infoBoxStyles.text}>
            Available:{" "}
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
        </View>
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
          {console.log("destinationUnitOptions:", destinationUnitOptions)}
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
            <View style={infoBoxStyles.container}>
              <Text style={infoBoxStyles.text}>
                Current:{" "}
                <Text style={infoBoxStyles.bold}>
                  {destinationUnit.currentBalance}L
                </Text>
              </Text>
              {destinationUnit.tankSize ? (
                <Text style={infoBoxStyles.textMuted}>
                  Tank Size: {destinationUnit.tankSize}L
                </Text>
              ) : null}
            </View>
          )}
        </>
      )}

      <FormInput
        label="Order Number"
        value={form.orderNumber.value}
        onChangeText={(text) => updateField("orderNumber", text)}
        onBlur={() => {}}
        placeholder="Enter order number"
        icon="receipt-outline"
        optional
      />
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContent}>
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
            <Text style={infoBoxStyles.textMuted}>
              Vehicle Type: {selectedVehicle.vehicleType}
            </Text>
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
        <View style={styles.infoCard}>
          <Ionicons
            name="information-circle-outline"
            size={24}
            color={Colors.primary}
          />
          <Text style={styles.infoText}>
            Vehicle details are not required for a stock transfer.
          </Text>
        </View>
      )}
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContent}>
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
        <Text style={infoBoxStyles.textMuted}>
          Reasons are locked to "Stock Transfer" for this dispense type.
        </Text>
      )}
    </View>
  );

  const renderStep4 = () => (
    <View style={styles.stepContent}>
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

      {warnings.length > 0 && (
        <View style={warningStyles.container}>
          {warnings.map((warning, index) => (
            <View key={index} style={warningStyles.row}>
              <Ionicons
                name="warning-outline"
                size={16}
                color={Colors.status.error}
              />
              <Text style={warningStyles.text}>{warning}</Text>
            </View>
          ))}
        </View>
      )}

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
              style={[
                styles.submitButton,
                (isSubmitting ||
                  Boolean(getQuantityBlocker(form.quantity.value))) &&
                  styles.buttonDisabled,
              ]}
              onPress={handleSubmit}
              disabled={
                isSubmitting ||
                Boolean(getQuantityBlocker(form.quantity.value))
              }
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
          style={[
            inputStyles.textInput,
            multiline && inputStyles.textInputMultiline,
          ]}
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
  container: { marginBottom: Spacing.lg },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.xs,
  },
  label: { ...Typography.bodySemiBold, color: Colors.text.primary },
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
  inputContainerFocused: { borderColor: Colors.primary, borderWidth: 2 },
  inputContainerError: { borderColor: Colors.status.error },
  inputContainerMultiline: {
    alignItems: "flex-start",
    minHeight: 100,
    paddingVertical: Spacing.sm,
  },
  icon: { marginRight: Spacing.sm },
  textInput: {
    flex: 1,
    ...Typography.body,
    color: Colors.text.primary,
    paddingVertical: Spacing.md,
    outlineStyle: "none",
  } as any,
  textInputMultiline: { paddingTop: Spacing.xs },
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
  text: { ...Typography.body, color: "#1E40AF" },
  textMuted: {
    ...Typography.caption,
    color: "#2563EB",
    marginTop: 2,
    marginBottom: Spacing.md,
  },
  bold: { fontWeight: "700" },
});

const warningStyles = StyleSheet.create({
  container: {
    backgroundColor: "#FEF9C3",
    borderColor: "#FDE68A",
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    marginBottom: Spacing.md,
  },
  row: { flexDirection: "row", alignItems: "flex-start", marginBottom: 4 },
  text: {
    ...Typography.caption,
    color: "#92400E",
    marginLeft: Spacing.xs,
    flex: 1,
  },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },
  keyboardView: { flex: 1 },
  scrollView: { flex: 1 },
  scrollContent: { padding: Spacing.lg, paddingBottom: Spacing.huge },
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
  buttonIconRight: { position: "absolute", right: Spacing.xl },
  buttonDisabled: { opacity: 0.6 },
});
