"use client";

import { push, ref } from "firebase/database";
import { db } from "@/lib/firebase";

export type ActivityActionType =
  | "VIEW"
  | "CREATE"
  | "UPDATE"
  | "DELETE"
  | "DOWNLOAD"
  | "IMPORT"
  | "WORKSPACE"
  | "AI"
  | "AUTH";

export interface SystemActivityLog {
  id?: string;
  timestamp: string;
  timeWib: string;
  userName: string;
  userEmail: string;
  userRole: string;
  actionType: ActivityActionType;
  module: string;
  workspaceId: string;
  workspaceName: string;
  description: string;
  target?: string;
}

const COLLECTION_MODULE_MAP: Record<string, string> = {
  bank_accounts: "Kas & Bank",
  vendors: "Vendor & Pemasok",
  purchase_docs: "Pembelian & PO",
  sales_docs: "Penjualan & Faktur",
  expenses: "Biaya & Anggaran",
  bank_mutations: "Kas & Bank (Mutasi)",
  budget_rows: "Biaya & Anggaran",
  budget_matrix: "Biaya & Anggaran",
  products: "Inventori & Gudang",
  work_orders: "Inventori & Produksi",
  coa_accounts: "Akuntansi & CoA",
  journal_entries: "Akuntansi (Jurnal)",
  fixed_assets: "Akuntansi (Aset Tetap)",
  giro_docs: "Kas & Bank (Giro)",
  tax_records: "Pajak & Coretax",
  personal_notes: "Tugas & Catatan",
  approval_rules: "Pengaturan & Approval",
  custom_popups: "Pengaturan (Popup)",
  closing_history: "Akuntansi (Tutup Buku)",
  fulfillments: "Pemenuhan & Logistik",
  purchase_catalog: "Pembelian (Katalog)",
  boms: "Inventori (BOM)",
  bank_rules: "Rekonsiliasi Bank",
  document_overrides: "Dokumen",
  follow_up_notes: "Tugas & Catatan",
  roles_permissions: "Pengaturan (Hak Akses)",
  dashboard_visibility_config: "Pengaturan (Tampilan)",
};

const ROUTE_LABEL_MAP: Record<string, string> = {
  "/": "Dashboard Finansial",
  "/ai": "AI Asisten (Nala)",
  "/tugas": "Tugas & Catatan",
  "/catatan": "Semua Catatan",
  "/kas-bank": "Kas & Bank",
  "/rekonsiliasi": "Rekonsiliasi Bank",
  "/biaya-anggaran": "Budgeting & Biaya",
  "/laporan": "Laporan Keuangan",
  "/penjualan": "Invoices & Penjualan",
  "/pembelian": "Pembelian & Tagihan",
  "/pemenuhan": "Pemenuhan & Logistik",
  "/vendor": "Vendor & Pemasok",
  "/inventori-produksi": "Inventori & Gudang",
  "/perpajakan": "Pajak & Coretax",
  "/akuntansi": "Akuntansi & CoA",
  "/pengguna": "Profil & Pengguna",
  "/pengaturan": "Settings & Akses",
  "/dokumentasi": "Dokumentasi & Panduan",
  "/dokumen": "Rincian Dokumen",
  "/log-aktivitas": "Log Aktivitas",
};

export function getRouteModuleLabel(pathname: string): string {
  return ROUTE_LABEL_MAP[pathname] || pathname;
}

export function getCollectionModuleLabel(collection: string): string {
  return COLLECTION_MODULE_MAP[collection] || collection;
}

function formatWibTimestamp(date: Date): string {
  return (
    new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(date) + " WIB"
  );
}

// Simple dedupe cache to prevent React strict-mode double-firing identical events within 2s
let lastEventSig = "";
let lastEventTs = 0;

export function logUserActivity(params: {
  userName?: string | null;
  userEmail?: string | null;
  userRole?: string | null;
  actionType: ActivityActionType;
  module: string;
  workspaceId?: string;
  workspaceName?: string;
  description: string;
  target?: string;
}): void {
  if (!params.userEmail && !params.userName) return;

  const sig = `${params.userEmail}|${params.actionType}|${params.module}|${params.description}|${params.target || ""}`;
  const nowMs = Date.now();
  if (sig === lastEventSig && nowMs - lastEventTs < 2000) {
    return;
  }
  lastEventSig = sig;
  lastEventTs = nowMs;

  const now = new Date(nowMs);
  const entry: Omit<SystemActivityLog, "id"> = {
    timestamp: now.toISOString(),
    timeWib: formatWibTimestamp(now),
    userName: params.userName || params.userEmail || "Pengguna",
    userEmail: params.userEmail || "-",
    userRole: params.userRole || "Unknown",
    actionType: params.actionType,
    module: params.module,
    workspaceId: params.workspaceId || "default",
    workspaceName: params.workspaceName || "Data Utama",
    description: params.description,
    ...(params.target ? { target: params.target } : {}),
  };

  push(ref(db, "system_activity_logs"), entry).catch(() => {});
}

function extractRecordLabel(item: any): string {
  if (!item || typeof item !== "object") return "";
  return (
    item.number ||
    item.woNumber ||
    item.orderNumber ||
    item.docNumber ||
    item.no ||
    item.name ||
    item.title ||
    item.payee ||
    item.customer ||
    item.vendor ||
    item.code ||
    item.id ||
    ""
  );
}

/**
 * Automatically infers CREATE / UPDATE / DELETE from a collection state transition
 * inside useRtdbState and logs it to system_activity_logs.
 */
export function inferAndLogCrudActivity(params: {
  path: string;
  prevVal: unknown;
  nextVal: unknown;
  userName?: string | null;
  userEmail?: string | null;
  userRole?: string | null;
  workspaceId: string;
  workspaceName: string;
}): void {
  // Skip noisy meta collections
  if (params.path === "audit_logs" || params.path === "currency_market") return;

  const moduleName = getCollectionModuleLabel(params.path);

  if (Array.isArray(params.prevVal) && Array.isArray(params.nextVal)) {
    const prevArr = params.prevVal;
    const nextArr = params.nextVal;

    if (nextArr.length > prevArr.length) {
      const diff = nextArr.length - prevArr.length;
      const prevIds = new Set(prevArr.map((x: any) => x?.id ?? x?.number ?? x?.code));
      const added = nextArr.find((x: any) => !prevIds.has(x?.id ?? x?.number ?? x?.code)) || nextArr[0];
      const label = extractRecordLabel(added);
      logUserActivity({
        userName: params.userName,
        userEmail: params.userEmail,
        userRole: params.userRole,
        actionType: "CREATE",
        module: moduleName,
        workspaceId: params.workspaceId,
        workspaceName: params.workspaceName,
        description:
          diff === 1
            ? `Menambahkan data baru${label ? ` (${label})` : ""} di ${moduleName}`
            : `Menambahkan ${diff} data baru di ${moduleName}`,
        target: label ? String(label) : undefined,
      });
      return;
    }

    if (nextArr.length < prevArr.length) {
      const diff = prevArr.length - nextArr.length;
      const nextIds = new Set(nextArr.map((x: any) => x?.id ?? x?.number ?? x?.code));
      const removed = prevArr.find((x: any) => !nextIds.has(x?.id ?? x?.number ?? x?.code));
      const label = extractRecordLabel(removed);
      logUserActivity({
        userName: params.userName,
        userEmail: params.userEmail,
        userRole: params.userRole,
        actionType: "DELETE",
        module: moduleName,
        workspaceId: params.workspaceId,
        workspaceName: params.workspaceName,
        description:
          diff === 1
            ? `Menghapus data${label ? ` (${label})` : ""} dari ${moduleName}`
            : `Menghapus ${diff} data dari ${moduleName}`,
        target: label ? String(label) : undefined,
      });
      return;
    }

    // Same length -> find changed item
    let changedLabel = "";
    for (let i = 0; i < nextArr.length; i++) {
      if (JSON.stringify(prevArr[i]) !== JSON.stringify(nextArr[i])) {
        changedLabel = extractRecordLabel(nextArr[i]);
        break;
      }
    }
    logUserActivity({
      userName: params.userName,
      userEmail: params.userEmail,
      userRole: params.userRole,
      actionType: "UPDATE",
      module: moduleName,
      workspaceId: params.workspaceId,
      workspaceName: params.workspaceName,
      description: `Memperbarui data${changedLabel ? ` (${changedLabel})` : ""} di ${moduleName}`,
      target: changedLabel ? String(changedLabel) : undefined,
    });
    return;
  }

  // Non-array object/primitive update
  logUserActivity({
    userName: params.userName,
    userEmail: params.userEmail,
    userRole: params.userRole,
    actionType: "UPDATE",
    module: moduleName,
    workspaceId: params.workspaceId,
    workspaceName: params.workspaceName,
    description: `Memperbarui konfigurasi / data ${moduleName}`,
  });
}
