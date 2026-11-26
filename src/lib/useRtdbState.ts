"use client";

import { useEffect, useRef, useState } from "react";
import { onValue, ref, set } from "firebase/database";
import { db } from "@/lib/firebase";
import { useAuth } from "@/components/AuthProvider";
import {
  useWorkspace,
  GLOBAL_RTDB_PATHS,
  WORKSPACE_SCOPED_COLLECTIONS,
} from "@/components/WorkspaceProvider";
import { inferAndLogCrudActivity } from "@/lib/activity-logger";

const LEGACY_DUMMY_IDS = new Set([
  "bm-1",
  "bm-2",
  "bm-3",
  "bm-4",
  "bm-5",
  "s-1",
  "s-2",
  "s-3",
  "s-4",
  "s-5",
  "p-1",
  "p-2",
  "p-3",
  "p-4",
  "p-5",
  "exp-1",
  "exp-2",
  "exp-3",
  "exp-4",
  "exp-5",
  "po-1",
  "po-2",
  "po-3",
  "bca-op",
  "mandiri-tax",
  "cimb-payroll",
  "g-1",
  "g-2",
  "br-1",
  "br-2",
  "br-3",
]);

function isLegacyDummy(item: any): boolean {
  if (!item || typeof item !== "object") return false;
  if (item.id && typeof item.id === "string") {
    if (LEGACY_DUMMY_IDS.has(item.id)) return true;
    if (item.id.startsWith("dummy-")) return true;
  }
  if (item.description && typeof item.description === "string") {
    const desc = item.description.toUpperCase();
    if (
      desc.includes("SINAR BAJA JAYA") ||
      desc.includes("KARYA ABADI") ||
      desc.includes("MEKARI PAY") ||
      desc.includes("MITRA PLASTIK") ||
      desc.includes("BIAYA ADM REKENING")
    ) {
      return true;
    }
  }
  return false;
}

function sanitizeForFirebase<T>(data: T): T {
  if (data === undefined) return null as unknown as T;
  return JSON.parse(JSON.stringify(data));
}

function getCleanEmptyValue<T>(fallback: T): T {
  if (Array.isArray(fallback)) return [] as unknown as T;
  if (fallback && typeof fallback === "object") return {} as unknown as T;
  return fallback;
}

function normalizeFromFirebase<T>(
  val: unknown,
  fallback: T
): { data: T; hasDummies: boolean } {
  if (val === null || val === undefined) return { data: fallback, hasDummies: false };
  if (typeof val === "object" && val !== null && (val as any).__empty__) {
    return { data: (Array.isArray(fallback) ? [] : {}) as unknown as T, hasDummies: false };
  }
  if (Array.isArray(fallback)) {
    let arr: any[] = [];
    if (Array.isArray(val)) arr = val;
    else if (typeof val === "object") arr = Object.values(val);
    else return { data: fallback, hasDummies: false };

    const initialLength = arr.length;
    const cleaned = arr.filter((item) => !isLegacyDummy(item));
    const hasDummies = cleaned.length !== initialLength;
    return { data: cleaned as unknown as T, hasDummies };
  }
  return { data: val as T, hasDummies: false };
}

// Global In-Memory Cache and Multiplexed Listeners (namespaced by workspaceId::path)
const globalCache = new Map<string, any>();
const globalSynced = new Map<string, boolean>();
const globalSubscribers = new Map<string, Set<(val: any) => void>>();
const globalUnsubscribers = new Map<string, () => void>();

export function clearRtdbCache() {
  globalUnsubscribers.forEach((unsub) => unsub());
  globalUnsubscribers.clear();
  globalSubscribers.clear();
  globalCache.clear();
  globalSynced.clear();
}

export function useRtdbState<T>(
  path: string,
  initialValue: T
): [T, (next: T | ((prev: T) => T)) => void, boolean] {
  const { user, authorizedRecord } = useAuth();
  const { activeWorkspaceId, activeWorkspace } = useWorkspace();

  const isGlobal = GLOBAL_RTDB_PATHS.has(path);
  const effectiveWs = isGlobal ? "default" : activeWorkspaceId || "default";
  const cacheKey = `${effectiveWs}::${path}`;
  const fbPath =
    effectiveWs === "default"
      ? `finance_data/${path}`
      : `workspaces_data/${effectiveWs}/${path}`;

  // Instant render from in-memory cache if already loaded in this session
  const [state, setState] = useState<T>(() => {
    if (globalCache.has(cacheKey)) {
      return globalCache.get(cacheKey) as T;
    }
    return effectiveWs === "default" ? initialValue : getCleanEmptyValue(initialValue);
  });

  const [synced, setSynced] = useState<boolean>(() => {
    return globalSynced.get(cacheKey) ?? false;
  });

  const initialRef = useRef(initialValue);
  initialRef.current = initialValue;

  useEffect(() => {
    if (!user || !authorizedRecord?.active) return;

    // Register this component's state updater for the scoped cacheKey
    let subs = globalSubscribers.get(cacheKey);
    if (!subs) {
      subs = new Set();
      globalSubscribers.set(cacheKey, subs);
    }
    const subscriber = (val: T) => {
      setState(val);
      setSynced(true);
    };
    subs.add(subscriber);

    // Sync state immediately from cache or reset cleanly when switching workspace
    if (globalCache.has(cacheKey)) {
      setState(globalCache.get(cacheKey) as T);
      setSynced(true);
    } else {
      setState(
        effectiveWs === "default"
          ? initialRef.current
          : getCleanEmptyValue(initialRef.current)
      );
      setSynced(false);
    }

    // Attach single persistent Firebase listener for this workspace::path if not already active
    if (!globalUnsubscribers.has(cacheKey)) {
      const dbRef = ref(db, fbPath);
      const unsub = onValue(
        dbRef,
        (snap) => {
          if (snap.exists()) {
            const { data: normalized, hasDummies } = normalizeFromFirebase(
              snap.val(),
              initialRef.current
            );
            globalCache.set(cacheKey, normalized);
            globalSynced.set(cacheKey, true);

            const activeSubs = globalSubscribers.get(cacheKey);
            if (activeSubs) {
              activeSubs.forEach((fn) => fn(normalized));
            }

            if (hasDummies) {
              set(dbRef, sanitizeForFirebase(normalized)).catch(() => {});
            }
          } else {
            // For non-default (clean) workspaces, never auto-seed mock dummy data
            if (effectiveWs !== "default") {
              const emptyVal = getCleanEmptyValue(initialRef.current);
              globalCache.set(cacheKey, emptyVal);
              globalSynced.set(cacheKey, true);
              const activeSubs = globalSubscribers.get(cacheKey);
              if (activeSubs) activeSubs.forEach((fn) => fn(emptyVal));
              return;
            }

            if (Array.isArray(initialRef.current) && initialRef.current.length === 0) {
              globalCache.set(cacheKey, initialRef.current);
              globalSynced.set(cacheKey, true);
              const activeSubs = globalSubscribers.get(cacheKey);
              if (activeSubs) activeSubs.forEach((fn) => fn(initialRef.current));
              return;
            }
            const sanitized = sanitizeForFirebase(initialRef.current);
            set(dbRef, sanitized)
              .then(() => {
                globalCache.set(cacheKey, initialRef.current);
                globalSynced.set(cacheKey, true);
                const activeSubs = globalSubscribers.get(cacheKey);
                if (activeSubs) activeSubs.forEach((fn) => fn(initialRef.current));
              })
              .catch(() => {
                globalSynced.set(cacheKey, false);
              });
          }
        },
        () => {
          globalSynced.set(cacheKey, false);
        }
      );
      globalUnsubscribers.set(cacheKey, unsub);
    }

    return () => {
      const activeSubs = globalSubscribers.get(cacheKey);
      if (activeSubs) {
        activeSubs.delete(subscriber);
      }
    };
  }, [cacheKey, fbPath, effectiveWs, user, authorizedRecord?.active]);

  const updateState = (next: T | ((prev: T) => T)) => {
    const currentVal = globalCache.has(cacheKey) ? globalCache.get(cacheKey) : state;
    const resolved =
      typeof next === "function" ? (next as (p: T) => T)(currentVal) : next;

    // Synchronously update local cache and all active components for this workspace
    globalCache.set(cacheKey, resolved);
    const activeSubs = globalSubscribers.get(cacheKey);
    if (activeSubs) {
      activeSubs.forEach((fn) => fn(resolved));
    }

    if (user && authorizedRecord?.active) {
      const dbRef = ref(db, fbPath);
      const isEmptyArr = Array.isArray(resolved) && resolved.length === 0;
      const isEmptyObj =
        !Array.isArray(resolved) &&
        resolved !== null &&
        typeof resolved === "object" &&
        Object.keys(resolved as object).length === 0;
      const payload =
        isEmptyArr || isEmptyObj
          ? { __empty__: true }
          : sanitizeForFirebase(resolved);
      set(dbRef, payload).catch(() => {});

      inferAndLogCrudActivity({
        path,
        prevVal: currentVal,
        nextVal: resolved,
        userName: authorizedRecord?.name || user?.displayName || user?.email,
        userEmail: authorizedRecord?.email || user?.email,
        userRole: authorizedRecord?.role || "Unknown",
        workspaceId: effectiveWs,
        workspaceName: activeWorkspace?.name || "Data Utama",
      });
    }
  };

  return [state, updateState, synced];
}

export const ALL_FINANCE_COLLECTIONS = WORKSPACE_SCOPED_COLLECTIONS;

export async function resetAllFinanceData(
  userEmail: string,
  workspaceId: string = "default"
): Promise<boolean> {
  try {
    const basePath =
      workspaceId === "default" ? "finance_data" : `workspaces_data/${workspaceId}`;

    const promises = ALL_FINANCE_COLLECTIONS.map((col) =>
      set(ref(db, `${basePath}/${col}`), { __empty__: true })
    );

    const now = new Date();
    const timeStr = `${now.getDate()} ${now.toLocaleString("id-ID", {
      month: "short",
    })} ${now.getFullYear()} ${now.getHours().toString().padStart(2, "0")}:${now
      .getMinutes()
      .toString()
      .padStart(2, "0")}`;

    promises.push(
      set(ref(db, `${basePath}/audit_logs`), [
        {
          time: timeStr,
          user: userEmail,
          action: "RESET TOTAL SISTEM: Seluruh data keuangan, vendor, transaksi, dan inventori pada versi ini di-reset ke kondisi kosong",
          module: "Pengaturan & Keamanan",
        },
      ])
    );

    await Promise.all(promises);

    // Synchronously wipe cache so all views reflect empty state without refresh
    ALL_FINANCE_COLLECTIONS.forEach((col) => {
      const scopedKey = `${workspaceId}::${col}`;
      globalCache.set(scopedKey, []);
      const activeSubs = globalSubscribers.get(scopedKey);
      if (activeSubs) activeSubs.forEach((fn) => fn([]));
    });

    return true;
  } catch (err) {
    console.error("Failed to reset finance data:", err);
    return false;
  }
}
