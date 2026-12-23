import { router } from "expo-router";
import type { User } from "firebase/auth";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { create } from "zustand";
import { AuthService, auth, db, loadLookups, useLookupStore } from "@/services";

type Role = "client" | "accountant" | "admin" | null;

interface AuthStore {
  uid: string | null;
  email: string | null;
  role: Role;
  companyId: string | undefined;
  companyName: string | undefined;
  /** True once Firebase has reported the first auth state. */
  initialized: boolean;

  logout: () => Promise<void>;
  fetchUserProfile: (user: User) => Promise<void>;
  /** Starts listening to Firebase Auth. Returns the unsubscribe function. */
  init: () => () => void;
}

const signedOutState = {
  uid: null,
  email: null,
  role: null,
  companyId: undefined,
  companyName: undefined,
};

export const userAuthStore = create<AuthStore>((set, get) => ({
  ...signedOutState,
  initialized: false,

  init: () =>
    onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        get().fetchUserProfile(firebaseUser);
      } else {
        set({ ...signedOutState, initialized: true });
      }
    }),

  fetchUserProfile: async (user: User) => {
    try {
      const userSnap = await getDoc(doc(db, "users", user.uid));

      if (!userSnap.exists()) {
        console.warn("[AuthStore] No user doc for", user.uid);
        set({
          ...signedOutState,
          uid: user.uid,
          email: user.email,
          initialized: true,
        });
        return;
      }

      const profile = userSnap.data();
      const companyId = profile.primaryCompanyId as string | undefined;

      let companyName: string | undefined;
      if (companyId) {
        const lookups = await loadLookups(companyId);
        const lookupStore = useLookupStore.getState();
        lookupStore.setVehicles(lookups.vehicles);
        lookupStore.setDrivers(lookups.drivers);
        lookupStore.setStorageUnits(lookups.storageUnits);
        lookupStore.setTransferUnits(lookups.transferUnits);
        lookupStore.setAreas(lookups.areas);
        lookupStore.setWorkDescriptions(lookups.workDescriptions);
        lookupStore.setProductTypes(lookups.productTypes);

        try {
          const companySnap = await getDoc(doc(db, "companies", companyId));
          companyName = companySnap.data()?.companyName;
        } catch (err) {
          console.warn("[AuthStore] Could not fetch company name", err);
        }
      }

      set({
        uid: user.uid,
        email: user.email,
        role: profile.role ?? null,
        companyId,
        companyName,
        initialized: true,
      });
    } catch (err) {
      console.error("[AuthStore] fetchUserProfile error:", err);
      set({
        ...signedOutState,
        uid: user.uid,
        email: user.email,
        initialized: true,
      });
    }
  },

  logout: async () => {
    await AuthService.logout();
    set(signedOutState);
    router.replace("/(auth)/login");
  },
}));
