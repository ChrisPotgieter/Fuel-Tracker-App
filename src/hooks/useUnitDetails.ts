import { useEffect, useState } from "react";

import { fetchUnitBalance } from "@/services";

export interface UnitDetails {
  name: string;
  type: "storage" | "transfer";
  currentBalance: number;
  currentPrice: number;
  tankSize?: number;
  fuelType?: string;
}

/**
 * Reads a unit straight from Firestore each time `unitId` changes, so the
 * forms validate against the live balance rather than the cached lookup list.
 * Returns null when no unit is selected or it cannot be loaded.
 */
export function useUnitDetails(unitId: string | undefined): UnitDetails | null {
  const [unit, setUnit] = useState<UnitDetails | null>(null);

  useEffect(() => {
    if (!unitId) {
      setUnit(null);
      return;
    }

    let cancelled = false;

    fetchUnitBalance(unitId)
      .then((data) => {
        if (cancelled) return;
        setUnit(
          data
            ? {
                name: data.name || "",
                type: data.type,
                currentBalance: data.currentBalance ?? 0,
                currentPrice: data.currentPrice ?? 0,
                tankSize: data.tankSize,
                fuelType: data.fuelType,
              }
            : null,
        );
      })
      .catch((err) => {
        console.error("Failed to load unit:", err);
        if (!cancelled) setUnit(null);
      });

    return () => {
      cancelled = true;
    };
  }, [unitId]);

  return unit;
}
