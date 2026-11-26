"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from "react";
import { onValue, ref, set, remove } from "firebase/database";
import { db } from "@/lib/firebase";
import { useAuth } from "@/components/AuthProvider";

export interface DataWorkspace {
  id: string;
  name: string;
  description?: string;
  color: string;
  createdAt: string;
  createdBy: string;
  isDefault?: boolean;
}

export const DEFAULT_WORKSPACE: DataWorkspace = {
  id: "default",
  name: "Data Utama",
  description: "Versi data awal yang sudah berisi transaksi",
  color: "#0369A1",
  createdAt: "2026-11-01T00:00:00.000Z",
  createdBy: "system",
  isDefault: true,
};

export const WORKSPACE_COLORS = [
  { label: "Biru", value: "#0369A1" },
  { label: "Hijau", value: "#059669" },
  { label: "Indigo", value: "#4F46E5" },
  { label: "Ungu", value: "#7C3AED" },
  { label: "Oranye", value: "#D97706" },
  { label: "Rose", value: "#E11D48" },
  { label: "Teal", value: "#0D9488" },
];

export const WORKSPACE_SCOPED_COLLECTIONS = [
  "bank_accounts",
  "vendors",
  "purchase_docs",
  "sales_docs",
  "expenses",
  "bank_mutations",
  "budget_rows",
  "budget_matrix",
  "products",
  "work_orders",
  "coa_accounts",
  "journal_entries",
  "fixed_assets",
  "giro_docs",
  "tax_records",
  "personal_notes",
  "approval_rules",
  "custom_popups",
  "closing_history",
  "fulfillments",
  "purchase_catalog",
  "boms",
  "bank_rules",
  "document_overrides",
  "follow_up_notes",
];

// Global config paths shared across all workspaces
export const GLOBAL_RTDB_PATHS = new Set([
  "roles_permissions",
  "dashboard_visibility_config",
  "system_api_key",
  "currency_market",
  "bank_integration_mode",
]);

const ACTIVE_WS_STORAGE_KEY = "ap_active_workspace_id";
const ACTIVE_WS_META_KEY = "ap_active_workspace_meta";

interface WorkspaceContextValue {
  workspaces: DataWorkspace[];
  activeWorkspaceId: string;
  activeWorkspace: DataWorkspace;
  isSwitching: boolean;
  switchWorkspace: (id: string) => void;
  createWorkspace: (params: {
    name: string;
    description?: string;
    color?: string;
    switchImmediately?: boolean;
  }) => Promise<DataWorkspace | null>;
  renameWorkspace: (id: string, name: string, description?: string, color?: string) => Promise<boolean>;
  deleteWorkspace: (id: string) => Promise<boolean>;
}

const WorkspaceContext = createContext<WorkspaceContextValue>({
  workspaces: [DEFAULT_WORKSPACE],
  activeWorkspaceId: "default",
  activeWorkspace: DEFAULT_WORKSPACE,
  isSwitching: false,
  switchWorkspace: () => {},
  createWorkspace: async () => null,
  renameWorkspace: async () => false,
  deleteWorkspace: async () => false,
});

export function useWorkspace() {
  return useContext(WorkspaceContext);
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const { user, authorizedRecord } = useAuth();
  const [workspaces, setWorkspaces] = useState<DataWorkspace[]>([DEFAULT_WORKSPACE]);
  const [workspacesLoaded, setWorkspacesLoaded] = useState<boolean>(false);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>("default");
  const [cachedActiveMeta, setCachedActiveMeta] = useState<DataWorkspace | null>(null);
  const [isSwitching, setIsSwitching] = useState<boolean>(false);

  // Restore active workspace & cached label from localStorage on client mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem(ACTIVE_WS_STORAGE_KEY);
      if (saved && saved.trim()) {
        setActiveWorkspaceId(saved.trim());
      }
      const savedMeta = window.localStorage.getItem(ACTIVE_WS_META_KEY);
      if (savedMeta) {
        const parsed = JSON.parse(savedMeta) as DataWorkspace;
        if (parsed && parsed.id) setCachedActiveMeta(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Subscribe to workspace registry in Firebase RTDB
  useEffect(() => {
    if (!user || !authorizedRecord?.active) return;

    const wsRef = ref(db, "system_workspaces");
    const unsub = onValue(
      wsRef,
      (snap) => {
        if (snap.exists()) {
          const raw = snap.val();
          const list: DataWorkspace[] = Array.isArray(raw)
            ? raw.filter(Boolean)
            : typeof raw === "object" && raw !== null
            ? (Object.values(raw) as DataWorkspace[]).filter(Boolean)
            : [];

          // Ensure default workspace always exists in list
          const hasDefault = list.some((w) => w.id === "default");
          const merged = hasDefault ? list : [DEFAULT_WORKSPACE, ...list];

          // Sort default first, then by createdAt ascending
          merged.sort((a, b) => {
            if (a.id === "default") return -1;
            if (b.id === "default") return 1;
            return (a.createdAt || "").localeCompare(b.createdAt || "");
          });

          setWorkspaces(merged);
          setWorkspacesLoaded(true);
        } else {
          // Initialize registry with default workspace
          set(ref(db, "system_workspaces/default"), DEFAULT_WORKSPACE).catch(() => {});
          setWorkspaces([DEFAULT_WORKSPACE]);
          setWorkspacesLoaded(true);
        }
      },
      () => {
        setWorkspaces([DEFAULT_WORKSPACE]);
      }
    );

    return () => unsub();
  }, [user, authorizedRecord?.active]);

  // Only fall back to default AFTER Firebase RTDB registry has actually loaded
  useEffect(() => {
    if (!workspacesLoaded) return;
    if (workspaces.length > 0 && !workspaces.some((w) => w.id === activeWorkspaceId)) {
      setActiveWorkspaceId("default");
      setCachedActiveMeta(DEFAULT_WORKSPACE);
      try {
        window.localStorage.setItem(ACTIVE_WS_STORAGE_KEY, "default");
        window.localStorage.setItem(ACTIVE_WS_META_KEY, JSON.stringify(DEFAULT_WORKSPACE));
      } catch {
        // ignore
      }
    }
  }, [workspacesLoaded, workspaces, activeWorkspaceId]);

  const activeWorkspace = useMemo(() => {
    const found = workspaces.find((w) => w.id === activeWorkspaceId);
    if (found) return found;
    if (cachedActiveMeta && cachedActiveMeta.id === activeWorkspaceId) return cachedActiveMeta;
    return DEFAULT_WORKSPACE;
  }, [workspaces, activeWorkspaceId, cachedActiveMeta]);

  // Keep cachedActiveMeta synced in localStorage whenever activeWorkspace resolves
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (activeWorkspace && activeWorkspace.id === activeWorkspaceId) {
      try {
        window.localStorage.setItem(ACTIVE_WS_META_KEY, JSON.stringify(activeWorkspace));
      } catch {
        // ignore
      }
    }
  }, [activeWorkspace, activeWorkspaceId]);

  const switchWorkspace = useCallback((id: string) => {
    setIsSwitching(true);
    setActiveWorkspaceId(id);
    try {
      window.localStorage.setItem(ACTIVE_WS_STORAGE_KEY, id);
    } catch {
      // ignore
    }
    setTimeout(() => setIsSwitching(false), 260);
  }, []);

  const createWorkspace = useCallback(
    async ({
      name,
      description = "",
      color = "#059669",
      switchImmediately = true,
    }: {
      name: string;
      description?: string;
      color?: string;
      switchImmediately?: boolean;
    }): Promise<DataWorkspace | null> => {
      const trimmed = name.trim();
      if (!trimmed) return null;

      const slug = trimmed
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 24);
      const wsId = `ws_${slug || "baru"}_${Date.now().toString(36)}`;

      const now = new Date();
      const newWorkspace: DataWorkspace = {
        id: wsId,
        name: trimmed,
        description: description.trim() || "Versi bersih (dimulai dari nol)",
        color: color || "#059669",
        createdAt: now.toISOString(),
        createdBy: authorizedRecord?.email || user?.email || "owner",
        isDefault: false,
      };

      try {
        // 1. Save metadata in system_workspaces
        await set(ref(db, `system_workspaces/${wsId}`), newWorkspace);

        // 2. Initialize all operational collections to clean empty markers
        const timeStr = `${now.getDate()} ${now.toLocaleString("id-ID", {
          month: "short",
        })} ${now.getFullYear()} ${now.getHours().toString().padStart(2, "0")}:${now
          .getMinutes()
          .toString()
          .padStart(2, "0")}`;

        const initPayload: Record<string, any> = {};
        WORKSPACE_SCOPED_COLLECTIONS.forEach((col) => {
          initPayload[col] = { __empty__: true };
        });
        initPayload["audit_logs"] = [
          {
            time: timeStr,
            user: authorizedRecord?.name || user?.email || "Owner",
            action: `VERSI BARU DIBUAT: "${trimmed}" berhasil diinisialisasi dalam kondisi bersih (kosong)`,
            module: "Manajemen Versi",
          },
        ];

        await set(ref(db, `workspaces_data/${wsId}`), initPayload);

        if (switchImmediately) {
          switchWorkspace(wsId);
        }

        return newWorkspace;
      } catch (err) {
        console.error("Failed to create workspace:", err);
        return null;
      }
    },
    [authorizedRecord, user, switchWorkspace]
  );

  const renameWorkspace = useCallback(
    async (
      id: string,
      name: string,
      description?: string,
      color?: string
    ): Promise<boolean> => {
      const trimmed = name.trim();
      if (!trimmed) return false;
      const existing = workspaces.find((w) => w.id === id) || (id === "default" ? DEFAULT_WORKSPACE : null);
      if (!existing) return false;

      const updated: DataWorkspace = {
        ...existing,
        name: trimmed,
        description: description !== undefined ? description.trim() : existing.description,
        color: color || existing.color,
      };

      try {
        await set(ref(db, `system_workspaces/${id}`), updated);
        return true;
      } catch (err) {
        console.error("Failed to rename workspace:", err);
        return false;
      }
    },
    [workspaces]
  );

  const deleteWorkspace = useCallback(
    async (id: string): Promise<boolean> => {
      if (id === "default") return false;
      try {
        await Promise.all([
          remove(ref(db, `system_workspaces/${id}`)),
          remove(ref(db, `workspaces_data/${id}`)),
        ]);
        if (activeWorkspaceId === id) {
          switchWorkspace("default");
        }
        return true;
      } catch (err) {
        console.error("Failed to delete workspace:", err);
        return false;
      }
    },
    [activeWorkspaceId, switchWorkspace]
  );

  return (
    <WorkspaceContext.Provider
      value={{
        workspaces,
        activeWorkspaceId,
        activeWorkspace,
        isSwitching,
        switchWorkspace,
        createWorkspace,
        renameWorkspace,
        deleteWorkspace,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}
