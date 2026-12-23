import type { DocumentSnapshot } from "firebase/firestore";
import { useEffect, useState } from "react";

import { getCompanyHistory, type HistoryRecord } from "@/services";

const PAGE_SIZE = 20;

/** Pages a company's purchase and dispense history for one unit type, newest first. */
export function useCompanyHistory(
  companyId: string | undefined,
  unitType: "storage" | "transfer",
) {
  const [records, setRecords] = useState<HistoryRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [lastDoc, setLastDoc] = useState<DocumentSnapshot | undefined>();

  useEffect(() => {
    if (!companyId) return;
    let cancelled = false;

    setLoading(true);
    setError(null);
    getCompanyHistory(companyId, { unitType, limit: PAGE_SIZE })
      .then((page) => {
        if (cancelled) return;
        setRecords(page.records);
        setHasMore(page.hasMore);
        setLastDoc(page.lastDoc);
      })
      .catch((err) => {
        console.error("Failed to load history:", err);
        if (!cancelled) setError("Failed to load transaction history.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [companyId, unitType]);

  const loadMore = async () => {
    if (!companyId || !hasMore || loading) return;
    setLoading(true);
    try {
      const page = await getCompanyHistory(companyId, {
        unitType,
        limit: PAGE_SIZE,
        lastDoc,
      });
      setRecords((prev) => [...prev, ...page.records]);
      setHasMore(page.hasMore);
      setLastDoc(page.lastDoc);
    } catch (err) {
      console.error("Failed to load more history:", err);
    } finally {
      setLoading(false);
    }
  };

  return { records, loading, error, hasMore, loadMore };
}
