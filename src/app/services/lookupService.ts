import { collection, getDocs, query, where } from "@firebase/firestore";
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

export async function loadLookups(companyId: string) {
  if (!companyId) {
    throw new Error("companyId is required");
  }

  const vehiclesQ = query(
    collection(db, "vehicles"),
    where("companyId", "==", companyId), //vehicleNumber
  );

  console.log(vehiclesQ);

  const driversQ = query(
    collection(db, "drivers"),
    where("companyId", "==", companyId), //name
  );

  const storageQ = query(
    collection(db, "units"),
    where("companyId", "==", companyId),
    where("unitType", "==", "storage"),
  );

  const transferQ = query(
    collection(db, "units"),
    where("companyId", "==", companyId),
    where("unitType", "==", "transfer"),
  );

  const areasQ = query(
    collection(db, "areas"),
    where("companyId", "==", companyId), // name
  );

  const workQ = query(
    collection(db, "workDescriptions"),
    where("companyId", "==", companyId), //name
  );

  const productTypesQ = query(
    collection(db, "productTypes"),
    where("companyId", "==", companyId), // name
  );

  const [
    vehiclesSnap,
    driversSnap,
    storageSnap,
    transferSnap,
    areasSnap,
    workSnap,
    produceSnap,
  ] = await Promise.all([
    getDocs(vehiclesQ),
    getDocs(driversQ),
    getDocs(storageQ),
    getDocs(transferQ),
    getDocs(areasQ),
    getDocs(workQ),
    getDocs(productTypesQ),
  ]);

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

    workDescriptions: workSnap.docs.map((doc) =>
      mapLookup(doc, ["name", "description", "workName"]),
    ),

    productTypes: produceSnap.docs.map((doc) =>
      mapLookup(doc, ["name", "typeName"]),
    ),
  };
}
