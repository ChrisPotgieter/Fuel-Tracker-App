/**
 * Company lookup data for the purchase and dispense forms.
 *
 * Vehicles, drivers, units, and areas are Firestore collections filtered by
 * companyId. Work descriptions and product types are string arrays stored on
 * the company profile, not their own collections.
 */

import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import { create } from "zustand";
import { db } from "./firebase";

export interface LookupOption {
  id: string;
  name: string;
}

interface LookupStore {
  vehicles: LookupOption[];
  drivers: LookupOption[];
  storageUnits: LookupOption[];
  transferUnits: LookupOption[];

  areas: LookupOption[];
  workDescriptions: LookupOption[];
  productTypes: LookupOption[];

  loading: boolean;

  setVehicles: (items: LookupOption[]) => void;
  setDrivers: (items: LookupOption[]) => void;
  setStorageUnits: (items: LookupOption[]) => void;
  setTransferUnits: (items: LookupOption[]) => void;

  setAreas: (items: LookupOption[]) => void;
  setWorkDescriptions: (items: LookupOption[]) => void;
  setProductTypes: (items: LookupOption[]) => void;

  setLoading: (value: boolean) => void;
}

/** Reads the first non-empty name field from a lookup document. */
function mapLookup(doc: any, nameFieldCandidates: string[]): LookupOption {
  const data = doc.data();

  const name =
    nameFieldCandidates
      .map((key) => data[key])
      .find((v) => typeof v === "string" && v.trim().length > 0) ?? "";

  return {
    id: doc.id,
    name,
  };
}

// productTypes / workDescriptions are stored as plain string arrays
// directly on the company document, not as a separate collection
// queried by companyId. Each string doubles as both id and name.
/** Turns a company-profile string array into dropdown options. Id and name are the same string. */
function stringArrayToOptions(arr: unknown): LookupOption[] {
  if (!Array.isArray(arr)) return [];

  return arr
    .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
    .map((v) => ({ id: v, name: v }));
}

/** In-memory cache of the lists the wizards render. Filled by loadLookups after sign-in. */
export const useLookupStore = create<LookupStore>((set) => ({
  vehicles: [],
  drivers: [],
  storageUnits: [],
  transferUnits: [],

  areas: [],
  workDescriptions: [],
  productTypes: [],

  loading: false,

  setVehicles: (vehicles) => set({ vehicles }),
  setDrivers: (drivers) => set({ drivers }),
  setStorageUnits: (storageUnits) => set({ storageUnits }),
  setTransferUnits: (transferUnits) => set({ transferUnits }),

  setAreas: (areas) => set({ areas }),
  setWorkDescriptions: (workDescriptions) => set({ workDescriptions }),
  setProductTypes: (productTypes) => set({ productTypes }),

  setLoading: (loading) => set({ loading }),
}));

/**
 * Loads every lookup the forms need for one company.
 * Active vehicles, drivers, storage units, transfer units, and areas come
 * from their collections. Work descriptions and product types come from
 * companyProfile on the company document.
 */
export async function loadLookups(companyId: string) {
  if (!companyId) {
    throw new Error("companyId is required");
  }

  const vehiclesQ = query(
    collection(db, "vehicles"),
    where("companyId", "==", companyId),
    where("isActive", "==", true),
  );

  const driversQ = query(
    collection(db, "drivers"),
    where("companyId", "==", companyId),
    where("isActive", "==", true),
  );

  // units collection stores discriminator as "type", not "unitType"
  const storageQ = query(
    collection(db, "units"),
    where("companyId", "==", companyId),
    where("type", "==", "storage"),
    where("isActive", "==", true),
  );

  const transferQ = query(
    collection(db, "units"),
    where("companyId", "==", companyId),
    where("type", "==", "transfer"),
    where("isActive", "==", true),
  );

  const areasQ = query(
    collection(db, "areas"),
    where("companyId", "==", companyId),
    where("isActive", "==", true),
  );

  const companyRef = doc(db, "companies", companyId);

  const [
    vehiclesSnap,
    driversSnap,
    storageSnap,
    transferSnap,
    areasSnap,
    companySnap,
  ] = await Promise.all([
    getDocs(vehiclesQ),
    getDocs(driversQ),
    getDocs(storageQ),
    getDocs(transferQ),
    getDocs(areasQ),
    getDoc(companyRef),
  ]);

  const companyData = companySnap.exists() ? companySnap.data() : {};

  return {
    vehicles: vehiclesSnap.docs.map((doc) =>
      mapLookup(doc, ["vehicleNumber", "name", "code"]),
    ),

    drivers: driversSnap.docs.map((doc) =>
      mapLookup(doc, ["name", "driverName"]),
    ),

    storageUnits: storageSnap.docs.map((doc) =>
      mapLookup(doc, ["name", "unitName"]),
    ),

    transferUnits: transferSnap.docs.map((doc) =>
      mapLookup(doc, ["name", "unitName"]),
    ),

    areas: areasSnap.docs.map((doc) => mapLookup(doc, ["name", "areaName"])),

    workDescriptions: stringArrayToOptions(
      companyData.companyProfile?.workDescriptions,
    ),

    productTypes: stringArrayToOptions(
      companyData.companyProfile?.productTypes,
    ),
  };
}
