/**
 * Fuel transactions.
 *
 * Creates purchases and dispenses, keeps each unit's FIFO fuel batches in
 * step with the web app, and can replay a unit's history to rebuild its
 * balance. Stock transfers write a paired inbound transaction on the
 * destination unit.
 *
 * Public API
 * - validateVehicleKmReading — rejects a reading that goes backwards in time
 * - createTransaction — purchase, dispatch, or storage-to-transfer
 * - updateTransaction — patches fields on an existing transaction
 * - deleteTransaction — soft-deletes (isActive: false) and writes an audit row
 * - getTransactions — filtered, paged list
 * - subscribeToTransactions — live listener with the same filters
 * - recalcUnitTransactions — rebuilds running balances and FIFO lots for one unit
 * - loadFormDependencies — units, vehicles, drivers, and areas for a form
 * - fetchUnitBalance — one unit, read fresh from Firestore
 */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  startAfter,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentSnapshot,
  type QueryConstraint,
  type Unsubscribe,
} from "firebase/firestore";

import { db } from "./firebase";

// Types

export interface FuelBatch {
  batchId: string;
  quantity: number;
  price: number;
  purchaseDate: Timestamp;
  invoiceNo?: string;
  remainingQuantity: number;
}

export interface StockLot {
  quantity: number;
  price: number;
}

export interface StorageUnit {
  id: string;
  companyId: string;
  name: string;
  type: "storage" | "transfer";
  fuelType: string;
  currentBalance: number;
  currentPrice: number;
  tankSize: number;
  openingBalance: number;
  openingPrice: number;
  startingDate?: Timestamp;
  fuelBatches?: FuelBatch[];
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt?: Timestamp;
}

export interface TransactionVehicle {
  vehicleId: string;
  registration: string;
  vehicleType: string;
  currentKmReading: number;
  openingKmReading: number;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt?: Timestamp;
}

export interface TransactionUser {
  userId: string;
  name: string;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt?: Timestamp;
}

export interface Transaction {
  transactionId: string;
  companyId: string;
  type: "purchase" | "dispatch" | "transfer";
  date: Timestamp;
  time: string;
  unitId: string;
  unitType: string;
  unitName: string;
  quantity: number;
  price: number;
  amount: number;
  invoiceNo: string;
  orderNumber?: string;
  vehicleId: string;
  vehicleRegistration: string;
  vehicleType: string;
  driverId: string;
  driverName: string;
  kmHrReading?: number;
  fuelType: string;
  openingBalance: number;
  closingBalance: number;
  purpose: string;
  reasonArea: string;
  reasonDescription: string;
  reasonProduce: string;
  reason1AreaId?: string;
  reason2WorkDescriptionId?: string;
  reason3ProduceId?: string;
  stockPrice?: number;
  isActive: boolean;
  createdAt: Timestamp;
  createdBy: string;
  updatedAt: Timestamp;
  // Stock-transfer extras
  systemGenerated?: boolean;
  transferFromUnitId?: string;
  transferToUnitId?: string;
  linkedTransactionId?: string;
  importJobId?: string;
  importRowKey?: string;
}

/** Form data for creating/editing a purchase transaction */
export interface PurchaseFormData {
  type: "purchase";
  date: Date;
  /** HH:mm – kept for sorting / recalc alongside dispatches */
  time?: string;
  unitId: string;
  quantity: number;
  price: number;
  invoiceNo: string;
  orderNumber?: string;
  isActive?: boolean;
  importJobId?: string;
  importRowKey?: string;
}

/** Form data for creating/editing a dispatch transaction */
export interface DispenseFormData {
  type: "dispatch";
  date: Date;
  time: string;
  unitId: string;
  /** 'storage' | 'transfer' – derived from the selected unit */
  unitType?: "storage" | "transfer";
  quantity: number;
  orderNumber?: string;
  vehicleId: string;
  driverId?: string;
  kmHrReading?: number;
  purpose: "business" | "private";
  reason1Area?: string;
  reason2WorkDescription?: string;
  reason3Produce?: string;
  reason1AreaId?: string;
  reason2WorkDescriptionId?: string;
  reason3ProduceId?: string;
  fuelType?: string;
  isActive?: boolean;
  importJobId?: string;
  importRowKey?: string;
}

export type TransactionFormData = PurchaseFormData | DispenseFormData;

export interface TransactionFilters {
  unitId?: string;
  unitType?: "storage" | "transfer";
  vehicleId?: string;
  driverId?: string;
  type?: "purchase" | "dispatch" | "transfer";
  purpose?: "business" | "private";
  startDate?: Date;
  endDate?: Date;
  reason1AreaId?: string;
  reason2WorkDescriptionId?: string;
  reason3ProduceId?: string;
  minAmount?: number;
  maxAmount?: number;
  limit?: number;
  orderBy?: "date" | "amount" | "quantity";
  orderDirection?: "asc" | "desc";
  lastDoc?: DocumentSnapshot;
  searchTerm?: string;
}

export interface SubscriptionOptions {
  filters?: TransactionFilters;
  onUpdate: (transactions: Transaction[]) => void;
  onError?: (error: Error) => void;
}

// FIFO fuel batches. Kept in step with the web platform so both apps price
// dispenses the same way.

function initializeFuelBatches(unit: StorageUnit): FuelBatch[] {
  if (unit.fuelBatches && unit.fuelBatches.length > 0) return unit.fuelBatches;
  if (unit.currentBalance > 0) {
    return [
      {
        batchId: `initial_${unit.id}_${Date.now()}`,
        quantity: unit.currentBalance,
        price: unit.currentPrice || 0,
        purchaseDate: unit.startingDate ?? Timestamp.now(),
        remainingQuantity: unit.currentBalance,
      },
    ];
  }
  return [];
}

function addFuelBatch(
  unit: StorageUnit,
  quantity: number,
  price: number,
  invoiceNo?: string,
): { updatedBatches: FuelBatch[] } {
  const newBatch: FuelBatch = {
    batchId: `batch_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    quantity,
    price,
    purchaseDate: Timestamp.now(),
    invoiceNo,
    remainingQuantity: quantity,
  };
  return { updatedBatches: [...(unit.fuelBatches ?? []), newBatch] };
}

function consumeFuelFIFO(
  unit: StorageUnit,
  quantityToConsume: number,
): {
  updatedBatches: FuelBatch[];
  consumedBatches: Array<{ batchId: string; quantity: number; price: number }>;
  totalAmount: number;
} {
  const updatedBatches = [...(unit.fuelBatches ?? [])];
  const consumedBatches: Array<{
    batchId: string;
    quantity: number;
    price: number;
  }> = [];
  let remaining = quantityToConsume;
  let totalAmount = 0;

  for (let i = 0; i < updatedBatches.length && remaining > 0; i++) {
    const batch = updatedBatches[i];
    if (batch.remainingQuantity > 0) {
      const used = Math.min(batch.remainingQuantity, remaining);
      consumedBatches.push({
        batchId: batch.batchId,
        quantity: used,
        price: batch.price,
      });
      totalAmount += used * batch.price;
      batch.remainingQuantity -= used;
      remaining -= used;
    }
  }

  if (remaining > 0) {
    throw new Error(
      `Insufficient FIFO batch quantity. Requested: ${quantityToConsume}L, Unallocated: ${remaining}L`,
    );
  }

  return {
    updatedBatches: updatedBatches.filter((b) => b.remainingQuantity > 0),
    consumedBatches,
    totalAmount,
  };
}

function getCurrentFuelPrice(unit: StorageUnit): number {
  const available = (unit.fuelBatches ?? []).find(
    (b) => b.remainingQuantity > 0,
  );
  if (available && available.price > 0) return available.price;
  if (unit.currentPrice && unit.currentPrice > 0) return unit.currentPrice;
  throw new Error("No valid fuel price available in unit");
}

// KM reading validation

/** Calendar day only — time-of-day lives in the separate `time` (HH:mm) field. */
function startOfLocalDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function parseTimeMs(time: string | undefined): number {
  if (!time) return 0;
  const [h, m] = time.split(":").map(Number);
  return (h * 3600 + m * 60) * 1000;
}

/** Sort key for a transaction: date at local midnight + HH:mm. Avoids double-counting when `date` still carries a clock time. */
function transactionSortMillis(tx: {
  transactionAt?: { toMillis?: () => number };
  date?: { toDate?: () => Date; toMillis?: () => number };
  time?: string;
}): number {
  if (tx.transactionAt?.toMillis) return tx.transactionAt.toMillis();
  if (tx.date?.toDate) {
    return startOfLocalDay(tx.date.toDate()).getTime() + parseTimeMs(tx.time);
  }
  if (tx.date?.toMillis) return tx.date.toMillis() + parseTimeMs(tx.time);
  return parseTimeMs(tx.time);
}

/**
 * Rejects a vehicle reading that is lower than an earlier dispatch or higher
 * than a later one. Readings are ordered by calendar day plus the HH:mm field.
 * No-ops when the reading is missing or not positive.
 */
export async function validateVehicleKmReading(params: {
  companyId: string;
  vehicleId: string;
  txDate: Date;
  txTime: string;
  kmReading: number;
  excludeTransactionId?: string;
}): Promise<void> {
  const {
    companyId,
    vehicleId,
    txDate,
    txTime,
    kmReading,
    excludeTransactionId,
  } = params;
  if (!kmReading || kmReading <= 0) return;

  const snapshot = await getDocs(
    query(
      collection(db, "transactions"),
      where("companyId", "==", companyId),
      where("vehicleId", "==", vehicleId),
      where("type", "==", "dispatch"),
      where("isActive", "==", true),
    ),
  );

  const txMillis =
    startOfLocalDay(txDate).getTime() + parseTimeMs(txTime);

  const getTxMillis = (tx: any): number => transactionSortMillis(tx);

  const txs = snapshot.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((tx) => tx.id !== excludeTransactionId)
    .sort((a, b) => getTxMillis(a) - getTxMillis(b));

  let prevTx: any = null;
  let nextTx: any = null;
  for (const tx of txs) {
    const m = getTxMillis(tx);
    if (m < txMillis) prevTx = tx;
    if (m > txMillis) {
      nextTx = tx;
      break;
    }
  }

  const MIN_VALID_KM = 10;
  if (
    prevTx &&
    prevTx.kmHrReading > MIN_VALID_KM &&
    kmReading < prevTx.kmHrReading
  ) {
    throw new Error(
      `KM reading (${kmReading}) cannot be less than previous reading (${prevTx.kmHrReading})`,
    );
  }
  if (
    nextTx &&
    nextTx.kmHrReading > MIN_VALID_KM &&
    kmReading > nextTx.kmHrReading
  ) {
    throw new Error(
      `KM reading (${kmReading}) cannot exceed next reading (${nextTx.kmHrReading})`,
    );
  }
}

const stripUndefined = (obj: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));

/**
 * Creates a purchase or dispatch and updates the source unit.
 *
 * Purchases append a FIFO batch and raise the balance. Dispatches consume
 * batches oldest-first. A storage-to-transfer dispense also writes the linked
 * inbound transfer on the destination unit. A dispatch that spans more than
 * one batch returns every new transaction id.
 */
export async function createTransaction(
  companyId: string,
  formData: TransactionFormData,
  userId: string,
): Promise<string | string[]> {
  const transactionRef = doc(collection(db, "transactions"));

  const importRowKeyRef = formData.importRowKey
    ? doc(db, "companies", companyId, "importRowKeys", formData.importRowKey)
    : null;

  // Load unit
  const unitDoc = await getDoc(doc(db, "units", formData.unitId));
  if (!unitDoc.exists()) throw new Error("Storage/Transfer unit not found");
  const currentUnit = {
    ...unitDoc.data(),
    fuelBatches: initializeFuelBatches(unitDoc.data() as StorageUnit),
  } as StorageUnit;

  //  Calculate balances
  const openingBalance = currentUnit.currentBalance;
  let closingBalance: number;
  let priceUsed: number;
  let amount: number;
  let fifoResult: ReturnType<typeof consumeFuelFIFO> | undefined;
  let purchaseResult: ReturnType<typeof addFuelBatch> | undefined;
  let multipleTransactions:
    | Array<{
        quantity: number;
        price: number;
        amount: number;
        batchId: string;
        openingBalance: number;
        closingBalance: number;
      }>
    | undefined;

  if (formData.type === "purchase") {
    closingBalance = openingBalance + formData.quantity;
    if (currentUnit.tankSize && closingBalance > currentUnit.tankSize) {
      const avail = currentUnit.tankSize - openingBalance;
      throw new Error(
        `Tank capacity exceeded. Tank size: ${currentUnit.tankSize}L, Current: ${openingBalance}L, Available: ${avail}L, Requested: ${formData.quantity}L`,
      );
    }
    priceUsed = (formData as PurchaseFormData).price || 0;
    amount = formData.quantity * priceUsed;
    purchaseResult = addFuelBatch(
      currentUnit,
      formData.quantity,
      priceUsed,
      (formData as PurchaseFormData).invoiceNo,
    );
  } else {
    // dispatch
    if (formData.quantity > openingBalance) {
      throw new Error(
        `Insufficient fuel. Available: ${openingBalance}L, Requested: ${formData.quantity}L`,
      );
    }
    fifoResult = consumeFuelFIFO(currentUnit, formData.quantity);
    amount = fifoResult.totalAmount;
    priceUsed =
      fifoResult.consumedBatches.length > 0
        ? amount / formData.quantity
        : getCurrentFuelPrice(currentUnit);
    closingBalance = openingBalance - formData.quantity;

    // Build per-batch sub-transactions
    multipleTransactions = [];
    let runningBal = openingBalance;
    for (const batch of fifoResult.consumedBatches) {
      const closingBal = runningBal - batch.quantity;
      multipleTransactions.push({
        quantity: batch.quantity,
        price: batch.price,
        amount: batch.quantity * batch.price,
        batchId: batch.batchId,
        openingBalance: runningBal,
        closingBalance: closingBal,
      });
      runningBal = closingBal;
    }
  }

  // Look up vehicle / driver data
  let vehicleData: { registration: string; vehicleType: string } | null = null;
  let driverName = "";
  let isRealVehicle = false;

  const safeGet = async (ref: any) => {
    try {
      return await getDoc(ref);
    } catch {
      return null;
    }
  };

  if (formData.type === "dispatch") {
    const df = formData as DispenseFormData;
    const [vehicleDoc, driverDoc] = await Promise.all([
      df.vehicleId ? safeGet(doc(db, "vehicles", df.vehicleId)) : null,
      df.driverId ? safeGet(doc(db, "drivers", df.driverId)) : null,
    ]);

    if (vehicleDoc?.exists()) {
      isRealVehicle = true;
      const v = vehicleDoc.data() as {
        vehicleNumber: string;
        vehicleType: string;
      };
      vehicleData = {
        registration: v.vehicleNumber,
        vehicleType: v.vehicleType,
      };
    } else if (df.vehicleId) {
      const transferUnitDoc = await safeGet(doc(db, "units", df.vehicleId));
      if (transferUnitDoc?.exists()) {
        const tu = transferUnitDoc.data() as StorageUnit;
        if (tu.type === "transfer") {
          vehicleData = { registration: tu.name, vehicleType: "Transfer Unit" };
        }
      }
    }
    if (driverDoc?.exists()) {
      driverName = (driverDoc.data() as { name?: string }).name ?? "";
    }
  }

  //  Determine if this is a stock-transfer dispatch
  const df =
    formData.type === "dispatch" ? (formData as DispenseFormData) : null;
  const transferDestinationUnitId =
    df &&
    currentUnit.type === "storage" &&
    !isRealVehicle &&
    vehicleData?.vehicleType === "Transfer Unit" &&
    df.vehicleId
      ? df.vehicleId
      : null;

  const transactionTime =
    formData.type === "dispatch"
      ? formData.time
      : formData.time || new Date().toTimeString().slice(0, 5);

  //  Base transaction payload
  const baseData = {
    companyId,
    type: formData.type,
    date: Timestamp.fromDate(startOfLocalDay(formData.date)),
    time: transactionTime,
    unitId: formData.unitId,
    unitType: currentUnit.type,
    unitName: currentUnit.name,
    quantity: formData.quantity,
    price: priceUsed,
    amount,
    invoiceNo:
      formData.type === "purchase"
        ? ((formData as PurchaseFormData).invoiceNo ?? "")
        : "",
    orderNumber: formData.orderNumber ?? "",
    vehicleId: df?.vehicleId ?? "",
    vehicleRegistration: vehicleData?.registration ?? "",
    vehicleType: vehicleData?.vehicleType ?? "",
    driverId: df?.driverId ?? "",
    driverName,
    kmHrReading: df?.kmHrReading,
    fuelType: currentUnit.fuelType || "diesel",
    openingBalance,
    closingBalance,
    purpose:
      formData.type === "purchase" ? "purchase" : (df?.purpose ?? "business"),
    reasonArea: df?.reason1Area ?? "",
    reasonDescription: df?.reason2WorkDescription ?? "",
    reasonProduce: df?.reason3Produce ?? "",
    reason1AreaId: df?.reason1AreaId,
    reason2WorkDescriptionId: df?.reason2WorkDescriptionId,
    reason3ProduceId: df?.reason3ProduceId,
    stockPrice: priceUsed,
    createdAt: Timestamp.now(),
    createdBy: userId,
    updatedAt: Timestamp.now(),
    isActive: formData.isActive ?? true,
    importJobId: formData.importJobId,
    importRowKey: formData.importRowKey,
  };

  // Firestore transaction
  await runTransaction(db, async (tx) => {
    // Duplicate import guard
    if (importRowKeyRef) {
      const existing = await tx.get(importRowKeyRef);
      if (existing.exists()) {
        (transactionRef as any).isDuplicateImport = true;
        return;
      }
    }

    const destinationRef = transferDestinationUnitId
      ? doc(db, "units", transferDestinationUnitId)
      : null;
    const destinationSnap = destinationRef
      ? await tx.get(destinationRef)
      : null;
    const destinationUnit: StorageUnit | null = destinationSnap?.exists()
      ? (destinationSnap.data() as StorageUnit)
      : null;

    if (transferDestinationUnitId && !destinationUnit)
      throw new Error("Transfer unit not found");

    // Vehicle read for KM update
    const vehicleRef =
      formData.type === "dispatch" &&
      isRealVehicle &&
      df?.vehicleId &&
      df.kmHrReading !== undefined &&
      df.kmHrReading !== null
        ? doc(db, "vehicles", df.vehicleId)
        : null;
    const existingVehicleSnap = vehicleRef ? await tx.get(vehicleRef) : null;
    const existingVehicleData = existingVehicleSnap?.exists()
      ? (existingVehicleSnap.data() as Record<string, unknown>)
      : undefined;
    const existingOpeningKm =
      typeof existingVehicleData?.openingKmReading === "number"
        ? existingVehicleData.openingKmReading
        : undefined;
    const existingCurrentKm =
      typeof existingVehicleData?.currentKmReading === "number"
        ? existingVehicleData.currentKmReading
        : undefined;

    let dispatchBaseId = transactionRef.id;

    // Multi-batch dispatch
    if (
      formData.type === "dispatch" &&
      multipleTransactions &&
      multipleTransactions.length > 1
    ) {
      const transactionIds: string[] = [];
      let destRunning = destinationUnit?.currentBalance ?? 0;

      multipleTransactions.forEach((batchTx, index) => {
        const batchRef = doc(collection(db, "transactions"));
        tx.set(
          batchRef,
          stripUndefined({
            ...baseData,
            quantity: batchTx.quantity,
            price: batchTx.price,
            stockPrice: batchTx.price,
            amount: batchTx.amount,
            openingBalance: batchTx.openingBalance,
            closingBalance: batchTx.closingBalance,
            orderNumber: `${formData.orderNumber ?? ""}_batch_${index + 1}`,
            transactionId: batchRef.id,
          }),
        );
        transactionIds.push(batchRef.id);

        if (transferDestinationUnitId && destinationUnit) {
          const transferRef = doc(collection(db, "transactions"));
          const destOpen = destRunning;
          const destClose = destRunning + batchTx.quantity;
          destRunning = destClose;
          tx.set(
            transferRef,
            stripUndefined({
              ...baseData,
              type: "transfer",
              unitId: transferDestinationUnitId,
              unitType: "transfer",
              unitName: destinationUnit.name,
              quantity: batchTx.quantity,
              price: batchTx.price,
              stockPrice: batchTx.price,
              amount: batchTx.amount,
              openingBalance: destOpen,
              closingBalance: destClose,
              invoiceNo: "",
              vehicleId: "",
              vehicleRegistration: "",
              vehicleType: "",
              driverId: "",
              driverName: "",
              purpose: "purchase",
              reasonArea: "Stock Transfer",
              reasonDescription: "Stock Transfer",
              reasonProduce: "Stock Transfer",
              reason1AreaId: undefined,
              reason2WorkDescriptionId: undefined,
              reason3ProduceId: undefined,
              systemGenerated: true,
              transferFromUnitId: formData.unitId,
              transferToUnitId: transferDestinationUnitId,
              linkedTransactionId: batchRef.id,
              transactionId: transferRef.id,
            }),
          );
        }
      });

      if (transactionIds.length > 0) dispatchBaseId = transactionIds[0];
      if (importRowKeyRef) {
        tx.set(
          importRowKeyRef,
          stripUndefined({
            companyId,
            importJobId: formData.importJobId,
            importRowKey: formData.importRowKey,
            createdAt: Timestamp.now(),
            createdBy: userId,
            type: formData.type,
            unitId: formData.unitId,
            date: Timestamp.fromDate(startOfLocalDay(formData.date)),
            transactionIds,
          }),
        );
      }
      (transactionRef as any).multipleIds = transactionIds;
    } else {
      // Purchase or single-batch dispense
      tx.set(
        transactionRef,
        stripUndefined({ ...baseData, transactionId: transactionRef.id }),
      );

      if (transferDestinationUnitId && destinationUnit) {
        const transferRef = doc(collection(db, "transactions"));
        const destOpen = destinationUnit.currentBalance ?? 0;
        const destClose = destOpen + formData.quantity;

        if (destinationUnit.tankSize && destClose > destinationUnit.tankSize) {
          throw new Error(
            `Tank capacity exceeded. Tank size: ${destinationUnit.tankSize}L, Current: ${destOpen}L, Requested: ${formData.quantity}L`,
          );
        }

        tx.set(
          transferRef,
          stripUndefined({
            ...baseData,
            type: "transfer",
            unitId: transferDestinationUnitId,
            unitType: "transfer",
            unitName: destinationUnit.name,
            quantity: formData.quantity,
            openingBalance: destOpen,
            closingBalance: destClose,
            invoiceNo: "",
            vehicleId: "",
            vehicleRegistration: "",
            vehicleType: "",
            driverId: "",
            driverName: "",
            purpose: "purchase",
            reasonArea: "Stock Transfer",
            reasonDescription: "Stock Transfer",
            reasonProduce: "Stock Transfer",
            reason1AreaId: undefined,
            reason2WorkDescriptionId: undefined,
            reason3ProduceId: undefined,
            systemGenerated: true,
            transferFromUnitId: formData.unitId,
            transferToUnitId: transferDestinationUnitId,
            linkedTransactionId: transactionRef.id,
            transactionId: transferRef.id,
          }),
        );
      }

      if (importRowKeyRef) {
        tx.set(
          importRowKeyRef,
          stripUndefined({
            companyId,
            importJobId: formData.importJobId,
            importRowKey: formData.importRowKey,
            createdAt: Timestamp.now(),
            createdBy: userId,
            type: formData.type,
            unitId: formData.unitId,
            date: Timestamp.fromDate(startOfLocalDay(formData.date)),
            transactionIds: [transactionRef.id],
          }),
        );
      }
    }

    // Update source unit balance + FIFO batches
    const updatedBatches =
      formData.type === "purchase"
        ? purchaseResult!.updatedBatches
        : fifoResult!.updatedBatches;

    tx.update(doc(db, "units", formData.unitId), {
      currentBalance: closingBalance,
      fuelBatches: updatedBatches,
      updatedAt: Timestamp.now(),
    });

    // Update destination unit (stock transfer)
    if (transferDestinationUnitId && destinationUnit && destinationRef) {
      const destCurrentBalance = destinationUnit.currentBalance ?? 0;
      const projectedDestBalance = destCurrentBalance + formData.quantity;
      const existingDestBatches = [...(destinationUnit.fuelBatches ?? [])];
      const now = Timestamp.now();
      const batchesToAdd =
        fifoResult && fifoResult.consumedBatches.length > 0
          ? fifoResult.consumedBatches
          : [
              {
                batchId: "transfer",
                quantity: formData.quantity,
                price: priceUsed,
              },
            ];

      batchesToAdd.forEach((b, i) => {
        const qty = Number(b.quantity ?? 0);
        if (qty <= 0) return;
        existingDestBatches.push({
          batchId: `transfer_${dispatchBaseId}_${i + 1}`,
          quantity: qty,
          price: Number(b.price ?? priceUsed ?? 0),
          purchaseDate: now,
          invoiceNo: formData.orderNumber,
          remainingQuantity: qty,
        });
      });

      tx.update(destinationRef, {
        currentBalance: projectedDestBalance,
        fuelBatches: existingDestBatches,
        updatedAt: Timestamp.now(),
      });
    }

    // Vehicle KM reading
    if (
      vehicleRef &&
      df?.kmHrReading !== undefined &&
      df.kmHrReading !== null
    ) {
      tx.update(vehicleRef, {
        ...(existingOpeningKm === undefined && existingCurrentKm !== undefined
          ? { openingKmReading: existingCurrentKm }
          : {}),
        currentKmReading: df.kmHrReading,
        updatedAt: Timestamp.now(),
      });
    }

    // Company monthly totals
    const yearMonth = formData.date.toISOString().slice(0, 7);
    const companyRef = doc(db, "companies", companyId);
    tx.update(companyRef, {
      [`currentBalances.${formData.unitId}`]: {
        unitId: formData.unitId,
        unitName: currentUnit.name,
        unitType: currentUnit.type,
        balance: closingBalance,
        price: priceUsed,
        lastUpdated: Timestamp.now(),
      },
      [`monthlyAggregates.${yearMonth}.totalPurchases`]: increment(
        formData.type === "purchase" ? amount : 0,
      ),
      [`monthlyAggregates.${yearMonth}.totalDispenses`]: increment(
        formData.type === "dispatch" ? amount : 0,
      ),
      [`monthlyAggregates.${yearMonth}.totalAmount`]: increment(amount),
      [`monthlyAggregates.${yearMonth}.transactionCount`]: increment(1),
      "transactionSummary.totalTransactions": increment(1),
      "transactionSummary.totalAmount": increment(amount),
      "transactionSummary.lastTransactionAt": Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
  });

  if ((transactionRef as any).isDuplicateImport)
    throw new Error("IMPORT_DUPLICATE");

  if (
    formData.type === "dispatch" &&
    multipleTransactions &&
    multipleTransactions.length > 1
  ) {
    return (transactionRef as any).multipleIds as string[];
  }
  return transactionRef.id;
}

/** Patches the given fields on an existing transaction and stamps updatedBy. */
export async function updateTransaction(
  companyId: string,
  transactionId: string,
  updates: Partial<TransactionFormData> & Record<string, unknown>,
  userId: string,
): Promise<void> {
  const txRef = doc(db, "transactions", transactionId);
  const txSnap = await getDoc(txRef);
  if (!txSnap.exists()) throw new Error("Transaction not found");

  const updateData = stripUndefined({
    ...(updates as Record<string, unknown>),
    updatedAt: Timestamp.now(),
    updatedBy: userId,
  });

  await updateDoc(txRef, updateData);
}

/** Soft-deletes a transaction (isActive: false) and writes an audit-trail row. */
export async function deleteTransaction(
  companyId: string,
  transactionId: string,
  userId: string,
): Promise<void> {
  const txRef = doc(db, "transactions", transactionId);
  const txSnap = await getDoc(txRef);
  if (!txSnap.exists()) throw new Error("Transaction not found");

  await runTransaction(db, async (tx) => {
    tx.update(txRef, { isActive: false, updatedAt: Timestamp.now() });

    // Audit
    const auditRef = doc(collection(db, "companies", companyId, "auditTrail"));
    tx.set(auditRef, {
      action: "DELETE_TRANSACTION",
      entityType: "transaction",
      entityId: transactionId,
      userId,
      timestamp: Timestamp.now(),
      details: { deletedTransaction: txSnap.data() },
    });
  });
}

/** Returns a page of active transactions for a company, with the filters on TransactionFilters. */
export async function getTransactions(
  companyId: string,
  filters: TransactionFilters = {},
): Promise<{
  transactions: Transaction[];
  hasMore: boolean;
  lastDoc?: DocumentSnapshot;
}> {
  const constraints: QueryConstraint[] = [];

  if (filters.unitId) constraints.push(where("unitId", "==", filters.unitId));
  if (filters.unitType)
    constraints.push(where("unitType", "==", filters.unitType));
  if (filters.vehicleId)
    constraints.push(where("vehicleId", "==", filters.vehicleId));
  if (filters.driverId)
    constraints.push(where("driverId", "==", filters.driverId));
  if (filters.type) constraints.push(where("type", "==", filters.type));
  if (filters.purpose)
    constraints.push(where("purpose", "==", filters.purpose));
  if (filters.reason1AreaId)
    constraints.push(where("reason1AreaId", "==", filters.reason1AreaId));
  if (filters.reason2WorkDescriptionId)
    constraints.push(
      where("reason2WorkDescriptionId", "==", filters.reason2WorkDescriptionId),
    );
  if (filters.reason3ProduceId)
    constraints.push(where("reason3ProduceId", "==", filters.reason3ProduceId));
  if (filters.startDate)
    constraints.push(
      where("date", ">=", Timestamp.fromDate(filters.startDate)),
    );
  if (filters.endDate) {
    const endOfDay = new Date(filters.endDate);
    endOfDay.setHours(23, 59, 59, 999);
    constraints.push(where("date", "<=", Timestamp.fromDate(endOfDay)));
  }

  const orderField = filters.orderBy ?? "date";
  const orderDir = filters.orderDirection ?? "desc";
  constraints.push(orderBy(orderField, orderDir));

  if (filters.lastDoc) constraints.push(startAfter(filters.lastDoc));

  const queryLimit = filters.limit ?? 100;
  constraints.push(limit(queryLimit + 1));

  const snapshot = await getDocs(
    query(
      collection(db, "transactions"),
      where("companyId", "==", companyId),
      where("isActive", "==", true),
      ...constraints,
    ),
  );

  let transactions = snapshot.docs
    .map((d) => ({ ...d.data(), transactionId: d.id }) as Transaction)
    .filter(
      (t) =>
        t.type === "purchase" || t.type === "dispatch" || t.type === "transfer",
    );

  // Amount range filter (client-side)
  if (filters.minAmount !== undefined)
    transactions = transactions.filter((t) => t.amount >= filters.minAmount!);
  if (filters.maxAmount !== undefined)
    transactions = transactions.filter((t) => t.amount <= filters.maxAmount!);

  // Text search (client-side)
  if (filters.searchTerm) {
    const term = filters.searchTerm.toLowerCase();
    transactions = transactions.filter(
      (t) =>
        t.driverName?.toLowerCase().includes(term) ||
        t.vehicleRegistration?.toLowerCase().includes(term) ||
        t.orderNumber?.toLowerCase().includes(term) ||
        t.invoiceNo?.toLowerCase().includes(term) ||
        t.unitName?.toLowerCase().includes(term),
    );
  }

  // Sort by calendar date + HH:mm (not raw date Timestamp clock time)
  transactions.sort((a, b) => {
    const da = transactionSortMillis(a);
    const db_ = transactionSortMillis(b);
    return orderDir === "desc" ? db_ - da : da - db_;
  });

  return {
    transactions: transactions.slice(0, queryLimit),
    hasMore: snapshot.docs.length > queryLimit,
    lastDoc: snapshot.docs[queryLimit - 1],
  };
}

/** Live listener. Calls onUpdate with the current active transactions whenever they change. */
export function subscribeToTransactions(
  companyId: string,
  options: SubscriptionOptions,
): Unsubscribe {
  const constraints: QueryConstraint[] = [];
  const filters = options.filters ?? {};

  if (filters.unitId) constraints.push(where("unitId", "==", filters.unitId));
  if (filters.unitType)
    constraints.push(where("unitType", "==", filters.unitType));
  if (filters.vehicleId)
    constraints.push(where("vehicleId", "==", filters.vehicleId));
  if (filters.type) constraints.push(where("type", "==", filters.type));
  if (filters.startDate)
    constraints.push(
      where("date", ">=", Timestamp.fromDate(filters.startDate)),
    );
  if (filters.endDate) {
    const endOfDay = new Date(filters.endDate);
    endOfDay.setHours(23, 59, 59, 999);
    constraints.push(where("date", "<=", Timestamp.fromDate(endOfDay)));
  }

  const orderDir = filters.orderDirection ?? "desc";
  constraints.push(orderBy(filters.orderBy ?? "date", orderDir));
  if (filters.limit) constraints.push(limit(filters.limit));

  const q = query(
    collection(db, "transactions"),
    where("companyId", "==", companyId),
    where("isActive", "==", true),
    ...constraints,
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const transactions = snapshot.docs
        .map((d) => ({ ...d.data(), transactionId: d.id }) as Transaction)
        .filter(
          (t) =>
            t.type === "purchase" ||
            t.type === "dispatch" ||
            t.type === "transfer",
        )
        .sort((a, b) => {
          const da = transactionSortMillis(a);
          const db_ = transactionSortMillis(b);
          return orderDir === "desc" ? db_ - da : da - db_;
        });
      options.onUpdate(transactions);
    },
    (error) => options.onError?.(error),
  );
}

/**
 * Replays a unit's active transactions in time order and rewrites each
 * running balance, price, and the unit's FIFO batches.
 */
export async function recalcUnitTransactions(
  companyId: string,
  unitId: string,
): Promise<void> {
  const snapshot = await getDocs(
    query(
      collection(db, "transactions"),
      where("companyId", "==", companyId),
      where("unitId", "==", unitId),
      where("isActive", "==", true),
    ),
  );
  if (snapshot.empty) return;

  const unitSnap = await getDoc(doc(db, "units", unitId));
  if (!unitSnap.exists()) return;

  const unitData = unitSnap.data();
  let runningBalance: number =
    unitData.openingBalance ?? unitData.currentBalance ?? 0;
  const fifoQueue: StockLot[] = [];
  if (runningBalance > 0) {
    fifoQueue.push({
      quantity: runningBalance,
      price: unitData.openingPrice ?? unitData.currentPrice ?? 0,
    });
  }

  const parseBatchOrder = (o: unknown): number => {
    if (typeof o !== "string") return Infinity;
    const m = o.match(/_batch_(\d+)/i);
    return m ? Number(m[1]) : Infinity;
  };

  const transactions = snapshot.docs
    .map((d) => ({ id: d.id, ...d.data() }) as any)
    .sort((a: any, b: any) => {
      const ta = transactionSortMillis(a);
      const tb = transactionSortMillis(b);
      if (ta !== tb) return ta - tb;
      const ab = parseBatchOrder(a.orderNumber);
      const bb = parseBatchOrder(b.orderNumber);
      if (ab !== bb) return ab - bb;
      return String(a.id).localeCompare(String(b.id));
    });

  let batch = writeBatch(db);
  let opCount = 0;
  const MAX_OPS = 450;

  for (const tx of transactions) {
    const txRef = doc(db, "transactions", tx.id);
    const opening = runningBalance;
    let stockPriceUpdate: number | undefined;

    if (tx.type === "purchase" || tx.type === "transfer") {
      if (tx.quantity <= 0) continue;
      fifoQueue.push({ quantity: tx.quantity, price: tx.price || 0 });
      runningBalance += tx.quantity;
    }

    if (tx.type === "dispatch") {
      if (tx.quantity <= 0) continue;
      let remaining = tx.quantity;
      let weightedCost = 0;
      let consumed = 0;

      while (remaining > 0 && fifoQueue.length > 0) {
        const lot = fifoQueue[0];
        const used = Math.min(lot.quantity, remaining);
        weightedCost += used * lot.price;
        consumed += used;
        lot.quantity -= used;
        remaining -= used;
        if (lot.quantity <= 0) fifoQueue.shift();
      }

      if (remaining > 0) fifoQueue.length = 0;
      stockPriceUpdate = consumed > 0 ? weightedCost / consumed : 0;
      runningBalance -= tx.quantity;
    }

    if (runningBalance < 0) runningBalance = 0;

    const update: Record<string, unknown> = {
      openingBalance: opening,
      closingBalance: runningBalance,
      updatedAt: new Date(),
    };
    if (stockPriceUpdate !== undefined) update.stockPrice = stockPriceUpdate;

    batch.update(txRef, update);
    opCount += 1;
    if (opCount >= MAX_OPS) {
      await batch.commit();
      batch = writeBatch(db);
      opCount = 0;
    }
  }

  const lastPrice =
    fifoQueue.length > 0
      ? fifoQueue[0].price
      : (unitData.openingPrice ?? unitData.currentPrice ?? 0);
  const rebuiltBatches: FuelBatch[] = fifoQueue.map((lot, i) => ({
    batchId: `recalc_${unitId}_lot_${i}_${Date.now()}`,
    quantity: lot.quantity,
    price: lot.price,
    purchaseDate: Timestamp.now(),
    remainingQuantity: lot.quantity,
  }));

  batch.update(doc(db, "units", unitId), {
    currentBalance: runningBalance,
    currentPrice: lastPrice,
    fuelBatches: rebuiltBatches,
    updatedAt: new Date(),
  });

  await batch.commit();
}

export interface FormDependencies {
  storageUnits: StorageUnit[];
  transferUnits: StorageUnit[];
  vehicles: TransactionVehicle[];
  drivers: TransactionUser[];
  areas: Array<{ id: string; name: string }>;
}

export async function loadFormDependencies(
  companyId: string,
): Promise<FormDependencies> {
  const [unitsSnap, vehiclesSnap, driversSnap, areasSnap] = await Promise.all([
    getDocs(
      query(
        collection(db, "units"),
        where("companyId", "==", companyId),
        where("isActive", "==", true),
      ),
    ),
    getDocs(
      query(
        collection(db, "vehicles"),
        where("companyId", "==", companyId),
        where("isActive", "==", true),
      ),
    ),
    getDocs(
      query(
        collection(db, "drivers"),
        where("companyId", "==", companyId),
        where("isActive", "==", true),
      ),
    ),
    getDocs(
      query(
        collection(db, "areas"),
        where("companyId", "==", companyId),
        where("isActive", "==", true),
      ),
    ),
  ]);

  const allUnits: StorageUnit[] = unitsSnap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<StorageUnit, "id">),
  }));

  const vehicles: TransactionVehicle[] = vehiclesSnap.docs.map((d) => {
    const data = d.data();
    return {
      vehicleId: d.id,
      registration: data.vehicleNumber,
      vehicleType: data.vehicleType,
      currentKmReading: data.currentKmReading ?? 0,
      openingKmReading: data.openingKmReading ?? 0,
      isActive: data.isActive,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    };
  });

  const drivers: TransactionUser[] = driversSnap.docs.map((d) => {
    const data = d.data();
    return {
      userId: data.userId ?? d.id,
      name: data.name,
      isActive: data.isActive,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    };
  });

  const areas = areasSnap.docs.map((d) => ({
    id: d.id,
    name: d.data().name as string,
  }));

  return {
    storageUnits: allUnits.filter((u) => u.type === "storage"),
    transferUnits: allUnits.filter((u) => u.type === "transfer"),
    vehicles,
    drivers,
    areas,
  };
}

/**
 * Fetch a fresh unit balance directly from Firestore.
 * Use this to populate the Opening Balance field when a unit is selected.
 */
export async function fetchUnitBalance(
  unitId: string,
): Promise<StorageUnit | null> {
  const snap = await getDoc(doc(db, "units", unitId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<StorageUnit, "id">) };
}
