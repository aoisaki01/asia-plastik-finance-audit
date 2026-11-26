export type UserRole =
  | "Owner"
  | "Finance Manager"
  | "Accounting Staff"
  | "Restricted Banker"
  | "Staff Gudang";

export interface AuthorizedUserRecord {
  email: string;
  name: string;
  role: UserRole;
  active: boolean;
  addedAt: string;
  addedBy: string;
  phone?: string;
  department?: string;
  employeeId?: string;
  approvalLimit?: number;
  avatarUrl?: string;
  notes?: string;
}

export const BOOTSTRAP_OWNER_EMAIL = "carlossusanto89@gmail.com";

export function normalizeEmail(email?: string | null | unknown): string {
  if (typeof email !== "string") return "";
  return email.trim().toLowerCase();
}

export function encodeEmailKey(email?: string | null | unknown): string {
  const norm = normalizeEmail(email);
  return norm.replace(/[.#$\[\]\/]/g, ",");
}

export function isValidGmail(email?: string | null | unknown): boolean {
  if (typeof email !== "string") return false;
  const normalized = normalizeEmail(email);
  return /^[a-z0-9._%+-]+@gmail\.com$/.test(normalized);
}

export const ALL_ROLES: UserRole[] = [
  "Owner",
  "Finance Manager",
  "Accounting Staff",
  "Restricted Banker",
  "Staff Gudang",
];

export const ROLE_ALLOWED_PATHS: Record<UserRole, string[]> = {
  Owner: [
    "/",
    "/ai",
    "/tugas",
    "/catatan",
    "/dokumen",
    "/pengguna",
    "/kas-bank",
    "/rekonsiliasi",
    "/penjualan",
    "/pembelian",
    "/pemenuhan",
    "/vendor",
    "/biaya-anggaran",
    "/akuntansi",
    "/inventori-produksi",
    "/perpajakan",
    "/laporan",
    "/pengaturan",
    "/dokumentasi",
    "/log-aktivitas",
  ],
  "Finance Manager": [
    "/",
    "/ai",
    "/tugas",
    "/catatan",
    "/dokumen",
    "/pengguna",
    "/kas-bank",
    "/rekonsiliasi",
    "/penjualan",
    "/pembelian",
    "/pemenuhan",
    "/vendor",
    "/biaya-anggaran",
    "/akuntansi",
    "/inventori-produksi",
    "/perpajakan",
    "/laporan",
    "/pengaturan",
    "/dokumentasi",
  ],
  "Accounting Staff": [
    "/",
    "/tugas",
    "/catatan",
    "/dokumen",
    "/pengguna",
    "/kas-bank",
    "/rekonsiliasi",
    "/penjualan",
    "/pembelian",
    "/pemenuhan",
    "/vendor",
    "/biaya-anggaran",
    "/akuntansi",
    "/inventori-produksi",
    "/perpajakan",
    "/laporan",
    "/dokumentasi",
  ],
  "Restricted Banker": [
    "/",
    "/tugas",
    "/catatan",
    "/dokumen",
    "/pengguna",
    "/kas-bank",
    "/rekonsiliasi",
    "/laporan",
    "/dokumentasi",
  ],
  "Staff Gudang": [
    "/",
    "/tugas",
    "/catatan",
    "/dokumen",
    "/pengguna",
    "/inventori-produksi",
    "/pemenuhan",
    "/pembelian",
    "/vendor",
    "/dokumentasi",
  ],
};

export function canAccessAI(role?: UserRole | null): boolean {
  if (!role) return false;
  return role === "Owner" || role === "Finance Manager";
}

/**
 * Daftar tool MCP yang HANYA boleh dijalankan oleh Owner.
 * Mencakup manajemen pengguna/otorisasi, audit log sistem, penghapusan massal/deduplikasi,
 * penutupan periode akuntansi, serta penghapusan rekening bank atau akun COA.
 */
export const OWNER_ONLY_MCP_TOOLS = new Set<string>([
  "list_users",
  "add_user",
  "create_user",
  "update_user",
  "delete_user",
  "get_audit_trail",
  "clean_duplicate_expenses",
  "batch_delete_expenses",
  "deduplicate_financial_records",
  "delete_bank_account",
  "delete_chart_of_account",
  "execute_period_closing",
]);

/**
 * Daftar tool MCP untuk persetujuan (approval) transaksi — hanya Owner & Finance Manager.
 */
export const APPROVAL_MCP_TOOLS = new Set<string>([
  "list_pending_approvals",
  "approve_transaction",
  "reject_transaction",
]);

const RESTRICTED_BANKER_TOOLS = new Set<string>([
  "get_financial_summary",
  "list_bank_accounts",
  "list_bank_mutations",
  "create_bank_mutation",
  "match_reconciliation",
  "unmatch_reconciliation",
  "list_giro_docs",
  "create_giro_doc",
  "update_giro_status",
  "list_personal_notes",
  "create_personal_note",
  "update_personal_note",
  "delete_personal_note",
  "list_tasks",
  "create_task",
  "update_task",
  "toggle_task_status",
]);

const STAFF_GUDANG_TOOLS = new Set<string>([
  "get_inventory_stock",
  "create_inventory_item",
  "update_inventory_stock",
  "list_bill_of_materials",
  "list_work_orders",
  "create_work_order",
  "update_work_order",
  "list_fulfillments",
  "create_fulfillment_order",
  "update_fulfillment_status",
  "list_purchase_orders",
  "list_vendors",
  "list_personal_notes",
  "create_personal_note",
  "update_personal_note",
  "delete_personal_note",
  "list_tasks",
  "create_task",
  "update_task",
  "toggle_task_status",
]);

export interface McpToolPolicyCheck {
  allowed: boolean;
  reason?: string;
}

/**
 * Validasi ketat apakah role tertentu diizinkan mengeksekusi sebuah tool MCP melalui Nala AI.
 */
export function isMcpToolAllowedForRole(
  role: UserRole | string | null | undefined,
  toolName: string
): McpToolPolicyCheck {
  if (!role || typeof role !== "string") {
    return {
      allowed: false,
      reason: "Identitas dan peran pengguna tidak terverifikasi. Akses tool AI ditolak.",
    };
  }

  const cleanTool = (toolName || "").trim();
  if (!cleanTool) {
    return { allowed: false, reason: "Nama tool tidak valid." };
  }

  // Owner memiliki akses penuh ke seluruh tool MCP
  if (role === "Owner") {
    return { allowed: true };
  }

  // Tolak tool berbahaya / penghapusan massal / reset bagi non-Owner
  if (
    OWNER_ONLY_MCP_TOOLS.has(cleanTool) ||
    cleanTool.startsWith("batch_delete") ||
    cleanTool.startsWith("delete_all") ||
    cleanTool.includes("reset_")
  ) {
    return {
      allowed: false,
      reason: `Akses ditolak: Tool '${cleanTool}' dibatasi khusus untuk Owner. Role '${role}' tidak memiliki wewenang untuk manajemen pengguna, log audit, penghapusan massal, tutup buku, atau penghapusan rekening/COA.`,
    };
  }

  // Finance Manager: akses operasional keuangan & approval, kecuali tool khusus Owner
  if (role === "Finance Manager") {
    return { allowed: true };
  }

  // Accounting Staff: operasional CUD tanpa approval & tanpa tool khusus Owner
  if (role === "Accounting Staff") {
    if (APPROVAL_MCP_TOOLS.has(cleanTool)) {
      return {
        allowed: false,
        reason: `Akses ditolak: Role '${role}' tidak memiliki wewenang persetujuan (approval) transaksi.`,
      };
    }
    return { allowed: true };
  }

  // Restricted Banker: khusus kas, bank, mutasi, rekonsiliasi, giro
  if (role === "Restricted Banker") {
    if (RESTRICTED_BANKER_TOOLS.has(cleanTool)) {
      return { allowed: true };
    }
    return {
      allowed: false,
      reason: `Akses ditolak: Role '${role}' hanya diizinkan mengakses data Kas & Bank, Mutasi, Rekonsiliasi, dan Giro.`,
    };
  }

  // Staff Gudang: khusus inventori, produksi, pemenuhan, PO, dan vendor
  if (role === "Staff Gudang") {
    if (STAFF_GUDANG_TOOLS.has(cleanTool)) {
      return { allowed: true };
    }
    return {
      allowed: false,
      reason: `Akses ditolak: Role '${role}' hanya diizinkan mengakses data Inventori, Produksi, Pemenuhan, PO, dan Vendor.`,
    };
  }

  return {
    allowed: false,
    reason: `Akses ditolak: Role '${role}' tidak dikenali atau tidak memiliki izin AI.`,
  };
}

/**
 * Ringkasan batasan AI per role untuk ditampilkan di UI atau disuntikkan ke system prompt.
 */
export function getAiRolePolicySummary(role?: UserRole | string | null): string {
  switch (role) {
    case "Owner":
      return "Akses penuh ke seluruh data, analisis, pencatatan, persetujuan, dan pemeliharaan sistem.";
    case "Finance Manager":
      return "Akses operasional keuangan, laporan, dan approval transaksi. Dibatasi dari manajemen pengguna, log aktivitas/audit, penghapusan massal, hapus rekening/COA, dan tutup buku periode.";
    default:
      return "Akses AI Asisten dibatasi khusus untuk Owner dan Finance Manager.";
  }
}

/**
 * Integrasi MCP dan dokumentasinya hanya dapat dilihat dan diakses oleh Owner.
 */
export function canAccessMCPDocs(role?: UserRole | null): boolean {
  if (!role) return false;
  return role === "Owner";
}

/**
 * Validasi apakah role tertentu diizinkan mengakses modul bisnis tertentu.
 */
export function canAccessModule(
  role: UserRole | string | null | undefined,
  moduleName?: string | null
): boolean {
  if (!role) return false;
  if (role === "Owner" || role === "Finance Manager") return true;
  if (!moduleName || typeof moduleName !== "string") return false;

  const m = moduleName.toLowerCase().trim();
  if (
    m.includes("beli") ||
    m.includes("pembelian") ||
    m.includes("vendor") ||
    m.includes("procurement") ||
    m.includes("po")
  ) {
    return role === "Accounting Staff" || role === "Staff Gudang";
  }
  if (
    m.includes("inventori") ||
    m.includes("gudang") ||
    m.includes("produksi") ||
    m.includes("spk") ||
    m.includes("wo") ||
    m.includes("pemenuhan") ||
    m.includes("logistik")
  ) {
    return role === "Accounting Staff" || role === "Staff Gudang";
  }
  if (
    m.includes("kas") ||
    m.includes("bank") ||
    m.includes("rekonsiliasi") ||
    m.includes("mutasi")
  ) {
    return role === "Accounting Staff" || role === "Restricted Banker";
  }
  if (
    m.includes("jual") ||
    m.includes("penjualan") ||
    m.includes("invoice") ||
    m.includes("faktur")
  ) {
    return role === "Accounting Staff";
  }
  if (
    m.includes("biaya") ||
    m.includes("anggaran") ||
    m.includes("beban") ||
    m.includes("expense")
  ) {
    return role === "Accounting Staff";
  }
  if (
    m.includes("akun") ||
    m.includes("coa") ||
    m.includes("akuntansi") ||
    m.includes("jurnal") ||
    m.includes("pajak") ||
    m.includes("perpajakan") ||
    m.includes("coretax")
  ) {
    return role === "Accounting Staff";
  }
  if (m.includes("tugas") || m.includes("catatan")) {
    return true;
  }
  if (
    m.includes("sistem") ||
    m.includes("otorisasi") ||
    m.includes("pengaturan") ||
    m.includes("user")
  ) {
    return false;
  }
  return false;
}

/**
 * Validasi apakah role tertentu memiliki izin melihat dokumen atau record spesifik
 * berdasarkan nomor dokumen, module induk, atau tautan path yang dituju.
 */
export function canAccessDocument(
  role: UserRole | string | null | undefined,
  targetModuleOrPath?: string | null
): boolean {
  if (!role) return false;
  if (typeof targetModuleOrPath === "string") {
    const checkLog = targetModuleOrPath.toLowerCase().trim();
    if (checkLog.includes("/log-aktivitas") || checkLog.includes("log aktivitas")) {
      return role === "Owner";
    }
  }
  if (role === "Owner" || role === "Finance Manager") return true;
  if (!targetModuleOrPath || typeof targetModuleOrPath !== "string") return true;

  const p = targetModuleOrPath.toLowerCase().trim();

  // Modul AI Asisten
  if (p.includes("/ai") || p.includes("asisten ai")) {
    return canAccessAI(role as UserRole);
  }

  // Modul Pengaturan / Otorisasi
  if (
    p.includes("/pengaturan") ||
    p.includes("pengaturan") ||
    p.includes("otorisasi")
  ) {
    return canAccessPath(role as UserRole, "/pengaturan");
  }

  // Modul Penjualan & Faktur (INV-)
  if (
    p.includes("/penjualan") ||
    p.includes("penjualan") ||
    p.includes("faktur") ||
    p.startsWith("inv-") ||
    p.includes("?id=inv-") ||
    p.includes("id=inv-")
  ) {
    return canAccessPath(role as UserRole, "/penjualan");
  }

  // Modul Biaya & Pengeluaran Beban (EXP-)
  if (
    p.includes("/biaya-anggaran") ||
    p.includes("biaya") ||
    p.includes("beban") ||
    p.includes("anggaran") ||
    p.startsWith("exp-") ||
    p.includes("?id=exp-") ||
    p.includes("id=exp-")
  ) {
    return canAccessPath(role as UserRole, "/biaya-anggaran");
  }

  // Modul Kas & Bank (MUT-, BG-)
  if (
    p.includes("/kas-bank") ||
    p.includes("kas & bank") ||
    p.includes("mutasi") ||
    p.startsWith("mut-") ||
    p.startsWith("bg-") ||
    p.includes("?id=mut-") ||
    p.includes("id=mut-") ||
    p.includes("?id=bg-") ||
    p.includes("id=bg-")
  ) {
    return canAccessPath(role as UserRole, "/kas-bank");
  }

  // Modul Rekonsiliasi
  if (p.includes("/rekonsiliasi") || p.includes("rekonsiliasi")) {
    return canAccessPath(role as UserRole, "/rekonsiliasi");
  }

  // Modul Pembelian (PO-, PR-)
  if (
    p.includes("/pembelian") ||
    p.includes("pembelian") ||
    p.startsWith("po-") ||
    p.startsWith("pr-") ||
    p.includes("?id=po-") ||
    p.includes("id=po-") ||
    p.includes("?id=pr-") ||
    p.includes("id=pr-")
  ) {
    return canAccessPath(role as UserRole, "/pembelian");
  }

  // Modul Inventori & Produksi (SPK-, WO-)
  if (
    p.includes("/inventori-produksi") ||
    p.includes("inventori") ||
    p.includes("produksi") ||
    p.startsWith("spk-") ||
    p.startsWith("wo-") ||
    p.includes("?id=spk-") ||
    p.includes("id=spk-") ||
    p.includes("?id=wo-") ||
    p.includes("id=wo-")
  ) {
    return canAccessPath(role as UserRole, "/inventori-produksi");
  }

  // Modul Pemenuhan & Logistik (SJ-, DO-)
  if (
    p.includes("/pemenuhan") ||
    p.includes("pemenuhan") ||
    p.includes("logistik") ||
    p.startsWith("sj-") ||
    p.startsWith("do-") ||
    p.includes("?id=sj-") ||
    p.includes("id=sj-") ||
    p.includes("?id=do-") ||
    p.includes("id=do-")
  ) {
    return canAccessPath(role as UserRole, "/pemenuhan");
  }

  // Modul Akuntansi (JV-)
  if (
    p.includes("/akuntansi") ||
    p.includes("akuntansi") ||
    p.startsWith("jv-") ||
    p.includes("?id=jv-") ||
    p.includes("id=jv-")
  ) {
    return canAccessPath(role as UserRole, "/akuntansi");
  }

  // Modul Perpajakan (BGR-)
  if (
    p.includes("/perpajakan") ||
    p.includes("perpajakan") ||
    p.includes("pajak") ||
    p.startsWith("bgr-") ||
    p.includes("?id=bgr-") ||
    p.includes("id=bgr-")
  ) {
    return canAccessPath(role as UserRole, "/perpajakan");
  }

  // Modul Laporan
  if (p.includes("/laporan") || p.includes("laporan")) {
    return canAccessPath(role as UserRole, "/laporan");
  }

  // Modul Vendor Rekanan
  if (
    p.includes("/vendor") ||
    p.startsWith("vnd-") ||
    p.includes("?id=vnd-") ||
    p.includes("id=vnd-")
  ) {
    return canAccessPath(role as UserRole, "/vendor");
  }

  return true;
}

export function canAccessPath(
  role: UserRole | string | null | undefined,
  pathname?: string | null
): boolean {
  if (!role) return false;
  if (role === "Owner") return true;
  if (!pathname || typeof pathname !== "string") return false;

  const cleanPath = pathname.trim();
  const allowed =
    role in ROLE_ALLOWED_PATHS
      ? ROLE_ALLOWED_PATHS[role as UserRole] ?? []
      : [];

  if (cleanPath === "/" || cleanPath === "") {
    return allowed.includes("/");
  }

  return allowed.some((p) => {
    if (!p || typeof p !== "string" || p === "/") return false;
    return (
      cleanPath === p ||
      cleanPath.startsWith(`${p}/`) ||
      cleanPath.startsWith(`${p}?`) ||
      cleanPath.startsWith(p)
    );
  });
}

/**
 * Only Owner (specifically carlossusanto89@gmail.com) can manage/invite authorized users.
 * Finance Manager has full application access EXCEPT inviting/managing users.
 */
export function canManageAuthorization(role: UserRole, email?: string): boolean {
  if (email && normalizeEmail(email) === BOOTSTRAP_OWNER_EMAIL) {
    return true;
  }
  return role === "Owner";
}

/**
 * Owner and Finance Manager can approve transactions (Purchase Orders, Sales Invoices, Expenses).
 * Accounting Staff, Restricted Banker, and Staff Gudang CANNOT approve ("staff cuma CUD tanpa approve").
 */
export function canApproveTransactions(role: UserRole): boolean {
  return role === "Owner" || role === "Finance Manager";
}

/**
 * Only Owner can execute danger-zone total database reset.
 */
export function canResetFinancialData(role: UserRole, email?: string): boolean {
  if (email) {
    return normalizeEmail(email) === BOOTSTRAP_OWNER_EMAIL;
  }
  return role === "Owner";
}

/**
 * Human-readable role capability descriptions for UI badges and audit notes.
 */
export function getRoleDescription(role: UserRole): string {
  switch (role) {
    case "Owner":
      return "Akses penuh sistem, otorisasi pengguna, approval transaksi & reset database";
    case "Finance Manager":
      return "Akses aplikasi penuh & approval transaksi (kecuali invite pengguna & reset data)";
    case "Accounting Staff":
      return "Operasional CUD (Create, Update, Delete) tanpa hak approval transaksi";
    case "Restricted Banker":
      return "Spesialis operasional Kas & Bank, mutasi, rekonsiliasi & kartu sandbox";
    case "Staff Gudang":
      return "Spesialis stok bahan baku, opname gudang, work orders & penerimaan PO";
    default:
      return "";
  }
}
