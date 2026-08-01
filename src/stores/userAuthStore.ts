// src/stores/userAuthStore.ts
import { router } from "expo-router";
import type { User } from "firebase/auth";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { create } from "zustand";
import AuthService from "../app/services/authService";
import { auth, db } from "../app/services/firebase";
import { loadLookups, useLookupStore } from "../app/services/lookupService";

type Role = "client" | "accountant" | "admin" | null;

interface AuthStore {
  uid: string | null;
  email: string | null;
  role: Role;
  companyId: string | undefined;
  companyName: string | undefined;
  loading: boolean;
  initialized: boolean; // has onAuthStateChanged fired at least once?

  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  fetchUserProfile: (user: User) => Promise<void>;
  init: () => () => void; // returns the unsubscribe fn
}

export const userAuthStore = create<AuthStore>((set, get) => ({
  uid: null,
  email: null,
  role: null,
  companyId: undefined,
  companyName: undefined,
  loading: true,
  initialized: false,

  init: () => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      console.log("[AuthStore] auth state changed");
      console.log("[AuthStore] firebaseUser =", firebaseUser?.uid);
      if (firebaseUser) {
        get().fetchUserProfile(firebaseUser);
      } else {
        set({
          uid: null,
          email: null,
          role: null,
          companyId: undefined,
          companyName: undefined,
          loading: false,
          initialized: true,
        });
      }
    });
    return unsubscribe;
  },

  fetchUserProfile: async (user: User) => {
    try {
      const userSnap = await getDoc(doc(db, "users", user.uid));

      if (!userSnap.exists()) {
        console.warn("[AuthStore] No user doc for", user.uid);
        set({
          uid: user.uid,
          email: user.email,
          role: null,
          companyId: undefined,
          companyName: undefined,
          loading: false,
          initialized: true,
        });
        return;
      }

      const profile = userSnap.data();
      console.log("PROFILE", profile);
      console.log("primaryCompanyId", profile.primaryCompanyId);
      const primaryCompanyId = profile.primaryCompanyId as string | undefined;
      console.log("LOGIN");
      console.log(primaryCompanyId);
      if (primaryCompanyId) {
        const data = await loadLookups(primaryCompanyId);
        console.log("LOAD");
        console.log(data);
        useLookupStore.getState().setVehicles(data.vehicles);
        useLookupStore.getState().setDrivers(data.drivers);
        useLookupStore.getState().setStorageUnits(data.storageUnits);
        useLookupStore.getState().setTransferUnits(data.transferUnits);
        useLookupStore.getState().setAreas(data.areas);
        useLookupStore.getState().setWorkDescriptions(data.workDescriptions);
        useLookupStore.getState().setProductTypes(data.productTypes);
      }
      let companyName: string | undefined;
      if (primaryCompanyId) {
        try {
          const compSnap = await getDoc(doc(db, "companies", primaryCompanyId));
          companyName = compSnap.data()?.companyName;
        } catch (e) {
          console.warn("[AuthStore] Could not fetch company name", e);
        }
      }

      set({
        uid: user.uid,
        email: user.email,
        role: profile.role ?? null,
        companyId: primaryCompanyId,
        companyName,
        loading: false,
        initialized: true,
      });
      console.log("STORE", userAuthStore.getState());
    } catch (err) {
      console.error("[AuthStore] fetchUserProfile error:", err);
      set({
        uid: user.uid,
        email: user.email,
        role: null,
        loading: false,
        initialized: true,
      });
    }
  },

  login: async (email: string, password: string) => {
    set({ loading: true });
    try {
      // AuthService handles the Firebase call + error mapping
      const user = await AuthService.login(email, password);
      await get().fetchUserProfile(user);
      const companyId = userAuthStore.getState().companyId;
    } catch (err) {
      set({ loading: false });
      throw err; // re-throw so the login screen can show the error
    }
  },

  logout: async () => {
    await AuthService.logout();
    set({
      uid: null,
      email: null,
      role: null,
      companyId: undefined,
      companyName: undefined,
    });
    await router.replace("/(auth)/login");
  },
}));
