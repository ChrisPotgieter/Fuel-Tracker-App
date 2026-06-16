// src/hooks/useTankUnits.ts
import { db } from "@/app/services/firebase";
import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import { useEffect, useState } from "react";

export interface TankUnit {
  id: string;
  name: string;
  type: "storage" | "transfer";
  currentBalance: number;
  tankSize: number;
  currentPrice?: number;
  isActive: boolean;
  fuelType?: string;
  updatedAt?: any;
  lastPurchaseDate?: any;
  lastPurchaseQty?: number;
  lastPurchaseInvoice?: string;
}

export function useTankUnits(companyId: string | undefined) {
  const [units, setUnits] = useState<TankUnit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!companyId) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    const fetch = async () => {
      try {
        setLoading(true);
        setError(null);

        const unitsSnap = await getDocs(
          query(
            collection(db, "units"),
            where("companyId", "==", companyId),
            where("isActive", "==", true),
          ),
        );

        if (cancelled) return;
        if (unitsSnap.empty) {
          setUnits([]);
          return;
        }

        const enriched: TankUnit[] = await Promise.all(
          unitsSnap.docs.map(async (unitDoc) => {
            const u = unitDoc.data() as any;
            let lastPurchaseDate = null,
              lastPurchaseQty = null,
              lastPurchaseInvoice = null;

            try {
              const pSnap = await getDocs(
                query(
                  collection(db, "transactions"),
                  where("companyId", "==", companyId),
                  where("unitId", "==", unitDoc.id),
                  where("type", "==", "purchase"),
                  where("isActive", "==", true),
                  orderBy("date", "desc"),
                  limit(1),
                ),
              );
              const last = pSnap.docs[0]?.data();
              if (last) {
                lastPurchaseDate = last.date ?? null;
                lastPurchaseQty = last.quantity ?? null;
                lastPurchaseInvoice = last.invoiceNo ?? null;
              }
            } catch {}

            return {
              id: unitDoc.id,
              name: u.name ?? "",
              type: (u.type ?? "storage") as "storage" | "transfer",
              currentBalance: u.currentBalance ?? u.openingBalance ?? 0,
              tankSize: u.tankSize ?? 0,
              currentPrice: u.currentPrice,
              isActive: u.isActive ?? true,
              fuelType: u.fuelType ?? undefined,
              updatedAt: u.updatedAt ?? null,
              lastPurchaseDate,
              lastPurchaseQty,
              lastPurchaseInvoice,
            };
          }),
        );

        if (!cancelled) setUnits(enriched);
      } catch (err: any) {
        if (!cancelled)
          setError(
            err?.code === "permission-denied"
              ? "Permission denied."
              : "Failed to load tank data.",
          );
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetch();
    return () => {
      cancelled = true;
    };
  }, [companyId]);

  return { units, loading, error };
}
