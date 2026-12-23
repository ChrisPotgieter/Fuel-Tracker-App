/**
 * History written beside purchases and dispenses.
 *
 * Each record lives in the top-level `history` collection and stores a
 * snapshot of the transaction at that moment. Call the record helpers after
 * createTransaction, updateTransaction, or deleteTransaction.
 *
 *   history/{historyId}
 */

import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  Timestamp,
  where,
  writeBatch,
  type DocumentSnapshot,
  type QueryConstraint,
} from "firebase/firestore";

import { db } from "./firebase";
import type { DispenseFormData, PurchaseFormData, Transaction, TransactionFormData } from "./transactionService";

export type HistoryEventType =
  | "PURCHASE_CREATED"
  | "DISPATCH_CREATED"
  | "TRANSACTION_UPDATED"
  | "TRANSACTION_DELETED";

export interface HistorySnapshot {
  quantity: number;
  price: number;
  amount: number;
  openingBalance: number;
  closingBalance: number;
  unitId: string;
  unitName: string;
  unitType: string;
  fuelType: string;
  invoiceNo?: string;
  orderNumber?: string;
  // Dispatch-only
  vehicleId?: string;
  vehicleRegistration?: string;
  driverId?: string;
  driverName?: string;
  kmHrReading?: number;
  purpose?: string;
  reasonArea?: string;
  reasonDescription?: string;
  reasonProduce?: string;
}

export interface HistoryRecord {
  historyId: string;
  companyId: string;
  eventType: HistoryEventType;
  /** ISO-8601 YYY-MM of the transaction date – for easy monthly queries */
  yearMonth: string;
  transactionId: string;
  /** Present when a dispatch spans multiple FIFO batches */
  transactionIds?: string[];
  transactionType: "purchase" | "dispatch" | "transfer";
  transactionDate: Timestamp;
  transactionTime: string;
  snapshot: HistorySnapshot;
  /** Field-level diff when eventType === 'TRANSACTION_UPDATED' */
  changes?: Record<string, { before: unknown; after: unknown }>;
  createdAt: Timestamp;
  createdBy: string;
}

export interface HistoryFilters {
  eventType?: HistoryEventType;
  unitId?: string;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  lastDoc?: DocumentSnapshot;
}

const stripUndefined = (
  obj: Record<string, unknown>,
): Record<string, unknown> =>
  Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));

function buildSnapshot(tx: Transaction): HistorySnapshot {
  return stripUndefined({
    quantity: tx.quantity,
    price: tx.price,
    amount: tx.amount,
    openingBalance: tx.openingBalance,
    closingBalance: tx.closingBalance,
    unitId: tx.unitId,
    unitName: tx.unitName,
    unitType: tx.unitType,
    fuelType: tx.fuelType,
    invoiceNo: tx.invoiceNo || undefined,
    orderNumber: tx.orderNumber || undefined,
    vehicleId: tx.vehicleId || undefined,
    vehicleRegistration: tx.vehicleRegistration || undefined,
    driverId: tx.driverId || undefined,
    driverName: tx.driverName || undefined,
    kmHrReading: tx.kmHrReading,
    purpose: tx.purpose || undefined,
    reasonArea: tx.reasonArea || undefined,
    reasonDescription: tx.reasonDescription || undefined,
    reasonProduce: tx.reasonProduce || undefined,
  }) as unknown as HistorySnapshot;
}

function buildSnapshotFromForm(
  formData: TransactionFormData,
  unitName: string,
  unitType: string,
  fuelType: string,
  openingBalance: number,
  closingBalance: number,
  price: number,
  amount: number,
): HistorySnapshot {
  const isPurchase = formData.type === "purchase";
  const df = isPurchase ? null : (formData as DispenseFormData);
  const pf = isPurchase ? (formData as PurchaseFormData) : null;

  return stripUndefined({
    quantity: formData.quantity,
    price,
    amount,
    openingBalance,
    closingBalance,
    unitId: formData.unitId,
    unitName,
    unitType,
    fuelType,
    invoiceNo: pf?.invoiceNo || undefined,
    orderNumber: formData.orderNumber || undefined,
    vehicleId: df?.vehicleId || undefined,
    driverId: df?.driverId || undefined,
    kmHrReading: df?.kmHrReading,
    purpose: df?.purpose || undefined,
    reasonArea: df?.reason1Area || undefined,
    reasonDescription: df?.reason2WorkDescription || undefined,
    reasonProduce: df?.reason3Produce || undefined,
  }) as unknown as HistorySnapshot;
}

/** Writes a PURCHASE_CREATED or DISPATCH_CREATED row from a saved transaction. */
export async function recordTransactionHistory(params: {
  companyId: string;
  transaction: Transaction;
  transactionId: string;
  transactionIds?: string[];
  userId: string;
}): Promise<string> {
  const { companyId, transaction, transactionId, transactionIds, userId } =
    params;

  const eventType: HistoryEventType =
    transaction.type === "purchase" ? "PURCHASE_CREATED" : "DISPATCH_CREATED";

  const historyRef = doc(collection(db, "history"));

  const record: Omit<HistoryRecord, "historyId"> = stripUndefined({
    companyId,
    eventType,
    yearMonth: (transaction.date as Timestamp)
      .toDate()
      .toISOString()
      .slice(0, 7),
    transactionId,
    transactionIds:
      transactionIds && transactionIds.length > 1 ? transactionIds : undefined,
    transactionType: transaction.type,
    transactionDate: transaction.date as Timestamp,
    transactionTime: transaction.time,
    snapshot: buildSnapshot(transaction),
    createdAt: Timestamp.now(),
    createdBy: userId,
  }) as Omit<HistoryRecord, "historyId">;

  const batch = writeBatch(db);
  batch.set(historyRef, { ...record, historyId: historyRef.id });
  await batch.commit();

  return historyRef.id;
}

/** Same as recordTransactionHistory, built from form values when the saved document is not loaded yet. */
export async function recordTransactionHistoryFromForm(params: {
  companyId: string;
  formData: TransactionFormData;
  transactionId: string;
  transactionIds?: string[];
  unitName: string;
  unitType: string;
  fuelType: string;
  openingBalance: number;
  closingBalance: number;
  price: number;
  amount: number;
  userId: string;
}): Promise<string> {
  const {
    companyId,
    formData,
    transactionId,
    transactionIds,
    unitName,
    unitType,
    fuelType,
    openingBalance,
    closingBalance,
    price,
    amount,
    userId,
  } = params;

  const eventType: HistoryEventType =
    formData.type === "purchase" ? "PURCHASE_CREATED" : "DISPATCH_CREATED";

  const historyRef = doc(collection(db, "history"));

  const record: Omit<HistoryRecord, "historyId"> = stripUndefined({
    companyId,
    eventType,
    yearMonth: formData.date.toISOString().slice(0, 7),
    transactionId,
    transactionIds:
      transactionIds && transactionIds.length > 1 ? transactionIds : undefined,
    transactionType: formData.type,
    transactionDate: Timestamp.fromDate(formData.date),
    transactionTime:
      formData.type === "dispatch"
        ? formData.time
        : formData.time || new Date().toTimeString().slice(0, 5),
    snapshot: buildSnapshotFromForm(
      formData,
      unitName,
      unitType,
      fuelType,
      openingBalance,
      closingBalance,
      price,
      amount,
    ),
    createdAt: Timestamp.now(),
    createdBy: userId,
  }) as Omit<HistoryRecord, "historyId">;

  const batch = writeBatch(db);
  batch.set(historyRef, { ...record, historyId: historyRef.id });
  await batch.commit();

  return historyRef.id;
}

/** Writes a TRANSACTION_UPDATED row plus a field-by-field before/after diff. */
export async function recordUpdateHistory(params: {
  companyId: string;
  transactionId: string;
  transactionType: "purchase" | "dispatch" | "transfer";
  transactionDate: Timestamp;
  transactionTime: string;
  before: Partial<Transaction>;
  after: Partial<Transaction>;
  userId: string;
}): Promise<string> {
  const {
    companyId,
    transactionId,
    transactionType,
    transactionDate,
    transactionTime,
    before,
    after,
    userId,
  } = params;

  // Build a field-level diff (only include keys that actually changed)
  const changes: Record<string, { before: unknown; after: unknown }> = {};
  const allKeys = new Set([
    ...Object.keys(before),
    ...Object.keys(after),
  ]) as Set<keyof Transaction>;

  for (const key of allKeys) {
    const bVal = (before as Record<string, unknown>)[key as string];
    const aVal = (after as Record<string, unknown>)[key as string];
    // Simple equality check – good enough for primitives and Timestamps
    const bStr =
      bVal instanceof Timestamp ? bVal.toMillis() : JSON.stringify(bVal);
    const aStr =
      aVal instanceof Timestamp ? aVal.toMillis() : JSON.stringify(aVal);
    if (bStr !== aStr) {
      changes[key as string] = { before: bVal, after: aVal };
    }
  }

  const historyRef = doc(collection(db, "history"));

  const record: Omit<HistoryRecord, "historyId"> = {
    companyId,
    eventType: "TRANSACTION_UPDATED",
    yearMonth: transactionDate.toDate().toISOString().slice(0, 7),
    transactionId,
    transactionType,
    transactionDate,
    transactionTime,
    snapshot: buildSnapshot(after as Transaction),
    changes,
    createdAt: Timestamp.now(),
    createdBy: userId,
  };

  const batch = writeBatch(db);
  batch.set(historyRef, { ...record, historyId: historyRef.id });
  await batch.commit();

  return historyRef.id;
}

/** Writes a TRANSACTION_DELETED row from the transaction as it was before the soft delete. */
export async function recordDeleteHistory(params: {
  companyId: string;
  transaction: Transaction;
  userId: string;
}): Promise<string> {
  const { companyId, transaction, userId } = params;

  const historyRef = doc(collection(db, "history"));

  const record: Omit<HistoryRecord, "historyId"> = {
    companyId,
    eventType: "TRANSACTION_DELETED",
    yearMonth: (transaction.date as Timestamp)
      .toDate()
      .toISOString()
      .slice(0, 7),
    transactionId: transaction.transactionId,
    transactionType: transaction.type,
    transactionDate: transaction.date as Timestamp,
    transactionTime: transaction.time,
    snapshot: buildSnapshot(transaction),
    createdAt: Timestamp.now(),
    createdBy: userId,
  };

  const batch = writeBatch(db);
  batch.set(historyRef, { ...record, historyId: historyRef.id });
  await batch.commit();

  return historyRef.id;
}

/** Pages history for one company. Optional filters: event type, unit, and date range. */
export async function getHistory(
  companyId: string,
  filters: HistoryFilters = {},
): Promise<{
  records: HistoryRecord[];
  hasMore: boolean;
  lastDoc?: DocumentSnapshot;
}> {
  const ref = collection(db, "history");
  const constraints: QueryConstraint[] = [];

  if (filters.eventType)
    constraints.push(where("eventType", "==", filters.eventType));
  if (filters.unitId)
    constraints.push(where("snapshot.unitId", "==", filters.unitId));
  if (filters.startDate)
    constraints.push(
      where("transactionDate", ">=", Timestamp.fromDate(filters.startDate)),
    );
  if (filters.endDate) {
    const end = new Date(filters.endDate);
    end.setHours(23, 59, 59, 999);
    constraints.push(where("transactionDate", "<=", Timestamp.fromDate(end)));
  }

  constraints.push(orderBy("createdAt", "desc"));

  if (filters.lastDoc) {
    constraints.push(filters.lastDoc as unknown as QueryConstraint);
  }

  const pageSize = filters.limit ?? 50;
  constraints.push(limit(pageSize + 1));

  const snapshot = await getDocs(query(ref, ...constraints));
  const records = snapshot.docs
    .slice(0, pageSize)
    .map((d) => ({ ...d.data(), historyId: d.id }) as HistoryRecord);

  return {
    records,
    hasMore: snapshot.docs.length > pageSize,
    lastDoc: snapshot.docs[pageSize - 1],
  };
}

export interface CompanyHistoryFilters {
  unitType?: "storage" | "transfer";
  eventType?: HistoryEventType;
  limit?: number;
  lastDoc?: DocumentSnapshot;
}

/**
 * Pages one company's history, newest first.
 * `unitType` filters the nested snapshot (storage vs transfer) used by the home screen.
 */
export async function getCompanyHistory(
  companyId: string,
  filters: CompanyHistoryFilters = {},
): Promise<{
  records: HistoryRecord[];
  hasMore: boolean;
  lastDoc?: DocumentSnapshot;
}> {
  const ref = collection(db, "history");
  const constraints: QueryConstraint[] = [where("companyId", "==", companyId)];

  if (filters.unitType) {
    // dot-path filter into the nested snapshot map
    constraints.push(where("snapshot.unitType", "==", filters.unitType));
  }
  if (filters.eventType) {
    constraints.push(where("eventType", "==", filters.eventType));
  }

  constraints.push(orderBy("createdAt", "desc"));
  if (filters.lastDoc) constraints.push(startAfter(filters.lastDoc));

  const pageSize = filters.limit ?? 20;
  constraints.push(limit(pageSize + 1));

  const snapshot = await getDocs(query(ref, ...constraints));
  const records = snapshot.docs
    .slice(0, pageSize)
    .map((d) => ({ ...d.data(), historyId: d.id }) as HistoryRecord);

  return {
    records,
    hasMore: snapshot.docs.length > pageSize,
    lastDoc: snapshot.docs[Math.min(pageSize, snapshot.docs.length) - 1],
  };
}
