import { doc, getDoc, setDoc } from "firebase/firestore";
import { useEffect, useState } from "react";

import { db } from "@/services";

/**
 * Which tanks the home overview shows. The choice is stored per company in
 * companies/{companyId}/settings/tankOverview, so everyone on the company sees
 * the same list. `visibleIds` stays null until a choice has been saved, which
 * means every tank is shown.
 */
export function useTankFilter(companyId: string | undefined) {
  const [visibleIds, setVisibleIds] = useState<Set<string> | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!companyId) return;
    let cancelled = false;

    setLoading(true);
    getDoc(doc(db, "companies", companyId, "settings", "tankOverview"))
      .then((snap) => {
        if (cancelled) return;
        const ids = snap.data()?.visibleTankIds;
        if (Array.isArray(ids)) setVisibleIds(new Set(ids));
      })
      .catch((err) => console.error("Failed to load tank filter:", err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [companyId]);

  /** Saves the selection. Resolves false when the write fails. */
  const save = async (ids: Set<string>): Promise<boolean> => {
    if (!companyId) return false;
    setSaving(true);
    try {
      await setDoc(
        doc(db, "companies", companyId, "settings", "tankOverview"),
        { visibleTankIds: Array.from(ids), updatedAt: new Date() },
        { merge: true },
      );
      setVisibleIds(new Set(ids));
      return true;
    } catch (err) {
      console.error("Failed to save tank filter:", err);
      return false;
    } finally {
      setSaving(false);
    }
  };

  return { visibleIds, loading, saving, save };
}
