/**
 * App services.
 *
 * Firebase setup, sign-in, company lookups, fuel transactions, and the
 * history written beside those transactions. UI code should import from
 * this barrel instead of reaching into a single file.
 */

export { default as AuthService } from "./authService";
export { app, auth, db } from "./firebase";
export {
  getCompanyHistory,
  getHistory,
  recordDeleteHistory,
  recordTransactionHistory,
  recordTransactionHistoryFromForm,
  recordUpdateHistory,
} from "./historyService";
export type {
  CompanyHistoryFilters,
  HistoryEventType,
  HistoryFilters,
  HistoryRecord,
  HistorySnapshot,
} from "./historyService";
export { loadLookups, useLookupStore } from "./lookupService";
export type { LookupOption } from "./lookupService";
export {
  createTransaction,
  deleteTransaction,
  fetchUnitBalance,
  getTransactions,
  loadFormDependencies,
  recalcUnitTransactions,
  subscribeToTransactions,
  updateTransaction,
  validateVehicleKmReading,
} from "./transactionService";
export type {
  DispenseFormData,
  FormDependencies,
  FuelBatch,
  PurchaseFormData,
  StockLot,
  StorageUnit,
  SubscriptionOptions,
  Transaction,
  TransactionFilters,
  TransactionFormData,
  TransactionUser,
  TransactionVehicle,
} from "./transactionService";
