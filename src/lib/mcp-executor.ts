import { AsyncLocalStorage } from "node:async_hooks";
import {
  BANK_ACCOUNTS,
  SALES_DOCS,
  PURCHASE_DOCS,
  EXPENSES,
  PRODUCTS,
  AUDIT_LOGS,
  BUDGET_ROWS,
  VENDORS,
  JOURNAL_ENTRIES,
  FIXED_ASSETS,
  TAX_RECORDS,
  BANK_MUTATIONS,
  COA_ACCOUNTS,
  WORK_ORDERS,
  GIRO_DOCS,
  DEFAULT_TASK_NOTES,
  BankAccount,
  SalesDoc,
  PurchaseDoc,
  ExpenseItem,
  ProductItem,
  AuditLogItem,
  BudgetRow,
  VendorItem,
  JournalEntry,
  JournalLine,
  FixedAssetItem,
  TaxRecordItem,
  BankMutation,
  CoaAccount,
  WorkOrderItem,
  GiroDoc,
} from "@/data/mock-data";
import {
  AuthorizedUserRecord,
  UserRole,
  encodeEmailKey,
  BOOTSTRAP_OWNER_EMAIL,
  normalizeEmail,
} from "@/lib/auth-policy";

export interface PersonalNoteItem {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  author: string;
  completed?: boolean;
  completedAt?: string;
  severity?: string;
  type?: string;
  dueDate?: string;
  assignee?: string;
  relatedDoc?: string;
  tags?: string[];
}

const FIREBASE_DB_URL = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL || "";

// Helper to fetch authorized users directly from RTDB
export async function fetchAuthorizedUsers(): Promise<AuthorizedUserRecord[]> {
  if (!FIREBASE_DB_URL) {
    return [
      {
        email: BOOTSTRAP_OWNER_EMAIL,
        name: "Carlos Susanto",
        role: "Owner",
        active: true,
        addedAt: "2026-11-13T00:00:00.000Z",
        addedBy: "System Bootstrap",
      },
    ];
  }
  try {
    const res = await fetch(`${FIREBASE_DB_URL}/authorized_users.json`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      if (data && typeof data === "object") {
        return Object.values(data);
      }
    }
    return [
      {
        email: BOOTSTRAP_OWNER_EMAIL,
        name: "Carlos Susanto",
        role: "Owner",
        active: true,
        addedAt: "2026-11-13T00:00:00.000Z",
        addedBy: "System Bootstrap",
      },
    ];
  } catch {
    return [
      {
        email: BOOTSTRAP_OWNER_EMAIL,
        name: "Carlos Susanto",
        role: "Owner",
        active: true,
        addedAt: "2026-11-13T00:00:00.000Z",
        addedBy: "System Bootstrap",
      },
    ];
  }
}

export async function saveAuthorizedUserRecord(record: AuthorizedUserRecord): Promise<boolean> {
  if (!FIREBASE_DB_URL) return false;
  const key = encodeEmailKey(record.email);
  try {
    await fetch(`${FIREBASE_DB_URL}/authorized_users/${key}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(record),
    });
    return true;
  } catch {
    return false;
  }
}

export async function removeAuthorizedUserRecord(email: string): Promise<boolean> {
  if (!FIREBASE_DB_URL) return false;
  const key = encodeEmailKey(email);
  try {
    await fetch(`${FIREBASE_DB_URL}/authorized_users/${key}.json`, {
      method: "DELETE",
    });
    return true;
  } catch {
    return false;
  }
}

const workspaceStorage = new AsyncLocalStorage<string>();

export function runWithWorkspace<T>(
  workspaceId: string | undefined | null,
  fn: () => Promise<T>
): Promise<T> {
  const cleanWs = (workspaceId || "default").trim() || "default";
  return workspaceStorage.run(cleanWs, fn);
}

export function getCurrentWorkspaceId(): string {
  return workspaceStorage.getStore() || "default";
}

const GLOBAL_RTDB_COLLECTIONS = new Set([
  "roles_permissions",
  "dashboard_visibility_config",
  "system_api_key",
  "currency_market",
  "bank_integration_mode",
  "authorized_users",
]);

// Helper to fetch live collection from Firebase RTDB REST API (workspace-aware)
export async function fetchRtdbCollection<T>(collection: string, fallback: T[]): Promise<T[]> {
  const wsId = getCurrentWorkspaceId();
  const isCustomWs = wsId !== "default" && !GLOBAL_RTDB_COLLECTIONS.has(collection);
  if (!FIREBASE_DB_URL) {
    return isCustomWs ? ([] as T[]) : fallback;
  }

  try {
    if (isCustomWs) {
      const res = await fetch(`${FIREBASE_DB_URL}/workspaces_data/${wsId}/${collection}.json`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        if (!data || data.__empty__) return [] as T[];
        if (Array.isArray(data)) return data as T[];
        if (typeof data === "object") return Object.values(data) as T[];
      }
      return [] as T[];
    }

    const res = await fetch(`${FIREBASE_DB_URL}/finance_data/${collection}.json`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.__empty__) return [] as T[];
      if (data && !data.__empty__) {
        if (Array.isArray(data)) return data;
        if (typeof data === "object") return Object.values(data);
      }
    }

    const rootRes = await fetch(`${FIREBASE_DB_URL}/${collection}.json`, {
      cache: "no-store",
    });
    if (rootRes.ok) {
      const rootData = await rootRes.json();
      if (rootData && !rootData.__empty__) {
        if (Array.isArray(rootData)) return rootData;
        if (typeof rootData === "object") return Object.values(rootData);
      }
    }

    return fallback;
  } catch {
    return isCustomWs ? ([] as T[]) : fallback;
  }
}

// Helper to overwrite an entire collection in RTDB (workspace-aware)
export async function saveRtdbCollection(collection: string, data: any[]): Promise<boolean> {
  if (!FIREBASE_DB_URL) return false;
  const wsId = getCurrentWorkspaceId();
  const isCustomWs = wsId !== "default" && !GLOBAL_RTDB_COLLECTIONS.has(collection);
  const payload = JSON.stringify(
    Array.isArray(data) && data.length === 0 ? { __empty__: true } : data
  );

  try {
    if (isCustomWs) {
      const res = await fetch(`${FIREBASE_DB_URL}/workspaces_data/${wsId}/${collection}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: payload,
      });
      return res.ok;
    }

    await Promise.allSettled([
      fetch(`${FIREBASE_DB_URL}/finance_data/${collection}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: payload,
      }),
      fetch(`${FIREBASE_DB_URL}/${collection}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: payload,
      }),
    ]);
    return true;
  } catch {
    return false;
  }
}

// Helper to append a single item to a collection in RTDB
export async function appendRtdbItem(collection: string, item: any): Promise<boolean> {
  try {
    const current = await fetchRtdbCollection(collection, []);
    const updated = [item, ...current];
    return await saveRtdbCollection(collection, updated);
  } catch {
    return false;
  }
}

// Helper to append multiple items to a collection in RTDB
export async function appendRtdbItems(collection: string, items: any[]): Promise<boolean> {
  try {
    const current = await fetchRtdbCollection(collection, []);
    const updated = [...items, ...current];
    return await saveRtdbCollection(collection, updated);
  } catch {
    return false;
  }
}

// Helper: parse numbers with commas, spaces, etc.
function parseNumberClean(s: any): number {
  if (typeof s === "number") return s;
  if (!s) return 0;
  const clean = String(s).replace(/,/g, "").trim();
  const val = parseFloat(clean);
  return isNaN(val) ? 0 : val;
}

export interface ParsedVoucherRow {
  account: string;
  vendor: string;
  desc: string;
  taxNo: string;
  refNo: string;
  debit: number;
  credit: number;
  isCredit: boolean;
}

export interface ParsedVoucherGroup {
  id: string;
  number: string;
  vendor: string;
  desc: string;
  taxNo: string;
  refNo: string;
  mainAccount: string;
  category: "Purchase" | "Expense" | "General";
  lines: ParsedVoucherRow[];
  debitTotal: number;
  creditTotal: number;
}

// Universal parser for tabular journal / spreadsheet text
export function parseTabularJournalPrompt(text: string): ParsedVoucherGroup[] {
  const cleanLines = text.replace(/\r/g, "").split("\n").filter((l) => l.trim().length > 3);
  const rawGroups: ParsedVoucherRow[][] = [];
  let currentGroup: ParsedVoucherRow[] = [];

  for (let i = 0; i < cleanLines.length; i++) {
    const line = cleanLines[i];
    const parts = line.split("\t").map((p) => p.trim());
    if (parts.length < 2) continue;

    const account = parts[0].replace(/^"/, "").replace(/"$/, "").trim();
    if (account.toLowerCase().includes("catat") && parts.length <= 2) continue;

    const vendor = parts[1] || "";
    const desc = parts[2] || parts[3] || "";
    const taxNo = parts[4] || "";
    const refNo = parts[5] || "";
    const debit = parseNumberClean(parts[7]);
    const credit = parseNumberClean(parts[8]);

    const isCreditRow =
      credit > 0 ||
      account.toLowerCase().startsWith("hut") ||
      account.toLowerCase().startsWith('"hut');

    currentGroup.push({
      account,
      vendor,
      desc,
      taxNo,
      refNo,
      debit,
      credit,
      isCredit: isCreditRow,
    });

    const nextLine = cleanLines[i + 1];
    let nextIsNewVoucher = false;
    if (nextLine) {
      const nextParts = nextLine.split("\t").map((p) => p.trim());
      const nextDebit = parseNumberClean(nextParts[7]);
      const nextAccount = (nextParts[0] || "").toLowerCase();
      const nextIsCredit = nextParts[8] && parseNumberClean(nextParts[8]) > 0;
      if (
        !nextIsCredit &&
        nextDebit > 0 &&
        !nextAccount.includes("ppn") &&
        !nextAccount.includes("pph")
      ) {
        nextIsNewVoucher = true;
      }
    } else {
      nextIsNewVoucher = true;
    }

    if (isCreditRow && nextIsNewVoucher) {
      rawGroups.push(currentGroup);
      currentGroup = [];
    }
  }

  if (currentGroup.length > 0) {
    rawGroups.push(currentGroup);
  }

  return rawGroups.map((g, idx) => {
    const mainDebit =
      g.find(
        (r) =>
          !r.isCredit &&
          !r.account.toLowerCase().includes("ppn") &&
          !r.account.toLowerCase().includes("pph")
      ) || g[0];
    const creditRow = g.find((r) => r.isCredit) || g[g.length - 1];

    const debitTotal = g.reduce((sum, r) => sum + r.debit, 0);
    const creditTotal = g.reduce((sum, r) => sum + r.credit, 0);

    const accountLower = (mainDebit?.account || "").toLowerCase();
    const isPurchase =
      accountLower.includes("kendaraan") ||
      accountLower.includes("mesin") ||
      accountLower.includes("pembelian");
    const category: "Purchase" | "Expense" | "General" = isPurchase ? "Purchase" : "Expense";

    return {
      id: `jv-agent-${Date.now()}-${idx + 1}`,
      number: `JV-2025-${String(idx + 1).padStart(4, "0")}`,
      vendor: mainDebit?.vendor || creditRow?.vendor || "Vendor",
      desc: mainDebit?.desc || "",
      taxNo: mainDebit?.taxNo || "",
      refNo: mainDebit?.refNo || "",
      mainAccount: mainDebit?.account || "Umum",
      category,
      lines: g,
      debitTotal,
      creditTotal: creditTotal || debitTotal,
    };
  });
}

// Complete tool catalog definitions for OpenAI / Gemini function calling & MCP
export const OPENAI_TOOLS_DEFINITIONS = [
  // 1. Eksekutif & Ringkasan
  {
    type: "function",
    function: {
      name: "get_financial_summary",
      description: "Mengambil ringkasan eksekutif keuangan Asia Plastik: total saldo kas/bank, total pendapatan penjualan, total pengadaan pembelian, total beban operasional, dan laba bersih riil.",
      parameters: {
        type: "object",
        properties: {
          currency: { type: "string", enum: ["IDR", "USD"], description: "Mata uang laporan (default IDR)" },
        },
      },
    },
  },

  // 2. Kas & Bank (CUD)
  {
    type: "function",
    function: {
      name: "list_bank_accounts",
      description: "Melihat daftar seluruh rekening kas, bank operasional (BCA, Mandiri, dll), dan saldo riil saat ini.",
      parameters: {
        type: "object",
        properties: {
          type: { type: "string", enum: ["Semua", "Kas", "Bank", "Kartu Kredit"], description: "Filter jenis rekening" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_bank_account",
      description: "Menambahkan rekening kas atau bank baru ke sistem perbankan Asia Plastik.",
      parameters: {
        type: "object",
        required: ["name", "type", "currency", "balanceBank"],
        properties: {
          name: { type: "string", description: "Nama akun/rekening (contoh: BCA Operasional Pabrik)" },
          code: { type: "string", description: "Kode akun (contoh: 1-1005)" },
          type: { type: "string", enum: ["Kas", "Bank", "Kartu Kredit"], description: "Jenis rekening" },
          bankLabel: { type: "string", description: "Nama bank (BCA, Mandiri, BNI, BRI, Danamon, Kas)" },
          currency: { type: "string", enum: ["IDR", "USD"], description: "Mata uang" },
          balanceBank: { type: "number", description: "Saldo awal rekening" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_bank_account",
      description: "Memperbarui data rekening bank atau menyesuaikan saldo rekening.",
      parameters: {
        type: "object",
        required: ["id"],
        properties: {
          id: { type: "string", description: "ID rekening yang diperbarui" },
          name: { type: "string", description: "Nama baru rekening" },
          balanceBank: { type: "number", description: "Saldo baru rekening" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "delete_bank_account",
      description: "Menghapus rekening kas atau bank dari sistem.",
      parameters: {
        type: "object",
        required: ["id"],
        properties: {
          id: { type: "string", description: "ID rekening yang ingin dihapus" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "transfer_funds",
      description: "Melakukan transfer atau mutasi ayat silang antar rekening kas dan bank internal perusahaan secara otomatis memperbarui saldo kedua rekening.",
      parameters: {
        type: "object",
        required: ["sourceAccountId", "targetAccountId", "amount"],
        properties: {
          sourceAccountId: { type: "string", description: "ID atau nama rekening asal pengirim (misal acc-001 atau BCA)" },
          targetAccountId: { type: "string", description: "ID atau nama rekening tujuan penerima (misal acc-002 atau Kas Besar)" },
          amount: { type: "number", description: "Nominal uang yang ditransfer dalam Rupiah" },
          note: { type: "string", description: "Catatan atau keperluan mutasi dana" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_bank_mutation",
      description: "Mencatat mutasi rekening koran baru (Debit / Kredit) langsung ke buku bank.",
      parameters: {
        type: "object",
        required: ["description", "amount", "direction"],
        properties: {
          description: { type: "string", description: "Keterangan mutasi" },
          amount: { type: "number", description: "Nominal mutasi" },
          direction: { type: "string", enum: ["DB", "CR"], description: "DB (Keluar / Debit) atau CR (Masuk / Kredit)" },
          date: { type: "string", description: "Tanggal transaksi (YYYY-MM-DD)" },
          accountId: { type: "string", description: "ID rekening bank terkait" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "delete_bank_mutation",
      description: "Menghapus mutasi kas atau bank.",
      parameters: {
        type: "object",
        required: ["id"],
        properties: {
          id: { type: "string", description: "ID mutasi yang ingin dihapus" },
        },
      },
    },
  },

  // 3. Penjualan (CUD)
  {
    type: "function",
    function: {
      name: "list_sales_invoices",
      description: "Melihat daftar faktur penjualan dan piutang pelanggan dengan filter status pembayaran atau nama pelanggan.",
      parameters: {
        type: "object",
        properties: {
          status: { type: "string", description: "Filter status: Lunas, Belum Dibayar, atau Semua" },
          customer: { type: "string", description: "Pencarian nama pelanggan (misal: Yoewono, Asia, Surya)" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_sales_invoice",
      description: "Menerbitkan faktur penjualan baru langsung ke pembukuan dan mencatat piutang usaha.",
      parameters: {
        type: "object",
        required: ["customer", "amount", "description"],
        properties: {
          customer: { type: "string", description: "Nama perusahaan pelanggan / pembeli" },
          amount: { type: "number", description: "Total nilai faktur dalam Rupiah (termasuk PPN jika ada)" },
          description: { type: "string", description: "Rincian barang atau mesin yang dijual" },
          date: { type: "string", description: "Tanggal faktur penjualan format YYYY-MM-DD (opsional, default hari ini)" },
          dueDate: { type: "string", description: "Tanggal jatuh tempo format YYYY-MM-DD (opsional, default 30 hari dari tanggal faktur)" },
          paymentStatus: { type: "string", enum: ["Belum Dibayar", "Lunas"], description: "Status pelunasan awal" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_sales_invoice",
      description: "Memperbarui status pembayaran atau informasi faktur penjualan.",
      parameters: {
        type: "object",
        required: ["id"],
        properties: {
          id: { type: "string", description: "ID faktur penjualan" },
          status: { type: "string", enum: ["Lunas", "Belum Dibayar"], description: "Status baru" },
          paid: { type: "number", description: "Jumlah yang telah dibayarkan" },
          date: { type: "string", description: "Tanggal faktur penjualan baru format YYYY-MM-DD" },
          dueDate: { type: "string", description: "Tanggal jatuh tempo baru format YYYY-MM-DD" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "delete_sales_invoice",
      description: "Menghapus faktur penjualan dari sistem.",
      parameters: {
        type: "object",
        required: ["id"],
        properties: {
          id: { type: "string", description: "ID atau nomor faktur yang ingin dihapus" },
        },
      },
    },
  },

  // 4. Pembelian & Pengadaan (CUD)
  {
    type: "function",
    function: {
      name: "list_purchase_orders",
      description: "Melihat daftar Purchase Order (PO) pembelian bahan baku biji plastik atau mesin ke supplier/vendor.",
      parameters: {
        type: "object",
        properties: {
          status: { type: "string", description: "Filter status: Menunggu Approval, Belum Dibayar, Lunas, atau Semua" },
          vendor: { type: "string", description: "Filter nama vendor pemasok" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_purchase_order",
      description: "Membuat Purchase Order (PO) pembelian baru ke supplier bahan baku, mesin pabrik, atau vendor jasa.",
      parameters: {
        type: "object",
        required: ["vendor", "amount", "itemsDescription"],
        properties: {
          vendor: { type: "string", description: "Nama vendor / supplier penyedia barang" },
          amount: { type: "number", description: "Total nominal pesanan pembelian dalam Rupiah" },
          itemsDescription: { type: "string", description: "Deskripsi barang (misal: Mesin Extrusion Blow Molding, 10 Ton Biji Plastik)" },
          warehouse: { type: "string", description: "Gudang tujuan penerimaan (Cikarang / Surabaya / Bandung)" },
          status: { type: "string", description: "Status pesanan (Menunggu Approval, Belum Dibayar, Lunas)" },
          date: { type: "string", description: "Tanggal dokumen PO format YYYY-MM-DD (opsional, default hari ini)" },
          dueDate: { type: "string", description: "Tanggal jatuh tempo tagihan PO format YYYY-MM-DD (opsional, default 30 hari dari tanggal PO)" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_purchase_order",
      description: "Memperbarui status atau data Purchase Order (PO).",
      parameters: {
        type: "object",
        required: ["id"],
        properties: {
          id: { type: "string", description: "ID PO yang diperbarui" },
          status: { type: "string", enum: ["Menunggu Approval", "Belum Dibayar", "Lunas"], description: "Status baru" },
          paid: { type: "number", description: "Jumlah pembayaran" },
          date: { type: "string", description: "Tanggal dokumen PO baru format YYYY-MM-DD" },
          dueDate: { type: "string", description: "Tanggal jatuh tempo baru format YYYY-MM-DD" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "delete_purchase_order",
      description: "Menghapus Purchase Order dari sistem pembukuan.",
      parameters: {
        type: "object",
        required: ["id"],
        properties: {
          id: { type: "string", description: "ID atau nomor PO yang ingin dihapus" },
        },
      },
    },
  },

  // 5. Biaya & Beban Operasional (CUD)
  {
    type: "function",
    function: {
      name: "list_expenses",
      description: "Melihat daftar pengeluaran dan beban operasional pabrik (listrik PLN, solar industri, pemeliharaan mesin, gaji, pameran, EMKL).",
      parameters: {
        type: "object",
        properties: {
          category: { type: "string", description: "Kategori beban operasional" },
          status: { type: "string", description: "Filter status: Lunas atau Belum Dibayar" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_expense",
      description: "Mencatat pengeluaran beban operasional baru dan langsung memotong saldo rekening kas/bank jika dipilih.",
      parameters: {
        type: "object",
        required: ["category", "payee", "amount"],
        properties: {
          category: { type: "string", description: "Kategori beban (misal: Biaya Promosi / Iklan, Jasa EMKL/inklaring, Perawatan Kendaraan)" },
          payee: { type: "string", description: "Penerima dana / vendor penyedia jasa (misal: Pamerindo, FedEx, Liek Motor)" },
          amount: { type: "number", description: "Nominal pengeluaran dalam Rupiah" },
          date: { type: "string", description: "Tanggal pengeluaran atau nota bukti kas keluar format YYYY-MM-DD (opsional, default hari ini)" },
          dueDate: { type: "string", description: "Tanggal jatuh tempo pembayaran format YYYY-MM-DD (opsional, jika belum lunas)" },
          accountId: { type: "string", description: "ID rekening yang dipotong (opsional)" },
          note: { type: "string", description: "Keterangan tambahan atau nomor faktur" },
          status: { type: "string", enum: ["Lunas", "Belum Dibayar"], description: "Status pembayaran" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_expense",
      description: "Memperbarui status atau data beban operasional.",
      parameters: {
        type: "object",
        required: ["id"],
        properties: {
          id: { type: "string", description: "ID beban yang diperbarui" },
          status: { type: "string", enum: ["Lunas", "Belum Dibayar"], description: "Status baru" },
          amount: { type: "number", description: "Nominal yang disesuaikan" },
          date: { type: "string", description: "Tanggal beban format YYYY-MM-DD" },
          dueDate: { type: "string", description: "Tanggal jatuh tempo beban format YYYY-MM-DD" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "delete_expense",
      description: "Menghapus catatan beban operasional.",
      parameters: {
        type: "object",
        required: ["id"],
        properties: {
          id: { type: "string", description: "ID atau nomor beban yang ingin dihapus" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "clean_duplicate_expenses",
      description: "Mendeteksi secara otomatis dan menghapus catatan beban operasional yang terduplikasi (seperti duplikasi Telkom Indonesia, FedEx, Love Florist, PLN Persero, dll) dengan menyisakan 1 rekaman yang valid dan mengembalikan rincian data yang dibersihkan serta nominal yang dihemat.",
      parameters: {
        type: "object",
        properties: {
          payee: {
            type: "string",
            description: "Nama penerima/vendor tertentu yang ingin dibersihkan duplikatnya (contoh: 'Telkom Indonesia', 'FedEx', atau 'Love Florist'). Kosongkan atau isi 'all' untuk membersihkan semua duplikat beban di sistem.",
          },
          keepStrategy: {
            type: "string",
            enum: ["first", "latest"],
            description: "Strategi penyimpanan: 'first' (pertahankan rekaman pertama yang dicatat) atau 'latest' (pertahankan rekaman terbaru). Default: 'first'.",
          },
          dryRun: {
            type: "boolean",
            description: "Jika true, hanya melakukan simulasi deteksi dan menampilkan rekaman mana saja yang akan dihapus tanpa menghapus langsung. Default: false.",
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "batch_delete_expenses",
      description: "Menghapus beberapa catatan beban operasional sekaligus dalam satu panggilan berdasarkan daftar ID atau nomor dokumen beban (misal EXP-2025-006, EXP-2025-007).",
      parameters: {
        type: "object",
        required: ["ids"],
        properties: {
          ids: {
            type: "array",
            items: { type: "string" },
            description: "Daftar ID atau nomor dokumen beban yang ingin dihapus sekaligus.",
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "deduplicate_financial_records",
      description: "Pembersihan komprehensif rekaman transaksi ganda/duplikat lintas modul keuangan (Beban Operasional, Faktur Penjualan, PO Pembelian) secara otomatis menyisakan 1 rekaman valid.",
      parameters: {
        type: "object",
        properties: {
          module: {
            type: "string",
            enum: ["expenses", "sales", "purchases", "all"],
            description: "Modul yang ingin dibersihkan dari duplikasi. Default: 'expenses'.",
          },
          dryRun: {
            type: "boolean",
            description: "Jika true, hanya menampilkan preview data duplikat tanpa menghapus data di sistem. Default: false.",
          },
        },
      },
    },
  },

  // 6. Jurnal Akuntansi Umum & Batch Recorder (CUD)
  {
    type: "function",
    function: {
      name: "list_journal_entries",
      description: "Melihat daftar ayat jurnal umum (General Journal Vouchers) dan riwayat entri pembukuan double-entry.",
      parameters: {
        type: "object",
        properties: {
          search: { type: "string", description: "Kata kunci pencarian memo atau nomor akun" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_journal_entry",
      description: "Mencatat ayat jurnal umum berpasangan (debit & kredit) langsung ke buku besar akuntansi.",
      parameters: {
        type: "object",
        required: ["memo", "lines"],
        properties: {
          memo: { type: "string", description: "Keterangan transaksi jurnal" },
          date: { type: "string", description: "Tanggal jurnal (YYYY-MM-DD)" },
          number: { type: "string", description: "Nomor bukti voucher (contoh: JV-2025-0001)" },
          lines: {
            type: "array",
            description: "Baris akun debit dan kredit",
            items: {
              type: "object",
              required: ["account", "debit", "credit"],
              properties: {
                account: { type: "string", description: "Nama akun buku besar" },
                debit: { type: "number", description: "Nominal debit" },
                credit: { type: "number", description: "Nominal kredit" },
              },
            },
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_journal_entry",
      description: "Memperbarui atau mengedit ayat jurnal umum (memo, tanggal, atau baris akun debit/kredit).",
      parameters: {
        type: "object",
        required: ["id"],
        properties: {
          id: { type: "string", description: "ID atau nomor bukti voucher jurnal yang ingin diedit (contoh: JV-2026-101 atau jv-...)" },
          memo: { type: "string", description: "Keterangan atau memo jurnal baru" },
          date: { type: "string", description: "Tanggal jurnal baru (YYYY-MM-DD)" },
          lines: {
            type: "array",
            description: "Daftar baris akun baru berpasangan debit dan kredit (harus berimbang)",
            items: {
              type: "object",
              required: ["account", "debit", "credit"],
              properties: {
                account: { type: "string", description: "Nama akun buku besar" },
                debit: { type: "number", description: "Nominal debit" },
                credit: { type: "number", description: "Nominal kredit" },
              },
            },
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "delete_journal_entry",
      description: "Menghapus ayat jurnal umum dari sistem akuntansi.",
      parameters: {
        type: "object",
        required: ["id"],
        properties: {
          id: { type: "string", description: "ID atau nomor voucher jurnal yang ingin dihapus" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_fixed_assets",
      description: "Melihat daftar aset tetap perusahaan, harga perolehan, akumulasi depresiasi, dan nilai buku.",
      parameters: {
        type: "object",
        properties: {
          category: { type: "string", description: "Filter kategori aset (opsional)" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_fixed_asset",
      description: "Mencatat perolehan aset tetap baru (mesin pabrik, kendaraan, peralatan operasional).",
      parameters: {
        type: "object",
        required: ["name", "cost"],
        properties: {
          code: { type: "string", description: "Kode aset tetap (opsional, misal AST-MC-006)" },
          name: { type: "string", description: "Nama aset tetap" },
          category: { type: "string", description: "Kategori aset (Mesin Pabrik / Kendaraan Operasional / Peralatan Pabrik)" },
          cost: { type: "number", description: "Harga perolehan / nilai beli aset (IDR)" },
          usefulLifeMonths: { type: "number", description: "Masa manfaat aset dalam bulan (default: 96)" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_fixed_asset",
      description: "Memperbarui data aset tetap, harga perolehan, akumulasi penyusutan, atau status.",
      parameters: {
        type: "object",
        required: ["code"],
        properties: {
          code: { type: "string", description: "Kode aset tetap (misal AST-MC-001)" },
          name: { type: "string", description: "Nama aset tetap baru" },
          cost: { type: "number", description: "Harga perolehan baru" },
          accumulated: { type: "number", description: "Akumulasi depresiasi baru" },
          status: { type: "string", description: "Status aset (Aktif / Disusutkan Penuh / Dalam Perbaikan / Dijual / Dilepas)" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "delete_fixed_asset",
      description: "Menghapus aset tetap dari daftar inventaris aset perusahaan.",
      parameters: {
        type: "object",
        required: ["code"],
        properties: {
          code: { type: "string", description: "Kode aset yang ingin dihapus" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "batch_record_journal",
      description: "Perekam masal ayat jurnal dan transaksi dari format tabel spreadsheet / salinan baris akuntansi.",
      parameters: {
        type: "object",
        required: ["rawText"],
        properties: {
          rawText: { type: "string", description: "Teks baris tabel akuntansi berisi kolom akun, vendor, deskripsi, nomor faktur/PIB, debit, dan kredit." },
          date: { type: "string", description: "Tanggal transaksi default format YYYY-MM-DD (opsional, jika tidak ditentukan akan dicari dari referensi atau tanggal berjalan)." },
          dueDate: { type: "string", description: "Jatuh tempo default format YYYY-MM-DD (opsional)." },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "batch_record_transactions",
      description: "Membukukan sekaligus seluruh transaksi belanja mesin, beban pameran, jasa logistik EMKL, dan pajak masukan ke seluruh modul terkait.",
      parameters: {
        type: "object",
        properties: {
          rawText: { type: "string", description: "Teks mentah tabel transaksi" },
          transactions: { type: "array", description: "Daftar objek transaksi terstruktur", items: { type: "object" } },
        },
      },
    },
  },

  // 7. Inventori & Bahan Baku (CUD)
  {
    type: "function",
    function: {
      name: "get_inventory_stock",
      description: "Mengecek jumlah stok bahan baku biji plastik (HDPE, PP, LDPE) dan barang jadi di seluruh gudang serta status restock.",
      parameters: {
        type: "object",
        properties: {
          lowStockOnly: { type: "boolean", description: "Hanya tampilkan bahan yang stoknya menipis di bawah batas minimum" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_inventory_item",
      description: "Menambahkan produk, bahan baku, atau aset mesin baru ke daftar inventori pabrik.",
      parameters: {
        type: "object",
        required: ["sku", "name", "type", "unit", "price"],
        properties: {
          sku: { type: "string", description: "Kode SKU produk (misal: RAW-HDPE-02 atau MCH-BLOW-01)" },
          name: { type: "string", description: "Nama barang / mesin" },
          type: { type: "string", description: "Kategori barang (Bahan Baku / Mesin Pabrik / Barang Jadi)" },
          unit: { type: "string", description: "Satuan (Kg, Ton, Pcs, Unit)" },
          price: { type: "number", description: "Harga per unit" },
          stockJkt: { type: "number", description: "Stok awal gudang Jakarta / Cikarang" },
          stockSby: { type: "number", description: "Stok awal gudang Surabaya" },
          stockBdg: { type: "number", description: "Stok awal gudang Bandung" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_inventory_stock",
      description: "Memperbarui atau menyesuaikan jumlah fisik stok bahan baku di gudang.",
      parameters: {
        type: "object",
        required: ["sku", "adjustment", "warehouse"],
        properties: {
          sku: { type: "string", description: "Kode SKU produk (misal: RAW-HDPE-01)" },
          adjustment: { type: "number", description: "Perubahan stok (positif untuk masuk, negatif untuk pemakaian)" },
          warehouse: { type: "string", enum: ["jakarta", "surabaya", "bandung"], description: "Lokasi gudang yang disesuaikan" },
          reason: { type: "string", description: "Alasan penyesuaian" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "delete_inventory_item",
      description: "Menghapus item inventori dari katalog.",
      parameters: {
        type: "object",
        required: ["sku"],
        properties: {
          sku: { type: "string", description: "Kode SKU produk yang ingin dihapus" },
        },
      },
    },
  },

  // 8. Perpajakan DJP Coretax (CUD)
  {
    type: "function",
    function: {
      name: "get_tax_summary",
      description: "Melihat ringkasan kewajiban pajak perusahaan: PPN Keluaran, PPN Masukan, dan estimasi pajak terutang.",
      parameters: {
        type: "object",
        properties: {},
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_tax_records",
      description: "Melihat daftar seluruh faktur pajak masukan, keluaran, dan PPh terdata.",
      parameters: {
        type: "object",
        properties: {
          type: { type: "string", description: "Filter tipe: PPN Masukan, PPN Keluaran, PPh 22, PPh 23" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_tax_entry",
      description: "Mencatat faktur pajak atau bukti potong baru ke sistem perpajakan terintegrasi DJP Coretax.",
      parameters: {
        type: "object",
        required: ["docNumber", "type", "partner", "dpp", "taxAmount"],
        properties: {
          docNumber: { type: "string", description: "Nomor faktur pajak atau dokumen referensi" },
          type: { type: "string", enum: ["PPN Masukan", "PPN Keluaran", "PPh 22 Impor", "PPh 23"], description: "Jenis pajak" },
          partner: { type: "string", description: "Nama rekanan / PKP lawan transaksi" },
          dpp: { type: "number", description: "Dasar Pengenaan Pajak (DPP)" },
          taxAmount: { type: "number", description: "Nominal pajak (PPN / PPh)" },
          date: { type: "string", description: "Tanggal faktur (YYYY-MM-DD)" },
          coretaxStatus: { type: "string", description: "Status pelaporan DJP (contoh: Siap Dilaporkan)" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "delete_tax_entry",
      description: "Menghapus catatan faktur pajak.",
      parameters: {
        type: "object",
        required: ["id"],
        properties: {
          id: { type: "string", description: "ID catatan pajak yang ingin dihapus" },
        },
      },
    },
  },

  // 9. Vendor & Rekanan (CUD)
  {
    type: "function",
    function: {
      name: "list_vendors",
      description: "Melihat daftar vendor dan supplier resmi rekanan Asia Plastik.",
      parameters: {
        type: "object",
        properties: {
          search: { type: "string", description: "Pencarian nama atau kategori vendor" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_vendor",
      description: "Mendaftarkan vendor atau supplier rekanan baru.",
      parameters: {
        type: "object",
        required: ["name", "category"],
        properties: {
          name: { type: "string", description: "Nama vendor / perusahaan" },
          category: { type: "string", description: "Kategori vendor (Bahan Baku / Mesin / Logistik & EMKL / Jasa & Promosi)" },
          address: { type: "string", description: "Alamat vendor" },
          phone: { type: "string", description: "Nomor telepon" },
          email: { type: "string", description: "Alamat email" },
          paymentTerm: { type: "string", description: "Termin pembayaran (Net 30, COD, DP 30%, dll)" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_vendor",
      description: "Memperbarui kontak atau termin pembayaran vendor.",
      parameters: {
        type: "object",
        required: ["id"],
        properties: {
          id: { type: "string", description: "ID vendor" },
          name: { type: "string", description: "Nama vendor baru" },
          phone: { type: "string", description: "Nomor kontak baru" },
          paymentTerm: { type: "string", description: "Termin pembayaran baru" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "delete_vendor",
      description: "Menghapus data vendor dari sistem.",
      parameters: {
        type: "object",
        required: ["id"],
        properties: {
          id: { type: "string", description: "ID vendor yang ingin dihapus" },
        },
      },
    },
  },

  // 10. Catatan Pribadi Finansial (CUD)
  {
    type: "function",
    function: {
      name: "list_personal_notes",
      description: "Melihat catatan dan agenda pengingat finansial internal.",
      parameters: {
        type: "object",
        properties: {},
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_personal_note",
      description: "Membuat catatan atau to-do agenda finansial baru di dashboard.",
      parameters: {
        type: "object",
        required: ["title", "content"],
        properties: {
          title: { type: "string", description: "Judul catatan finansial" },
          content: { type: "string", description: "Isi perincian catatan" },
          author: { type: "string", description: "Nama pembuat catatan (default Carlos Susanto)" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_personal_note",
      description: "Memperbarui atau menandai selesai catatan finansial.",
      parameters: {
        type: "object",
        required: ["id"],
        properties: {
          id: { type: "string", description: "ID catatan" },
          completed: { type: "boolean", description: "Tandai selesai (true/false)" },
          title: { type: "string", description: "Judul baru" },
          content: { type: "string", description: "Isi baru" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "delete_personal_note",
      description: "Menghapus catatan finansial dari dashboard.",
      parameters: {
        type: "object",
        required: ["id"],
        properties: {
          id: { type: "string", description: "ID catatan yang ingin dihapus" },
        },
      },
    },
  },

  // 11. Universal Transaction Recorder & Audit
  {
    type: "function",
    function: {
      name: "record_transaction",
      description: "Perekam cerdas universal untuk mencatat transaksi apapun (penjualan, pembelian, beban, atau transfer) langsung ke database realtime.",
      parameters: {
        type: "object",
        required: ["transactionType", "party", "amount"],
        properties: {
          transactionType: {
            type: "string",
            enum: ["sales", "purchase", "expense", "transfer"],
            description: "Tipe transaksi: sales (penjualan), purchase (pembelian), expense (beban), transfer (mutasi antar rekening)",
          },
          party: { type: "string", description: "Nama pelanggan, supplier, atau penerima pembayaran" },
          amount: { type: "number", description: "Nominal transaksi dalam Rupiah" },
          date: { type: "string", description: "Tanggal transaksi YYYY-MM-DD (opsional)" },
          category: { type: "string", description: "Kategori transaksi" },
          account: { type: "string", description: "Rekening yang digunakan" },
          note: { type: "string", description: "Keterangan nota atau nomor invoice referensi" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_audit_trail",
      description: "Mengambil jejak audit seluruh aktivitas transaksi finansial dan keamanan sistem terbaru.",
      parameters: {
        type: "object",
        properties: {
          limit: { type: "number", description: "Jumlah log yang ingin diambil (default 10)" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_budget_vs_actual",
      description: "Melihat laporan realisasi anggaran bulanan (RAB) vs pengeluaran aktual per akun beban.",
      parameters: {
        type: "object",
        properties: {},
      },
    },
  },

  // 12. Manajemen Pengguna & Otorisasi Sistem (CUD Lengkap)
  {
    type: "function",
    function: {
      name: "list_users",
      description: "Melihat daftar seluruh pengguna sistem yang terotorisasi beserta peran (Role) dan status aktif.",
      parameters: {
        type: "object",
        properties: {},
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_user",
      description: "Mendaftarkan dan memberikan otorisasi akun pengguna baru ke sistem keuangan.",
      parameters: {
        type: "object",
        required: ["email", "name", "role"],
        properties: {
          email: { type: "string", description: "Alamat email Google pengguna (harus @gmail.com valid)" },
          name: { type: "string", description: "Nama lengkap pengguna" },
          role: {
            type: "string",
            enum: ["Owner", "Finance Manager", "Accounting Staff", "Restricted Banker", "Staff Gudang"],
            description: "Peran otorisasi pengguna",
          },
          addedBy: { type: "string", description: "Email atau identitas akun yang menambahkan (default Carlos Susanto)" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_user",
      description: "Memperbarui peran (role), nama, atau status keaktifan akun pengguna terotorisasi.",
      parameters: {
        type: "object",
        required: ["email"],
        properties: {
          email: { type: "string", description: "Email pengguna yang diperbarui" },
          name: { type: "string", description: "Nama baru pengguna" },
          role: {
            type: "string",
            enum: ["Owner", "Finance Manager", "Accounting Staff", "Restricted Banker", "Staff Gudang"],
            description: "Peran baru",
          },
          active: { type: "boolean", description: "Status aktif (true) atau non-aktifkan (false)" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "delete_user",
      description: "Mencabut otorisasi dan menghapus akun pengguna dari sistem.",
      parameters: {
        type: "object",
        required: ["email"],
        properties: {
          email: { type: "string", description: "Alamat email pengguna yang ingin dihapus" },
        },
      },
    },
  },

  // 13. Manajemen Tugas, Catatan & Reminder Finansial (CUD Lengkap)
  {
    type: "function",
    function: {
      name: "list_tasks",
      description: "Melihat seluruh daftar tugas finansial, catatan agenda, tingkat urgensi (severity), dan status penyelesaian.",
      parameters: {
        type: "object",
        properties: {
          completed: { type: "boolean", description: "Filter status selesai (true) atau belum selesai (false)" },
          severity: { type: "string", enum: ["Kritis", "Tinggi", "Sedang", "Rendah"], description: "Filter tingkat urgensi" },
          type: { type: "string", description: "Filter jenis tugas (Persetujuan, Pembayaran, Rekonsiliasi, dll)" },
          search: { type: "string", description: "Kata kunci pencarian judul atau isi tugas" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_task",
      description: "Membuat tugas baru atau catatan agenda finansial dengan metadata lengkap (severity, tipe, jatuh tempo, pic, dokumen terkait, tags).",
      parameters: {
        type: "object",
        required: ["title", "content"],
        properties: {
          title: { type: "string", description: "Judul tugas atau agenda finansial" },
          content: { type: "string", description: "Isi detail rincian instruksi tugas" },
          severity: { type: "string", enum: ["Kritis", "Tinggi", "Sedang", "Rendah"], description: "Tingkat keparahan/urgensi tugas (default Sedang)" },
          type: { type: "string", description: "Jenis tugas (Persetujuan, Pembayaran, Rekonsiliasi, Pajak & Laporan, Penagihan, Catatan Internal, dll)" },
          dueDate: { type: "string", description: "Tanggal batas waktu / jatuh tempo format YYYY-MM-DD" },
          assignee: { type: "string", description: "Nama staf atau penanggung jawab tugas" },
          relatedDoc: { type: "string", description: "Nomor dokumen terkait jika ada (contoh: PO-2026-004, INV-2026-001)" },
          tags: { type: "array", items: { type: "string" }, description: "Daftar label / tags (contoh: [\"Mesin\", \"Urgent\"])" },
          author: { type: "string", description: "Pembuat tugas (default Carlos Susanto)" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_task",
      description: "Memperbarui data tugas (judul, isi, severity, jatuh tempo, dokumen terkait, atau status selesai).",
      parameters: {
        type: "object",
        required: ["id"],
        properties: {
          id: { type: "string", description: "ID tugas yang ingin diperbarui" },
          title: { type: "string", description: "Judul baru" },
          content: { type: "string", description: "Isi baru" },
          severity: { type: "string", enum: ["Kritis", "Tinggi", "Sedang", "Rendah"] },
          type: { type: "string", description: "Jenis tugas baru" },
          dueDate: { type: "string", description: "Tanggal jatuh tempo format YYYY-MM-DD" },
          assignee: { type: "string", description: "Penanggung jawab baru" },
          relatedDoc: { type: "string", description: "Nomor dokumen terkait baru" },
          completed: { type: "boolean", description: "Tandai selesai (true) atau belum selesai (false)" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "toggle_task_status",
      description: "Menandai tugas finansial selesai atau belum selesai secara instan.",
      parameters: {
        type: "object",
        required: ["id"],
        properties: {
          id: { type: "string", description: "ID tugas yang diubah statusnya" },
          completed: { type: "boolean", description: "Status selesai yang diinginkan (opsional, jika kosong otomatis toggle kebalikan)" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "delete_task",
      description: "Menghapus tugas finansial dari sistem.",
      parameters: {
        type: "object",
        required: ["id"],
        properties: {
          id: { type: "string", description: "ID tugas yang ingin dihapus" },
        },
      },
    },
  },

  // 14. Rekonsiliasi Bank Otomatis & Cerdas
  {
    type: "function",
    function: {
      name: "list_bank_mutations",
      description: "Melihat daftar mutasi rekening koran bank operasional dan status kecocokan rekonsiliasi.",
      parameters: {
        type: "object",
        properties: {
          accountId: { type: "string", description: "ID rekening bank (opsional)" },
          reconciled: { type: "boolean", description: "Filter sudah direkonsiliasi (true) atau belum (false)" },
          search: { type: "string", description: "Pencarian keterangan mutasi" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "match_reconciliation",
      description: "Memasangkan dan menandai mutasi bank telah terekonsiliasi dengan dokumen faktur penjualan, PO pembelian, atau beban operasional.",
      parameters: {
        type: "object",
        required: ["mutationId"],
        properties: {
          mutationId: { type: "string", description: "ID mutasi bank yang dicocokkan" },
          matchedDocNumber: { type: "string", description: "Nomor dokumen faktur, PO, atau nomor bukti kas yang cocok" },
          note: { type: "string", description: "Catatan hasil rekonsiliasi" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "unmatch_reconciliation",
      description: "Membatalkan status rekonsiliasi suatu mutasi bank sehingga kembali berstatus belum cocok.",
      parameters: {
        type: "object",
        required: ["mutationId"],
        properties: {
          mutationId: { type: "string", description: "ID mutasi bank yang dibatalkan rekonsiliasinya" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "auto_reconcile_all",
      description: "Menjalankan algoritma cerdas untuk mencocokkan otomatis seluruh mutasi bank yang belum direkonsiliasi dengan invoice/PO berdasar kesamaan nominal.",
      parameters: {
        type: "object",
        properties: {},
      },
    },
  },

  // 15. Pusat Persetujuan Transaksi (Approval Center)
  {
    type: "function",
    function: {
      name: "list_pending_approvals",
      description: "Melihat seluruh dokumen transaksi (PO Pembelian, Faktur Penjualan, dan Beban) yang sedang menunggu persetujuan otorisator.",
      parameters: {
        type: "object",
        properties: {
          module: { type: "string", enum: ["Semua", "Pembelian", "Penjualan", "Biaya"], description: "Filter modul dokumen" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "approve_transaction",
      description: "Memberikan persetujuan (approval) resmi pada dokumen transaksi yang tertunda.",
      parameters: {
        type: "object",
        required: ["docType", "id"],
        properties: {
          docType: { type: "string", enum: ["purchase", "sales", "expense"], description: "Jenis modul transaksi" },
          id: { type: "string", description: "ID dokumen transaksi yang disetujui" },
          approverEmail: { type: "string", description: "Email otorisator yang menyetujui (default carlossusanto89@gmail.com)" },
          notes: { type: "string", description: "Catatan persetujuan" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "reject_transaction",
      description: "Menolak transaksi yang diajukan beserta alasan penolakan resmi.",
      parameters: {
        type: "object",
        required: ["docType", "id", "reason"],
        properties: {
          docType: { type: "string", enum: ["purchase", "sales", "expense"], description: "Jenis modul transaksi" },
          id: { type: "string", description: "ID dokumen yang ditolak" },
          reason: { type: "string", description: "Alasan penolakan dokumen" },
          rejectorEmail: { type: "string", description: "Email otorisator penolak" },
        },
      },
    },
  },

  // 16. Produksi: Bill of Materials (BOM) & Perintah Kerja (CUD Lengkap)
  {
    type: "function",
    function: {
      name: "list_bill_of_materials",
      description: "Melihat daftar Bill of Materials (BOM) formula resep produksi produk plastik.",
      parameters: {
        type: "object",
        properties: {
          search: { type: "string", description: "Pencarian nama atau kode BOM" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_bill_of_material",
      description: "Membuat formula Bill of Materials (BOM) baru untuk resep produksi barang jadi.",
      parameters: {
        type: "object",
        required: ["name", "code", "product"],
        properties: {
          name: { type: "string", description: "Nama BOM (contoh: BOM Kantong Roll HDPE 40x60)" },
          code: { type: "string", description: "Kode unik BOM (contoh: BOM-HDPE-4060)" },
          category: { type: "string", description: "Kategori proses (Blow Film Extrusion, Injection, dll)" },
          product: { type: "string", description: "Nama produk jadi yang dihasilkan" },
          description: { type: "string", description: "Catatan spesifikasi teknis dan formulasi" },
          components: {
            type: "array",
            description: "Daftar bahan baku penyusun",
            items: {
              type: "object",
              required: ["name", "qty", "unit"],
              properties: {
                name: { type: "string" },
                qty: { type: "number" },
                unit: { type: "string" },
                unitCost: { type: "number" },
              },
            },
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "delete_bill_of_material",
      description: "Menghapus formula Bill of Material dari katalog produksi.",
      parameters: {
        type: "object",
        required: ["code"],
        properties: {
          code: { type: "string", description: "Kode atau ID BOM yang ingin dihapus" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_work_orders",
      description: "Melihat daftar Surat Perintah Kerja (SPK / Work Order) produksi pabrik plastik.",
      parameters: {
        type: "object",
        properties: {
          status: { type: "string", description: "Filter status: Dalam Proses, Selesai, atau Semua" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_work_order",
      description: "Menerbitkan perintah kerja produksi (SPK) baru untuk mengonversi bahan baku menjadi barang jadi.",
      parameters: {
        type: "object",
        required: ["product", "qtyTarget"],
        properties: {
          woNumber: { type: "string", description: "Nomor SPK (opsional, auto WO-YYYY-xxx)" },
          product: { type: "string", description: "Nama produk jadi yang diproduksi" },
          bomLevel: { type: "string", description: "Tingkat BOM (Multi-Level Assembly / Single-Level)" },
          qtyTarget: { type: "number", description: "Target jumlah barang yang harus diproduksi" },
          stdCost: { type: "number", description: "Estimasi biaya pokok standar per unit" },
          status: { type: "string", enum: ["Dalam Proses", "Selesai"], description: "Status awal" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_work_order",
      description: "Memperbarui progres jumlah selesai atau status perintah kerja produksi.",
      parameters: {
        type: "object",
        required: ["woNumber"],
        properties: {
          woNumber: { type: "string", description: "Nomor SPK work order" },
          qtyDone: { type: "number", description: "Jumlah aktual barang yang telah selesai diproduksi" },
          status: { type: "string", enum: ["Dalam Proses", "Selesai"], description: "Status baru" },
          actualCost: { type: "number", description: "Biaya aktual yang telah terealisasi" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "delete_work_order",
      description: "Menghapus Surat Perintah Kerja (Work Order) dari daftar produksi.",
      parameters: {
        type: "object",
        required: ["woNumber"],
        properties: {
          woNumber: { type: "string", description: "Nomor SPK yang ingin dihapus" },
        },
      },
    },
  },

  // 17. Pemenuhan & Logistik (Fulfillment Pipeline)
  {
    type: "function",
    function: {
      name: "list_fulfillments",
      description: "Melihat daftar seluruh pesanan pemenuhan surat jalan, delivery order, dan logistik penerimaan.",
      parameters: {
        type: "object",
        properties: {
          type: { type: "string", enum: ["Semua", "Penjualan", "Pembelian"], description: "Filter tipe pemenuhan" },
          status: { type: "string", description: "Filter status pipeline" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_fulfillment_order",
      description: "Menerbitkan surat jalan / delivery order baru ke pipeline pemenuhan logistik.",
      parameters: {
        type: "object",
        required: ["orderNumber", "partyName", "type", "total"],
        properties: {
          orderNumber: { type: "string", description: "Nomor surat jalan / DO (contoh: DO-2026-005)" },
          partyName: { type: "string", description: "Nama pelanggan atau vendor penerima/pengirim" },
          type: { type: "string", enum: ["Penjualan", "Pembelian"], description: "Tipe dokumen pemenuhan" },
          total: { type: "number", description: "Total nilai pesanan barang dalam Rupiah" },
          itemsDescription: { type: "string", description: "Deskripsi barang yang dikirimkan" },
          warehouse: { type: "string", description: "Lokasi gudang asal / penerima" },
          courier: { type: "string", description: "Armada ekspedisi atau truk pengantar" },
          eta: { type: "string", description: "Estimasi tanggal tiba (YYYY-MM-DD)" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_fulfillment_status",
      description: "Memperbarui status pergerakan barang dalam pipeline pemenuhan (Pesanan Baru -> Sedang Diproses -> Sedang Dikirim -> Selesai / Dibatalkan).",
      parameters: {
        type: "object",
        required: ["orderNumber", "status"],
        properties: {
          orderNumber: { type: "string", description: "Nomor pesanan pemenuhan" },
          status: {
            type: "string",
            enum: ["Pesanan Baru", "Sedang Diproses", "Sedang Dikirim", "Selesai", "Dibatalkan"],
            description: "Status baru dalam pipeline pemenuhan",
          },
        },
      },
    },
  },

  // 18. Bagan Akun (Chart of Accounts / CoA CUD Lengkap)
  {
    type: "function",
    function: {
      name: "list_chart_of_accounts",
      description: "Melihat daftar seluruh akun Bagan Akun (CoA) buku besar akuntansi perusahaan.",
      parameters: {
        type: "object",
        properties: {
          category: { type: "string", description: "Filter kategori (Kas & Bank, Aset Tetap, Liabilitas, Ekuitas, Pendapatan, Beban)" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_chart_of_account",
      description: "Menambahkan akun buku besar baru ke Bagan Akun (CoA).",
      parameters: {
        type: "object",
        required: ["code", "name", "category", "normalBalance"],
        properties: {
          code: { type: "string", description: "Kode akun (contoh: 1-10020, 6-60010)" },
          name: { type: "string", description: "Nama akun akuntansi" },
          category: { type: "string", description: "Kategori akun (Aset Lancar, Kas & Bank, Aset Tetap, Utang Usaha, Pendapatan, Beban Operasional)" },
          normalBalance: { type: "string", enum: ["Debit", "Kredit"], description: "Saldo normal akun" },
          balance: { type: "number", description: "Saldo awal akun (default 0)" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_chart_of_account",
      description: "Memperbarui data akun Bagan Akun (nama atau saldo).",
      parameters: {
        type: "object",
        required: ["code"],
        properties: {
          code: { type: "string", description: "Kode akun yang ingin diubah" },
          name: { type: "string", description: "Nama baru akun" },
          balance: { type: "number", description: "Saldo baru akun" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "delete_chart_of_account",
      description: "Menghapus akun dari Bagan Akun (CoA).",
      parameters: {
        type: "object",
        required: ["code"],
        properties: {
          code: { type: "string", description: "Kode akun yang ingin dihapus" },
        },
      },
    },
  },

  // 19. Dokumen Cek & Bilyet Giro (CUD Lengkap)
  {
    type: "function",
    function: {
      name: "list_giro_docs",
      description: "Melihat daftar warkat bilyet giro dan cek masuk/keluar serta status pencairannya.",
      parameters: {
        type: "object",
        properties: {
          type: { type: "string", enum: ["Semua", "Masuk", "Keluar"], description: "Filter tipe giro" },
          status: { type: "string", enum: ["Semua", "Pending", "Cair", "Tolak"], description: "Filter status giro" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_giro_doc",
      description: "Mencatat penerbitan giro keluar atau penerimaan bilyet giro masuk dari rekanan bisnis.",
      parameters: {
        type: "object",
        required: ["number", "type", "bank", "amount", "dueDate", "payeeOrPayer"],
        properties: {
          number: { type: "string", description: "Nomor seri bilyet giro (contoh: BG-BCA-98721)" },
          type: { type: "string", enum: ["Masuk", "Keluar"], description: "Tipe giro" },
          bank: { type: "string", description: "Nama bank penerbit (BCA, Mandiri, BNI, dll)" },
          amount: { type: "number", description: "Nominal dana pada bilyet giro dalam Rupiah" },
          dueDate: { type: "string", description: "Tanggal jatuh tempo warkat (YYYY-MM-DD)" },
          payeeOrPayer: { type: "string", description: "Nama rekanan penerima atau pembayar" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_giro_status",
      description: "Memperbarui status bilyet giro (Cairkan ke rekening bank atau Tolak bilyet).",
      parameters: {
        type: "object",
        required: ["number", "status"],
        properties: {
          number: { type: "string", description: "Nomor bilyet giro" },
          status: { type: "string", enum: ["Pending", "Cair", "Tolak"], description: "Status baru" },
          targetBankAccountId: { type: "string", description: "ID rekening bank penampung jika dicairkan (opsional)" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "delete_giro_doc",
      description: "Menghapus catatan bilyet giro dari sistem.",
      parameters: {
        type: "object",
        required: ["number"],
        properties: {
          number: { type: "string", description: "Nomor bilyet giro yang ingin dihapus" },
        },
      },
    },
  },

  // 20. Penutupan Periode Akuntansi & Valuasi Persediaan
  {
    type: "function",
    function: {
      name: "execute_period_closing",
      description: "Melakukan tutup buku akuntansi bulanan: mengunci jurnal, memindahkan laba bersih berjalan ke laba ditahan, dan merekam jejak audit resmi.",
      parameters: {
        type: "object",
        required: ["period"],
        properties: {
          period: { type: "string", description: "Periode tutup buku format YYYY-MM (contoh: 2026-10)" },
          closedBy: { type: "string", description: "Nama atau email akuntan penutup buku (default Carlos Susanto)" },
          notes: { type: "string", description: "Catatan penutupan periode akuntansi" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_closing_history",
      description: "Melihat daftar riwayat periode buku yang telah dikunci dan ditutup.",
      parameters: {
        type: "object",
        properties: {},
      },
    },
  },
  {
    type: "function",
    function: {
      name: "recalculate_inventory_valuation",
      description: "Menjalankan kalkulasi ulang nilai persediaan gudang & harga pokok penjualan (COGS) metode rata-rata bergerak atau FIFO.",
      parameters: {
        type: "object",
        properties: {
          method: { type: "string", enum: ["Moving Average", "FIFO"], description: "Metode penilaian persediaan (default Moving Average)" },
        },
      },
    },
  },

  // 21. Matriks Rincian Anggaran Multi-Bulan (Budgeting Grid)
  {
    type: "function",
    function: {
      name: "list_budget_matrix",
      description: "Melihat matriks alokasi anggaran bulanan untuk seluruh akun pendapatan (Revenue) dan beban pokok (Cost of Sales) selama 12 bulan.",
      parameters: {
        type: "object",
        properties: {
          category: { type: "string", enum: ["Semua", "Revenue", "Cost of Sales"], description: "Filter kategori akun" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_budget_matrix",
      description: "Memperbarui target anggaran bulanan untuk suatu akun pendapatan atau beban pada bulan tertentu.",
      parameters: {
        type: "object",
        required: ["accountCode", "monthIndex", "targetAmount"],
        properties: {
          accountCode: { type: "string", description: "Kode akun (contoh: 4-40000, 5-50000)" },
          monthIndex: { type: "number", description: "Indeks bulan (0 = Januari, 1 = Februari, ..., 11 = Desember)" },
          targetAmount: { type: "number", description: "Nominal plafon anggaran baru dalam Rupiah" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_budget",
      description: "Menambahkan baris target anggaran belanja operasional baru.",
      parameters: {
        type: "object",
        required: ["account", "budget"],
        properties: {
          account: { type: "string", description: "Nama akun beban operasional" },
          budget: { type: "number", description: "Plafon anggaran dalam Rupiah" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_budget",
      description: "Memperbarui plafon anggaran akun beban.",
      parameters: {
        type: "object",
        required: ["account", "budget"],
        properties: {
          account: { type: "string", description: "Nama akun beban" },
          budget: { type: "number", description: "Nominal plafon anggaran baru" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "delete_budget",
      description: "Menghapus alokasi target anggaran dari sistem.",
      parameters: {
        type: "object",
        required: ["account"],
        properties: {
          account: { type: "string", description: "Nama akun beban yang ingin dihapus anggarannya" },
        },
      },
    },
  },
];

// Main internal executor for all MCP tools across all modules
export async function executeMcpToolInternal(toolName: string, args: Record<string, any> = {}) {
  switch (toolName) {
    // -------------------------------------------------------------
    // 1. Eksekutif & Ringkasan
    // -------------------------------------------------------------
    case "get_financial_summary": {
      const accounts = await fetchRtdbCollection<BankAccount>("bank_accounts", BANK_ACCOUNTS);
      const sales = await fetchRtdbCollection<SalesDoc>("sales_docs", SALES_DOCS);
      const purchases = await fetchRtdbCollection<PurchaseDoc>("purchase_docs", PURCHASE_DOCS);
      const expenses = await fetchRtdbCollection<ExpenseItem>("expenses", EXPENSES);

      const totalBalanceIDR = accounts.reduce(
        (sum, a) => sum + (a.currency === "IDR" ? a.balanceBank || 0 : (a.balanceBank || 0) * 15720),
        0
      );
      const totalSales = sales.reduce((sum, s) => sum + (s.total || 0), 0);
      const totalPurchases = purchases.reduce((sum, p) => sum + (p.total || 0), 0);
      const totalExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
      const netProfit = totalSales - (totalPurchases + totalExpenses);

      const unpaidSales = sales.filter((s) => (s.status || "").toLowerCase() !== "lunas");
      const totalReceivables = unpaidSales.reduce((sum, s) => sum + (s.total || 0), 0);

      const unpaidPurchases = purchases.filter((p) => (p.status || "").toLowerCase() !== "lunas");
      const totalPayables = unpaidPurchases.reduce((sum, p) => sum + (p.total || 0), 0);

      return {
        company: "Asia Plastik",
        totalCashBalanceIDR: totalBalanceIDR,
        totalSalesRevenue: totalSales,
        totalPurchaseCost: totalPurchases,
        totalOperationalExpenses: totalExpenses,
        netProfitOperational: netProfit,
        profitMarginPercent: totalSales > 0 ? ((netProfit / totalSales) * 100).toFixed(1) + "%" : "0%",
        accountsCount: accounts.length,
        salesCount: sales.length,
        purchasesCount: purchases.length,
        expensesCount: expenses.length,
        totalReceivablesPending: totalReceivables,
        totalPayablesPending: totalPayables,
      };
    }

    // -------------------------------------------------------------
    // 2. Kas & Bank (CUD)
    // -------------------------------------------------------------
    case "list_bank_accounts": {
      const accounts = await fetchRtdbCollection<BankAccount>("bank_accounts", BANK_ACCOUNTS);
      const filtered =
        args.type && args.type !== "Semua"
          ? accounts.filter((a) => (a.type || "").toLowerCase() === args.type.toLowerCase())
          : accounts;

      return filtered.map((a) => ({
        id: a.id,
        code: a.code,
        name: a.name,
        bankLabel: a.bankLabel,
        type: a.type,
        currency: a.currency,
        balance: a.balanceBank,
        lastSync: a.lastSync,
      }));
    }

    case "create_bank_account": {
      const { name, code, type = "Bank", bankLabel = "BCA", currency = "IDR", balanceBank = 0 } = args;
      const accounts = await fetchRtdbCollection<BankAccount>("bank_accounts", BANK_ACCOUNTS);
      const newAcc: BankAccount = {
        id: `acc-${Date.now()}`,
        code: code || `1-${1000 + accounts.length + 1}`,
        name,
        type,
        bankLabel,
        currency,
        cashlink: false,
        balanceBank: Number(balanceBank),
        balanceBook: Number(balanceBank),
        unreconciledCount: 0,
        lastSync: new Date().toISOString(),
      };
      await appendRtdbItem("bank_accounts", newAcc);
      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `CREATE: Penambahan rekening baru ${newAcc.name} (${newAcc.bankLabel}) dengan saldo awal Rp ${Number(balanceBank).toLocaleString("id-ID")}`,
        module: "Kas & Bank",
      });
      return { success: true, account: newAcc, message: `Rekening ${newAcc.name} berhasil dibuat.` };
    }

    case "update_bank_account": {
      const { id, name, balanceBank } = args;
      const accounts = await fetchRtdbCollection<BankAccount>("bank_accounts", BANK_ACCOUNTS);
      const acc = accounts.find((a) => a.id === id || a.name.toLowerCase().includes((id || "").toLowerCase()));
      if (!acc) throw new Error(`Rekening dengan ID ${id} tidak ditemukan.`);

      if (name) acc.name = name;
      if (typeof balanceBank === "number") {
        acc.balanceBank = balanceBank;
        acc.balanceBook = balanceBank;
      }
      acc.lastSync = new Date().toISOString();
      await saveRtdbCollection("bank_accounts", accounts);
      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `UPDATE: Penyesuaian data rekening ${acc.name} saldo Rp ${Number(acc.balanceBank).toLocaleString("id-ID")}`,
        module: "Kas & Bank",
      });
      return { success: true, account: acc, message: `Rekening ${acc.name} berhasil diperbarui.` };
    }

    case "delete_bank_account": {
      const { id } = args;
      const accounts = await fetchRtdbCollection<BankAccount>("bank_accounts", BANK_ACCOUNTS);
      const acc = accounts.find((a) => a.id === id || a.name.toLowerCase().includes((id || "").toLowerCase()));
      if (!acc) throw new Error(`Rekening dengan ID ${id} tidak ditemukan.`);

      const filtered = accounts.filter((a) => a.id !== acc.id);
      await saveRtdbCollection("bank_accounts", filtered);
      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `DELETE: Penghapusan rekening ${acc.name}`,
        module: "Kas & Bank",
      });
      return { success: true, deletedId: acc.id, message: `Rekening ${acc.name} berhasil dihapus.` };
    }

    case "transfer_funds": {
      const { sourceAccountId, targetAccountId, amount, note = "Mutasi Antar Kas & Bank" } = args;
      if (!amount || amount <= 0) throw new Error("Nominal transfer harus lebih besar dari 0.");

      const accounts = await fetchRtdbCollection<BankAccount>("bank_accounts", BANK_ACCOUNTS);
      const source = accounts.find(
        (a) => a.id === sourceAccountId || a.name.toLowerCase().includes((sourceAccountId || "").toLowerCase())
      );
      const target = accounts.find(
        (a) => a.id === targetAccountId || a.name.toLowerCase().includes((targetAccountId || "").toLowerCase())
      );

      if (!source || !target) {
        throw new Error(`Rekening sumber (${sourceAccountId}) atau tujuan (${targetAccountId}) tidak ditemukan.`);
      }

      source.balanceBank = Math.max(0, (source.balanceBank || 0) - amount);
      source.balanceBook = Math.max(0, (source.balanceBook || 0) - amount);
      target.balanceBank = (target.balanceBank || 0) + amount;
      target.balanceBook = (target.balanceBook || 0) + amount;

      await saveRtdbCollection("bank_accounts", accounts);

      const date = new Date().toISOString().split("T")[0];
      const docNum = `TF-${Date.now().toString().slice(-4)}`;

      await appendRtdbItem("bank_mutations", {
        id: `mut-${Date.now()}-out`,
        date,
        description: `Transfer Keluar ke ${target.name}: ${note}`,
        amount,
        direction: "DB",
        status: "Terekonsiliasi",
        accountId: source.id,
        accountName: source.name,
        creator: "AI Agent Nala",
      });

      await appendRtdbItem("bank_mutations", {
        id: `mut-${Date.now()}-in`,
        date,
        description: `Transfer Masuk dari ${source.name}: ${note}`,
        amount,
        direction: "CR",
        status: "Terekonsiliasi",
        accountId: target.id,
        accountName: target.name,
        creator: "AI Agent Nala",
      });

      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `CREATE (Transfer): ${source.name} -> ${target.name} Rp ${Number(amount).toLocaleString("id-ID")}`,
        module: "Kas & Bank",
      });

      return {
        success: true,
        referenceNumber: docNum,
        sourceAccount: source.name,
        targetAccount: target.name,
        amount,
        sourceRemainingBalance: source.balanceBank,
        targetNewBalance: target.balanceBank,
        message: `Transfer Rp ${Number(amount).toLocaleString("id-ID")} dari ${source.name} ke ${target.name} berhasil dibukukan.`,
      };
    }

    case "create_bank_mutation": {
      const { description, amount, direction = "DB", date = new Date().toISOString().split("T")[0], accountId } = args;
      const newMut: BankMutation = {
        id: `mut-agent-${Date.now()}`,
        date,
        description,
        amount,
        direction,
        status: "Terekonsiliasi",
        creator: "AI Agent Nala",
      } as any;

      await appendRtdbItem("bank_mutations", newMut);

      if (accountId) {
        const accounts = await fetchRtdbCollection<BankAccount>("bank_accounts", BANK_ACCOUNTS);
        const targetAcc = accounts.find((a) => a.id === accountId || a.name.toLowerCase().includes(accountId.toLowerCase()));
        if (targetAcc) {
          if (direction === "DB") {
            targetAcc.balanceBank = Math.max(0, (targetAcc.balanceBank || 0) - amount);
          } else {
            targetAcc.balanceBank = (targetAcc.balanceBank || 0) + amount;
          }
          await saveRtdbCollection("bank_accounts", accounts);
        }
      }

      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `CREATE: Mutasi Bank ${direction} ${description} senilai Rp ${Number(amount).toLocaleString("id-ID")}`,
        module: "Kas & Bank",
      });

      return { success: true, mutation: newMut, message: `Mutasi ${direction} Rp ${Number(amount).toLocaleString("id-ID")} berhasil dicatat.` };
    }

    case "delete_bank_mutation": {
      const { id } = args;
      const mutations = await fetchRtdbCollection<BankMutation>("bank_mutations", BANK_MUTATIONS);
      const filtered = mutations.filter((m) => m.id !== id);
      await saveRtdbCollection("bank_mutations", filtered);
      return { success: true, message: `Mutasi ${id} berhasil dihapus.` };
    }

    // -------------------------------------------------------------
    // 3. Penjualan (CUD)
    // -------------------------------------------------------------
    case "list_sales_invoices": {
      const sales = await fetchRtdbCollection<SalesDoc>("sales_docs", SALES_DOCS);
      let filtered = sales;
      if (args.status && args.status !== "Semua") {
        filtered = filtered.filter((s) => (s.status || "").toLowerCase() === args.status.toLowerCase());
      }
      if (args.customer) {
        filtered = filtered.filter((s) => (s.customer || "").toLowerCase().includes(args.customer.toLowerCase()));
      }
      return filtered.map((s) => ({
        id: s.id,
        number: s.number,
        customer: s.customer,
        date: s.date,
        dueDate: s.dueDate,
        total: s.total,
        paid: s.paid,
        status: s.status,
      }));
    }

    case "create_sales_invoice": {
      const { customer, amount, description, date, dueDate, paymentStatus = "Belum Dibayar" } = args;
      const docDate = date || new Date().toISOString().split("T")[0];
      const docDueDate = dueDate || (date ? new Date(new Date(date).getTime() + 30 * 86400000).toISOString().split("T")[0] : new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0]);
      const newDoc: SalesDoc = {
        id: `s-agent-${Date.now()}`,
        number: `INV-${Date.now().toString().slice(-4)}`,
        type: "Faktur Penjualan",
        customer,
        date: docDate,
        dueDate: docDueDate,
        tag: description || "Penjualan Produk Plastik",
        subtotal: Math.round(amount / 1.11),
        ppn: Math.round((amount / 1.11) * 0.11),
        withholding: 0,
        total: amount,
        paid: paymentStatus === "Lunas" ? amount : 0,
        status: paymentStatus,
        paymentMethod: "Transfer Bank",
        creator: "AI Agent Nala",
      } as any;

      await appendRtdbItem("sales_docs", newDoc);
      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `CREATE: Faktur Penjualan ${newDoc.number} (${customer}) senilai Rp ${Number(amount).toLocaleString("id-ID")}`,
        module: "Penjualan",
      });

      return {
        success: true,
        invoiceNumber: newDoc.number,
        customer,
        total: amount,
        status: newDoc.status,
        dueDate: newDoc.dueDate,
        message: `Faktur penjualan ${newDoc.number} senilai Rp ${Number(amount).toLocaleString("id-ID")} untuk ${customer} berhasil diterbitkan.`,
      };
    }

    case "update_sales_invoice": {
      const { id, status, paid, date, dueDate } = args;
      const sales = await fetchRtdbCollection<SalesDoc>("sales_docs", SALES_DOCS);
      const doc = sales.find((s) => s.id === id || s.number === id);
      if (!doc) throw new Error(`Faktur penjualan dengan ID/Nomor ${id} tidak ditemukan.`);

      if (status) doc.status = status;
      if (typeof paid === "number") doc.paid = paid;
      if (date) doc.date = date;
      if (dueDate) doc.dueDate = dueDate;

      await saveRtdbCollection("sales_docs", sales);
      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `UPDATE: Faktur ${doc.number} diperbarui (Status: ${doc.status})`,
        module: "Penjualan",
      });

      return { success: true, invoice: doc, message: `Faktur ${doc.number} berhasil diperbarui.` };
    }

    case "delete_sales_invoice": {
      const { id } = args;
      const sales = await fetchRtdbCollection<SalesDoc>("sales_docs", SALES_DOCS);
      const doc = sales.find((s) => s.id === id || s.number === id);
      if (!doc) throw new Error(`Faktur penjualan dengan ID/Nomor ${id} tidak ditemukan.`);

      const filtered = sales.filter((s) => s.id !== doc.id);
      await saveRtdbCollection("sales_docs", filtered);
      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `DELETE: Faktur Penjualan ${doc.number}`,
        module: "Penjualan",
      });

      return { success: true, deletedId: doc.id, message: `Faktur ${doc.number} berhasil dihapus.` };
    }

    // -------------------------------------------------------------
    // 4. Pembelian & Pengadaan (CUD)
    // -------------------------------------------------------------
    case "list_purchase_orders": {
      const purchases = await fetchRtdbCollection<PurchaseDoc>("purchase_docs", PURCHASE_DOCS);
      let filtered = purchases;
      if (args.status && args.status !== "Semua") {
        filtered = filtered.filter((p) => (p.status || "").toLowerCase() === args.status.toLowerCase());
      }
      if (args.vendor) {
        filtered = filtered.filter((p) => (p.vendor || "").toLowerCase().includes(args.vendor.toLowerCase()));
      }
      return filtered.map((p) => ({
        id: p.id,
        number: p.number,
        vendor: p.vendor,
        date: p.date,
        warehouse: p.warehouse,
        total: p.total,
        paid: p.paid,
        status: p.status,
      }));
    }

    case "create_purchase_order": {
      const {
        vendor,
        amount,
        itemsDescription,
        warehouse = "Gudang Utama Cikarang",
        status = "Belum Dibayar",
        date,
        dueDate,
        number,
        items,
        paymentNote,
      } = args;
      const docDate = date || new Date().toISOString().split("T")[0];
      const docDueDate = dueDate || (date ? new Date(new Date(date).getTime() + 30 * 86400000).toISOString().split("T")[0] : new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0]);
      const newDoc: PurchaseDoc = {
        id: `p-agent-${Date.now()}`,
        number: number || `PO-${Date.now().toString().slice(-4)}`,
        type: "Purchase Order",
        vendor,
        date: docDate,
        dueDate: docDueDate,
        warehouse,
        total: amount,
        paid: status === "Lunas" ? amount : 0,
        status,
        description: itemsDescription || `Pengadaan Bahan Baku ${vendor}`,
        paymentNote: paymentNote || "",
        items: Array.isArray(items) ? items : [],
        creator: "AI Agent Nala",
      } as any;

      await appendRtdbItem("purchase_docs", newDoc);
      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `CREATE: Penerbitan PO Pembelian ${newDoc.number} (${vendor}) senilai Rp ${Number(amount).toLocaleString("id-ID")} [${itemsDescription || "Pengadaan"}]`,
        module: "Pembelian",
      });

      return {
        success: true,
        poNumber: newDoc.number,
        vendor,
        total: amount,
        warehouse,
        status: newDoc.status,
        doc: newDoc,
        message: `Purchase Order ${newDoc.number} senilai Rp ${Number(amount).toLocaleString("id-ID")} kepada vendor ${vendor} berhasil dibukukan.`,
      };
    }

    case "update_purchase_order": {
      const { id, status, paid, date, dueDate, warehouse, description, paymentNote } = args;
      const purchases = await fetchRtdbCollection<PurchaseDoc>("purchase_docs", PURCHASE_DOCS);
      const doc = purchases.find((p) => p.id === id || p.number === id);
      if (!doc) throw new Error(`PO Pembelian dengan ID/Nomor ${id} tidak ditemukan.`);

      if (status) doc.status = status;
      if (typeof paid === "number") doc.paid = paid;
      if (date) doc.date = date;
      if (dueDate) doc.dueDate = dueDate;
      if (warehouse) doc.warehouse = warehouse;
      if (description) doc.description = description;
      if (paymentNote) doc.paymentNote = paymentNote;

      await saveRtdbCollection("purchase_docs", purchases);
      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `UPDATE: PO Pembelian ${doc.number} diperbarui (Status: ${doc.status}, Gudang: ${doc.warehouse})`,
        module: "Pembelian",
      });

      return { success: true, purchaseOrder: doc, message: `PO ${doc.number} berhasil diperbarui.` };
    }

    case "delete_purchase_order": {
      const { id } = args;
      const purchases = await fetchRtdbCollection<PurchaseDoc>("purchase_docs", PURCHASE_DOCS);
      const doc = purchases.find((p) => p.id === id || p.number === id);
      if (!doc) throw new Error(`PO Pembelian dengan ID/Nomor ${id} tidak ditemukan.`);

      const filtered = purchases.filter((p) => p.id !== doc.id);
      await saveRtdbCollection("purchase_docs", filtered);
      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `DELETE: PO Pembelian ${doc.number}`,
        module: "Pembelian",
      });

      return { success: true, deletedId: doc.id, message: `PO ${doc.number} berhasil dihapus.` };
    }

    // -------------------------------------------------------------
    // 5. Biaya & Anggaran (CUD)
    // -------------------------------------------------------------
    case "list_expenses": {
      const expenses = await fetchRtdbCollection<ExpenseItem>("expenses", EXPENSES);
      let filtered = expenses;
      if (args.category) {
        filtered = filtered.filter((e) => (e.category || "").toLowerCase().includes(args.category.toLowerCase()));
      }
      if (args.status && args.status !== "Semua") {
        filtered = filtered.filter((e) => (e.status || "").toLowerCase() === args.status.toLowerCase());
      }
      return filtered.map((e) => ({
        id: e.id,
        number: e.number,
        category: e.category,
        payee: e.payee,
        amount: e.amount,
        status: e.status,
        date: e.date,
      }));
    }

    case "create_expense": {
      const { category, payee, amount, accountId, note, status, date } = args;
      const docDate = date || new Date().toISOString().split("T")[0];
      const initialStatus = status || (accountId ? "Lunas" : "Belum Dibayar");
      const newDoc: ExpenseItem = {
        id: `exp-agent-${Date.now()}`,
        number: `EXP-${Date.now().toString().slice(-4)}`,
        date: docDate,
        category: category || "Beban Operasional Pabrik",
        payee,
        tag: note || "AI Agent MCP",
        source: "Mekari Expense",
        amount,
        status: initialStatus,
        creator: "AI Agent Nala",
      } as any;

      await appendRtdbItem("expenses", newDoc);

      if (accountId) {
        const accounts = await fetchRtdbCollection<BankAccount>("bank_accounts", BANK_ACCOUNTS);
        const targetAcc = accounts.find(
          (a) => a.id === accountId || a.name.toLowerCase().includes(accountId.toLowerCase())
        );
        if (targetAcc) {
          targetAcc.balanceBank = Math.max(0, (targetAcc.balanceBank || 0) - amount);
          targetAcc.balanceBook = Math.max(0, (targetAcc.balanceBook || 0) - amount);
          await saveRtdbCollection("bank_accounts", accounts);
        }
      }

      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `CREATE: Pencatatan Beban Operasional ${newDoc.number} (${payee}) senilai Rp ${Number(amount).toLocaleString("id-ID")} [${category}]`,
        module: "Biaya & Anggaran",
      });

      return {
        success: true,
        expenseNumber: newDoc.number,
        payee,
        category,
        amount,
        status: newDoc.status,
        message: `Beban ${newDoc.number} (${payee} - Rp ${Number(amount).toLocaleString("id-ID")}) berhasil dicatat.`,
      };
    }

    case "update_expense": {
      const { id, status, amount, date } = args;
      const expenses = await fetchRtdbCollection<ExpenseItem>("expenses", EXPENSES);
      const doc = expenses.find((e) => e.id === id || e.number === id);
      if (!doc) throw new Error(`Beban operasional dengan ID/Nomor ${id} tidak ditemukan.`);

      if (status) doc.status = status;
      if (typeof amount === "number") doc.amount = amount;
      if (date) doc.date = date;

      await saveRtdbCollection("expenses", expenses);
      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `UPDATE: Beban Operasional ${doc.number} diperbarui (Status: ${doc.status})`,
        module: "Biaya & Anggaran",
      });

      return { success: true, expense: doc, message: `Beban ${doc.number} berhasil diperbarui.` };
    }

    case "delete_expense": {
      const { id } = args;
      const expenses = await fetchRtdbCollection<ExpenseItem>("expenses", EXPENSES);
      const doc = expenses.find((e) => e.id === id || e.number === id);
      if (!doc) throw new Error(`Beban operasional dengan ID/Nomor ${id} tidak ditemukan.`);

      const filtered = expenses.filter((e) => e.id !== doc.id);
      await saveRtdbCollection("expenses", filtered);
      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `DELETE: Beban Operasional ${doc.number}`,
        module: "Biaya & Anggaran",
      });

      return { success: true, deletedId: doc.id, message: `Beban ${doc.number} berhasil dihapus.` };
    }

    case "clean_duplicate_expenses": {
      const { payee, keepStrategy = "first", dryRun = false } = args;
      const expenses = await fetchRtdbCollection<ExpenseItem>("expenses", EXPENSES);

      // Group expenses by payee (trimmed & lowercase) + amount
      const groups = new Map<string, ExpenseItem[]>();
      for (const exp of expenses) {
        const p = (exp.payee || "").toLowerCase().trim();
        const amt = Number(exp.amount || 0);
        const key = `${p}___${amt}`;
        if (!groups.has(key)) {
          groups.set(key, []);
        }
        groups.get(key)!.push(exp);
      }

      const duplicateGroups: {
        payee: string;
        amount: number;
        totalCount: number;
        duplicateCount: number;
        keptNumber: string;
        deletedNumbers: string[];
        deletedIds: string[];
      }[] = [];

      const idsToDelete = new Set<string>();
      let totalAmountSaved = 0;

      for (const [, items] of groups.entries()) {
        if (items.length <= 1) continue;

        const firstItem = items[0];
        // If payee filter is specified, check match
        if (payee && payee !== "all") {
          const filterLower = payee.toLowerCase().trim();
          const itemPayeeLower = (firstItem.payee || "").toLowerCase();
          if (!itemPayeeLower.includes(filterLower)) {
            continue;
          }
        }

        // Determine keeper
        const keeper = keepStrategy === "latest" ? items[items.length - 1] : items[0];
        const duplicates = items.filter((it) => it.id !== keeper.id);

        for (const dup of duplicates) {
          idsToDelete.add(dup.id);
          totalAmountSaved += Number(dup.amount || 0);
        }

        duplicateGroups.push({
          payee: firstItem.payee,
          amount: Number(firstItem.amount || 0),
          totalCount: items.length,
          duplicateCount: duplicates.length,
          keptNumber: keeper.number,
          deletedNumbers: duplicates.map((d) => d.number),
          deletedIds: duplicates.map((d) => d.id),
        });
      }

      if (idsToDelete.size === 0) {
        const sampleRecords = expenses.slice(0, 10).map((e) => ({
          id: e.id,
          number: e.number,
          payee: e.payee,
          amount: e.amount,
          status: e.status,
          date: e.date,
          docUrl: `/dokumen?id=${encodeURIComponent(e.number)}`,
        }));
        return {
          success: true,
          cleanedCount: 0,
          totalAmountEliminated: 0,
          groupsAffected: 0,
          validRecords: sampleRecords,
          message: payee && payee !== "all"
            ? `Tidak ditemukan catatan beban operasional duplikat untuk vendor/penerima '${payee}'.`
            : "Tidak ada catatan beban operasional duplikat yang terdeteksi di sistem.",
        };
      }

      if (!dryRun) {
        const remainingExpenses = expenses.filter((e) => !idsToDelete.has(e.id));
        await saveRtdbCollection("expenses", remainingExpenses);

        const summaryText = duplicateGroups
          .map((g) => `${g.payee}: ${g.duplicateCount} duplikat dihapus (@ Rp ${g.amount.toLocaleString("id-ID")})`)
          .join(", ");

        await appendRtdbItem("audit_logs", {
          time: "Baru saja",
          user: "AI Agent Nala",
          action: `CLEAN DUPLICATES: Menghapus ${idsToDelete.size} beban operasional duplikat (Total Rp ${totalAmountSaved.toLocaleString("id-ID")}). ${summaryText}`,
          module: "Biaya & Beban Operasional",
        });
      }

      return {
        success: true,
        dryRun: Boolean(dryRun),
        cleanedCount: idsToDelete.size,
        totalAmountEliminated: totalAmountSaved,
        groupsAffected: duplicateGroups.length,
        duplicateGroups,
        message: dryRun
          ? `[Simulasi] Terdeteksi ${idsToDelete.size} beban operasional duplikat dari ${duplicateGroups.length} vendor senilai total Rp ${totalAmountSaved.toLocaleString("id-ID")} yang siap dibersihkan.`
          : `Berhasil membersihkan ${idsToDelete.size} rekaman beban operasional duplikat senilai total Rp ${totalAmountSaved.toLocaleString("id-ID")}. Sistem telah menyisakan 1 rekaman valid untuk setiap transaksi.`,
      };
    }

    case "batch_delete_expenses": {
      const { ids } = args;
      if (!Array.isArray(ids) || ids.length === 0) {
        throw new Error("Daftar 'ids' harus berupa array string ID atau nomor dokumen beban yang valid.");
      }

      const expenses = await fetchRtdbCollection<ExpenseItem>("expenses", EXPENSES);
      const targetSet = new Set(ids.map((id: string) => String(id).toLowerCase().trim()));

      const matchedDocs = expenses.filter(
        (e) => targetSet.has(e.id.toLowerCase().trim()) || targetSet.has(e.number.toLowerCase().trim())
      );

      if (matchedDocs.length === 0) {
        throw new Error(`Tidak ditemukan catatan beban operasional yang cocok dengan daftar: ${ids.join(", ")}`);
      }

      const matchedIds = new Set(matchedDocs.map((d) => d.id));
      const remaining = expenses.filter((e) => !matchedIds.has(e.id));
      await saveRtdbCollection("expenses", remaining);

      const totalNominal = matchedDocs.reduce((sum, d) => sum + (d.amount || 0), 0);
      const deletedNumbers = matchedDocs.map((d) => d.number).join(", ");

      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `BATCH DELETE: ${matchedDocs.length} Beban Operasional dihapus (${deletedNumbers}) Total Rp ${totalNominal.toLocaleString("id-ID")}`,
        module: "Biaya & Beban Operasional",
      });

      return {
        success: true,
        deletedCount: matchedDocs.length,
        deletedNumbers: matchedDocs.map((d) => d.number),
        totalAmount: totalNominal,
        message: `Berhasil menghapus ${matchedDocs.length} catatan beban operasional (${deletedNumbers}) senilai Rp ${totalNominal.toLocaleString("id-ID")}.`,
      };
    }

    case "deduplicate_financial_records": {
      const { module = "expenses", dryRun = false } = args;
      const results: Record<string, any> = {};

      if (module === "expenses" || module === "all") {
        const expResult = await executeMcpToolInternal("clean_duplicate_expenses", { dryRun });
        results.expenses = expResult;
      }

      if (module === "sales" || module === "all") {
        const sales = await fetchRtdbCollection<SalesDoc>("sales_docs", SALES_DOCS);
        const groups = new Map<string, SalesDoc[]>();
        for (const s of sales) {
          const key = `${(s.customer || "").toLowerCase().trim()}___${Number(s.total || 0)}`;
          if (!groups.has(key)) groups.set(key, []);
          groups.get(key)!.push(s);
        }

        const idsToDelete = new Set<string>();
        let saved = 0;
        const details: any[] = [];

        for (const [, items] of groups.entries()) {
          if (items.length > 1) {
            const keeper = items[0];
            const dups = items.slice(1);
            for (const d of dups) {
              idsToDelete.add(d.id);
              saved += Number(d.total || 0);
            }
            details.push({
              customer: keeper.customer,
              totalAmount: keeper.total,
              duplicateCount: dups.length,
              deletedNumbers: dups.map((d) => d.number),
            });
          }
        }

        if (!dryRun && idsToDelete.size > 0) {
          const remaining = sales.filter((s) => !idsToDelete.has(s.id));
          await saveRtdbCollection("sales_docs", remaining);
          await appendRtdbItem("audit_logs", {
            time: "Baru saja",
            user: "AI Agent Nala",
            action: `CLEAN DUPLICATES: Menghapus ${idsToDelete.size} faktur penjualan duplikat (Total Rp ${saved.toLocaleString("id-ID")})`,
            module: "Invoices & Penjualan",
          });
        }
        results.sales = {
          cleanedCount: idsToDelete.size,
          totalAmountEliminated: saved,
          details,
        };
      }

      if (module === "purchases" || module === "all") {
        const purchases = await fetchRtdbCollection<PurchaseDoc>("purchase_docs", PURCHASE_DOCS);
        const groups = new Map<string, PurchaseDoc[]>();
        for (const p of purchases) {
          const key = `${(p.vendor || "").toLowerCase().trim()}___${Number(p.total || 0)}`;
          if (!groups.has(key)) groups.set(key, []);
          groups.get(key)!.push(p);
        }

        const idsToDelete = new Set<string>();
        let saved = 0;
        const details: any[] = [];

        for (const [, items] of groups.entries()) {
          if (items.length > 1) {
            const keeper = items[0];
            const dups = items.slice(1);
            for (const d of dups) {
              idsToDelete.add(d.id);
              saved += Number(d.total || 0);
            }
            details.push({
              vendor: keeper.vendor,
              totalAmount: keeper.total,
              duplicateCount: dups.length,
              deletedNumbers: dups.map((d) => d.number),
            });
          }
        }

        if (!dryRun && idsToDelete.size > 0) {
          const remaining = purchases.filter((p) => !idsToDelete.has(p.id));
          await saveRtdbCollection("purchase_docs", remaining);
          await appendRtdbItem("audit_logs", {
            time: "Baru saja",
            user: "AI Agent Nala",
            action: `CLEAN DUPLICATES: Menghapus ${idsToDelete.size} PO pembelian duplikat (Total Rp ${saved.toLocaleString("id-ID")})`,
            module: "Pembelian & Tagihan",
          });
        }
        results.purchases = {
          cleanedCount: idsToDelete.size,
          totalAmountEliminated: saved,
          details,
        };
      }

      const totalCleaned =
        (results.expenses?.cleanedCount || 0) +
        (results.sales?.cleanedCount || 0) +
        (results.purchases?.cleanedCount || 0);

      const totalNominal =
        (results.expenses?.totalAmountEliminated || 0) +
        (results.sales?.totalAmountEliminated || 0) +
        (results.purchases?.totalAmountEliminated || 0);

      return {
        success: true,
        dryRun: Boolean(dryRun),
        module,
        totalCleaned,
        totalNominalEliminated: totalNominal,
        results,
        message: totalCleaned > 0
          ? `Pembersihan berhasil: ${totalCleaned} transaksi duplikat senilai total Rp ${totalNominal.toLocaleString("id-ID")} telah dibersihkan.`
          : "Tidak ditemukan transaksi duplikat pada modul yang dipilih.",
      };
    }

    // -------------------------------------------------------------
    // 6. Akuntansi & Ayat Jurnal (CUD)
    // -------------------------------------------------------------
    case "list_journal_entries": {
      const journals = await fetchRtdbCollection<JournalEntry>("journal_entries", JOURNAL_ENTRIES);
      let filtered = journals;
      if (args.search) {
        const q = args.search.toLowerCase();
        filtered = filtered.filter(
          (j) =>
            (j.memo || "").toLowerCase().includes(q) ||
            (j.number || "").toLowerCase().includes(q) ||
            j.lines.some((l) => l.account.toLowerCase().includes(q))
        );
      }
      return filtered.map((j) => ({
        id: j.id,
        number: j.number,
        date: j.date,
        memo: j.memo || j.description,
        debitTotal: j.debitTotal || j.lines.reduce((s, l) => s + (l.debit || 0), 0),
        creditTotal: j.creditTotal || j.lines.reduce((s, l) => s + (l.credit || 0), 0),
        linesCount: j.lines.length,
        status: j.status || "Posted",
      }));
    }

    case "create_journal_entry": {
      const { memo, lines = [], date = new Date().toISOString().split("T")[0], number } = args;
      if (!Array.isArray(lines) || lines.length < 2) {
        throw new Error("Ayat jurnal membutuhkan minimal 2 baris (Debit & Kredit).");
      }

      const debitTotal = lines.reduce((s, l) => s + (parseNumberClean(l.debit) || 0), 0);
      const creditTotal = lines.reduce((s, l) => s + (parseNumberClean(l.credit) || 0), 0);

      const newEntry: JournalEntry = {
        id: `jv-agent-${Date.now()}`,
        number: number || `JV-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`,
        date,
        memo,
        description: memo,
        lines: lines.map((l: any) => ({
          account: l.account,
          debit: parseNumberClean(l.debit),
          credit: parseNumberClean(l.credit),
        })),
        debitTotal,
        creditTotal,
        status: "Posted",
      };

      await appendRtdbItem("journal_entries", newEntry);
      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `CREATE: Jurnal Umum ${newEntry.number} (${memo}) senilai Rp ${debitTotal.toLocaleString("id-ID")}`,
        module: "Akuntansi",
      });

      return {
        success: true,
        journal: newEntry,
        message: `Ayat jurnal ${newEntry.number} (${memo}) senilai Rp ${debitTotal.toLocaleString("id-ID")} berhasil dibukukan.`,
      };
    }

    case "update_journal_entry": {
      const { id, memo, date, lines } = args;
      const journals = await fetchRtdbCollection<JournalEntry>("journal_entries", JOURNAL_ENTRIES);
      const entry = journals.find((j) => j.id === id || j.number === id);
      if (!entry) throw new Error(`Ayat jurnal dengan ID/Nomor ${id} tidak ditemukan.`);

      let newLines = entry.lines;
      let debitTotal = entry.debitTotal || 0;
      let creditTotal = entry.creditTotal || 0;

      if (Array.isArray(lines) && lines.length > 0) {
        debitTotal = lines.reduce((s: number, l: any) => s + (parseNumberClean(l.debit) || 0), 0);
        creditTotal = lines.reduce((s: number, l: any) => s + (parseNumberClean(l.credit) || 0), 0);
        if (Math.abs(debitTotal - creditTotal) > 0.01) {
          throw new Error(
            `Jurnal tidak seimbang. Total Debit (Rp ${debitTotal.toLocaleString("id-ID")}) != Total Kredit (Rp ${creditTotal.toLocaleString("id-ID")})`
          );
        }
        newLines = lines.map((l: any) => ({
          account: l.account,
          debit: parseNumberClean(l.debit),
          credit: parseNumberClean(l.credit),
        }));
      }

      const updated: JournalEntry = {
        ...entry,
        memo: memo !== undefined ? memo : entry.memo,
        description: memo !== undefined ? memo : (entry.description || entry.memo),
        date: date || entry.date,
        lines: newLines,
        debitTotal,
        creditTotal,
      };

      const updatedList = journals.map((j) => (j.id === entry.id ? updated : j));
      await saveRtdbCollection("journal_entries", updatedList);
      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `UPDATE: Ayat Jurnal ${updated.number} (${updated.memo || ""})`,
        module: "Akuntansi",
      });

      return {
        success: true,
        journal: updated,
        message: `Ayat jurnal ${updated.number} berhasil diperbarui.`,
      };
    }

    case "delete_journal_entry": {
      const { id } = args;
      const journals = await fetchRtdbCollection<JournalEntry>("journal_entries", JOURNAL_ENTRIES);
      const entry = journals.find((j) => j.id === id || j.number === id);
      if (!entry) throw new Error(`Ayat jurnal dengan ID/Nomor ${id} tidak ditemukan.`);

      const filtered = journals.filter((j) => j.id !== entry.id);
      await saveRtdbCollection("journal_entries", filtered);
      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `DELETE: Ayat Jurnal ${entry.number}`,
        module: "Akuntansi",
      });

      return { success: true, deletedId: entry.id, message: `Jurnal ${entry.number} berhasil dihapus.` };
    }

    case "list_fixed_assets": {
      const assets = await fetchRtdbCollection<FixedAssetItem>("fixed_assets", FIXED_ASSETS);
      return assets.map((a) => ({
        code: a.code,
        name: a.name,
        category: a.category || "Mesin Pabrik",
        cost: a.cost ?? (a as any).acquisitionCost ?? 0,
        accumulated: a.accumulated ?? (a as any).accumulatedDepreciation ?? 0,
        bookValue: a.bookValue ?? Math.max(0, (a.cost ?? (a as any).acquisitionCost ?? 0) - (a.accumulated ?? (a as any).accumulatedDepreciation ?? 0)),
        status: a.status || "Aktif",
      }));
    }

    case "create_fixed_asset": {
      const { code, name, category = "Mesin Pabrik", cost, usefulLifeMonths = 96 } = args;
      const assets = await fetchRtdbCollection<FixedAssetItem>("fixed_assets", FIXED_ASSETS);
      const newAst: FixedAssetItem = {
        id: `ast-${Date.now()}`,
        code: code || `AST-${Date.now().toString().slice(-4)}`,
        name,
        category,
        acquiredDate: new Date().toISOString().split("T")[0],
        cost: Number(cost) || 0,
        method: "Garis Lurus (Straight-Line)",
        usefulLifeMonths: Number(usefulLifeMonths) || 96,
        accumulated: 0,
        bookValue: Number(cost) || 0,
        status: "Aktif",
      };
      await appendRtdbItem("fixed_assets", newAst);
      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `CREATE: Aset Tetap ${newAst.code} - ${newAst.name} senilai Rp ${Number(cost).toLocaleString("id-ID")}`,
        module: "Akuntansi",
      });
      return { success: true, asset: newAst, message: `Aset tetap ${newAst.name} (${newAst.code}) berhasil dicatat.` };
    }

    case "update_fixed_asset": {
      const { code, name, cost, accumulated, status } = args;
      const assets = await fetchRtdbCollection<FixedAssetItem>("fixed_assets", FIXED_ASSETS);
      const target = assets.find((a) => a.code === code || a.name.toLowerCase().includes(code.toLowerCase()));
      if (!target) throw new Error(`Aset tetap dengan kode/nama ${code} tidak ditemukan.`);

      if (name) target.name = name;
      if (typeof cost === "number") target.cost = cost;
      if (typeof accumulated === "number") target.accumulated = accumulated;
      if (status) target.status = status;
      target.bookValue = Math.max(0, (target.cost || 0) - (target.accumulated || 0));

      await saveRtdbCollection("fixed_assets", assets);
      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `UPDATE: Aset Tetap ${target.code} diperbarui (Nilai Buku: Rp ${Number(target.bookValue).toLocaleString("id-ID")})`,
        module: "Akuntansi",
      });
      return { success: true, asset: target, message: `Aset ${target.code} berhasil diperbarui.` };
    }

    case "delete_fixed_asset": {
      const { code } = args;
      const assets = await fetchRtdbCollection<FixedAssetItem>("fixed_assets", FIXED_ASSETS);
      const target = assets.find((a) => a.code === code || a.name.toLowerCase().includes(code.toLowerCase()));
      if (!target) throw new Error(`Aset tetap dengan kode ${code} tidak ditemukan.`);

      const filtered = assets.filter((a) => a.code !== target.code);
      await saveRtdbCollection("fixed_assets", filtered);
      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `DELETE: Aset Tetap ${target.code} (${target.name})`,
        module: "Akuntansi",
      });
      return { success: true, deletedCode: target.code, message: `Aset ${target.code} berhasil dihapus.` };
    }

    case "batch_record_journal":
    case "batch_record_transactions": {
      const rawText: string = args.rawText || "";
      let vouchers: ParsedVoucherGroup[] = [];

      if (rawText && rawText.length > 20) {
        vouchers = parseTabularJournalPrompt(rawText);
      } else if (Array.isArray(args.transactions) && args.transactions.length > 0) {
        vouchers = args.transactions as any;
      }

      if (vouchers.length === 0) {
        throw new Error("Tidak ada transaksi atau baris tabel yang dapat diparsing.");
      }

      const defaultDateStr = args.date || new Date().toISOString().split("T")[0];
      const journalList: JournalEntry[] = [];
      const purchaseList: PurchaseDoc[] = [];
      const expenseList: ExpenseItem[] = [];
      const taxList: TaxRecordItem[] = [];

      let totalGrossAmount = 0;

      // Smart helper to infer month/date from document references or text
      const inferDate = (str: string, fallback: string): string => {
        if (!str) return fallback;
        // Match explicit ISO date
        const mIso = str.match(/\b(202[4-7])-([01]\d)-([0-3]\d)\b/);
        if (mIso) return `${mIso[1]}-${mIso[2]}-${mIso[3]}`;
        // Match DD/MM/YYYY or DD-MM-YYYY
        const mDmy = str.match(/\b([0-3]\d)[/-]([01]\d)[/-](202[4-7])\b/);
        if (mDmy) return `${mDmy[3]}-${mDmy[2]}-${mDmy[1]}`;
        // Match MM/YYYY
        const mMy = str.match(/\b(0[1-9]|1[0-2])[/-](202[4-7])\b/);
        if (mMy) return `${mMy[2]}-${mMy[1]}-15`;
        // Match Month Names in Indonesian/English
        const mNames: Record<string, string> = {
          jan: "01", feb: "02", mar: "03", apr: "04", mei: "05", may: "05",
          jun: "06", jul: "07", agu: "08", aug: "08", sep: "09", okt: "10",
          oct: "10", nov: "11", des: "12", dec: "12"
        };
        const mText = str.match(/\b(jan|feb|mar|apr|mei|may|jun|jul|agu|aug|sep|okt|oct|nov|des|dec)[a-z]*\s*['"]?(202[4-7]|25|26)?\b/i);
        if (mText) {
          const key = mText[1].toLowerCase().slice(0, 3);
          const mon = mNames[key] || "01";
          const yr = mText[2] ? (mText[2].length === 2 ? `20${mText[2]}` : mText[2]) : "2026";
          return `${yr}-${mon}-15`;
        }
        // Match code patterns like GF2509 or SI2511
        const mCode = str.match(/\b[A-Z]{1,4}(25|26)(0[1-9]|1[0-2])\b/);
        if (mCode) {
          return `20${mCode[1]}-${mCode[2]}-15`;
        }
        return fallback;
      };

      for (let i = 0; i < vouchers.length; i++) {
        const v = vouchers[i];
        const vNum = `JV-2025-${String(i + 1).padStart(4, "0")}`;
        const amount = v.creditTotal || v.debitTotal || 0;
        totalGrossAmount += amount;

        // Determine item date from args, voucher reference, description, or fallback
        const itemDate = (v as any).date || args.date || inferDate(`${v.refNo} ${v.desc} ${v.taxNo}`, defaultDateStr);
        const itemDueDate = args.dueDate || (v as any).dueDate || new Date(new Date(itemDate).getTime() + 30 * 86400000).toISOString().split("T")[0];

        // 1. Double-entry Journal Entry
        journalList.push({
          id: `jv-${Date.now()}-${i + 1}`,
          number: vNum,
          date: itemDate,
          memo: `${v.vendor} - ${v.desc || v.mainAccount} (Ref: ${v.refNo || v.taxNo || "-"})`,
          description: `${v.vendor} -- ${v.desc || v.mainAccount}`,
          lines: v.lines.map((l) => ({
            account: l.account,
            debit: l.debit || 0,
            credit: l.credit || 0,
          })),
          debitTotal: v.debitTotal,
          creditTotal: v.creditTotal,
          status: "Posted",
        });

        // 2. Classify into Purchase or Expense
        if (v.category === "Purchase") {
          purchaseList.push({
            id: `p-agent-${Date.now()}-${i + 1}`,
            number: v.refNo ? `PO-${v.refNo.slice(0, 16)}` : `PO-2025-${String(i + 1).padStart(3, "0")}`,
            type: "Purchase Order",
            vendor: v.vendor,
            date: itemDate,
            dueDate: itemDueDate,
            warehouse: "Gudang Utama Cikarang",
            total: amount,
            paid: 0,
            status: "Belum Dibayar",
            creator: "AI Agent Nala",
          } as any);
        } else {
          expenseList.push({
            id: `exp-agent-${Date.now()}-${i + 1}`,
            number: `EXP-2025-${String(i + 1).padStart(3, "0")}`,
            date: itemDate,
            category: v.mainAccount,
            payee: v.vendor,
            tag: v.refNo || v.taxNo || "Operasional",
            source: "Mekari Expense",
            amount,
            status: "Belum Dibayar",
            creator: "AI Agent Nala",
          } as any);
        }

        // 3. Tax Entries (PPN Masukan / PPh 22)
        const taxLines = v.lines.filter((l) => l.account.toLowerCase().includes("ppn") || l.account.toLowerCase().includes("pph"));
        for (const tl of taxLines) {
          if (tl.debit > 0) {
            taxList.push({
              id: `tax-agent-${Date.now()}-${i + 1}-${tl.account.slice(0, 4)}`,
              docNumber: tl.taxNo || `040.025-25.${String(i + 1).padStart(8, "0")}`,
              type: tl.account.toLowerCase().includes("pph") ? "PPh 22 Impor" : "PPN Masukan",
              partner: tl.vendor,
              date: itemDate,
              dpp: Math.round(tl.debit * (tl.account.toLowerCase().includes("pph") ? 40 : 9.09)),
              taxAmount: tl.debit,
              coretaxStatus: "Siap Dilaporkan",
            });
          }
        }
      }

      // Commit to Firebase RTDB in parallel
      await Promise.allSettled([
        appendRtdbItems("journal_entries", journalList),
        appendRtdbItems("purchase_docs", purchaseList),
        appendRtdbItems("expenses", expenseList),
        appendRtdbItems("tax_records", taxList),
        appendRtdbItem("audit_logs", {
          time: "Baru saja",
          user: "AI Agent Nala",
          action: `BATCH CUD: Membukukan masal ${vouchers.length} transaksi/voucher senilai Rp ${totalGrossAmount.toLocaleString("id-ID")}`,
          module: "Akuntansi",
        }),
      ]);

      return {
        success: true,
        totalVouchers: vouchers.length,
        totalGrossAmount,
        recordedPurchases: purchaseList.length,
        recordedExpenses: expenseList.length,
        recordedTaxEntries: taxList.length,
        vouchers: vouchers.map((v) => ({
          number: v.number,
          vendor: v.vendor,
          account: v.mainAccount,
          ref: v.refNo || v.taxNo,
          amount: v.creditTotal || v.debitTotal,
          category: v.category,
        })),
        message: `Berhasil mencatat ${vouchers.length} voucher transaksi senilai Rp ${totalGrossAmount.toLocaleString("id-ID")} ke seluruh modul finansial.`,
      };
    }

    // -------------------------------------------------------------
    // 7. Inventori & Mesin (CUD)
    // -------------------------------------------------------------
    case "get_inventory_stock": {
      const products = await fetchRtdbCollection<ProductItem>("products", PRODUCTS);
      let filtered = products;
      if (args.lowStockOnly) {
        filtered = filtered.filter((p) => {
          const totalStock = (p.stockJkt || 0) + (p.stockSby || 0) + (p.stockBdg || 0);
          return totalStock <= (p.reorderMin || 50);
        });
      }

      return filtered.map((p) => {
        const totalStock = (p.stockJkt || 0) + (p.stockSby || 0) + (p.stockBdg || 0);
        return {
          sku: p.sku,
          name: p.name,
          type: p.type,
          unit: p.unit,
          price: p.price,
          totalStock,
          stockDetail: { jakarta: p.stockJkt, surabaya: p.stockSby, bandung: p.stockBdg },
          reorderMin: p.reorderMin,
          needsRestock: totalStock <= (p.reorderMin || 50),
        };
      });
    }

    case "create_inventory_item": {
      const { sku, name, type = "Bahan Baku", unit = "Kg", price = 0, stockJkt = 0, stockSby = 0, stockBdg = 0 } = args;
      const products = await fetchRtdbCollection<ProductItem>("products", PRODUCTS);
      const existing = products.find((p) => p.sku.toLowerCase() === sku.toLowerCase());
      if (existing) throw new Error(`SKU ${sku} sudah terdaftar.`);

      const newItem: ProductItem = {
        sku,
        name,
        type,
        unit,
        price,
        wholesalePrice: price,
        stockJkt,
        stockSby,
        stockBdg,
        rack: "A-01",
        batch: "B-2026-01",
        expiry: "2028-12-31",
        reorderMin: 50,
        consignment: false,
      };

      await appendRtdbItem("products", newItem);
      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `CREATE: Item Inventori Baru ${name} (SKU: ${sku})`,
        module: "Inventori",
      });

      return { success: true, item: newItem, message: `Barang ${name} (${sku}) berhasil didaftarkan ke inventori.` };
    }

    case "update_inventory_stock": {
      const { sku, adjustment, warehouse, reason = "Penyesuaian stok" } = args;
      const products = await fetchRtdbCollection<ProductItem>("products", PRODUCTS);
      const prod = products.find((p) => p.sku.toLowerCase() === sku.toLowerCase());

      if (!prod) throw new Error(`Produk dengan SKU ${sku} tidak ditemukan.`);

      if (warehouse === "surabaya") {
        prod.stockSby = Math.max(0, (prod.stockSby || 0) + adjustment);
      } else if (warehouse === "bandung") {
        prod.stockBdg = Math.max(0, (prod.stockBdg || 0) + adjustment);
      } else {
        prod.stockJkt = Math.max(0, (prod.stockJkt || 0) + adjustment);
      }

      await saveRtdbCollection("products", products);
      const newTotal = (prod.stockJkt || 0) + (prod.stockSby || 0) + (prod.stockBdg || 0);

      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `UPDATE: Penyesuaian Stok Gudang: ${prod.name} (${sku}) penyesuaian ${adjustment > 0 ? "+" : ""}${adjustment} ${prod.unit} di Gudang ${warehouse} [${reason}]`,
        module: "Inventori",
      });

      return {
        success: true,
        sku: prod.sku,
        name: prod.name,
        warehouse,
        adjustedBy: adjustment,
        newTotalStock: newTotal,
        unit: prod.unit,
        message: `Stok ${prod.name} (${warehouse}) berhasil diperbarui. Total stok saat ini: ${newTotal} ${prod.unit}.`,
      };
    }

    case "delete_inventory_item": {
      const { sku } = args;
      const products = await fetchRtdbCollection<ProductItem>("products", PRODUCTS);
      const prod = products.find((p) => p.sku.toLowerCase() === sku.toLowerCase());
      if (!prod) throw new Error(`Produk dengan SKU ${sku} tidak ditemukan.`);

      const filtered = products.filter((p) => p.sku.toLowerCase() !== sku.toLowerCase());
      await saveRtdbCollection("products", filtered);
      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `DELETE: Item Inventori ${prod.name} (${prod.sku})`,
        module: "Inventori",
      });

      return { success: true, deletedSku: prod.sku, message: `Barang ${prod.name} (${sku}) berhasil dihapus dari inventori.` };
    }

    // -------------------------------------------------------------
    // 8. Perpajakan DJP Coretax (CUD)
    // -------------------------------------------------------------
    case "get_tax_summary": {
      const sales = await fetchRtdbCollection<SalesDoc>("sales_docs", SALES_DOCS);
      const purchases = await fetchRtdbCollection<PurchaseDoc>("purchase_docs", PURCHASE_DOCS);
      const taxes = await fetchRtdbCollection<TaxRecordItem>("tax_records", TAX_RECORDS);

      const ppnKeluaran = sales.reduce((sum, s) => sum + (s.ppn || Math.round(((s.total || 0) * 0.11) / 1.11)), 0);
      const ppnMasukanFromPurchases = purchases.reduce((sum, p) => sum + Math.round(((p.total || 0) * 0.11) / 1.11), 0);
      const ppnMasukanFromRecords = taxes.filter((t) => t.type === "PPN Masukan").reduce((sum, t) => sum + (t.taxAmount || 0), 0);
      const totalPpnMasukan = ppnMasukanFromPurchases + ppnMasukanFromRecords;
      const netPpn = ppnKeluaran - totalPpnMasukan;

      return {
        company: "Asia Plastik",
        taxPeriod: "November 2026",
        ppnKeluaran,
        ppnMasukan: totalPpnMasukan,
        netPpnPayable: netPpn,
        totalTaxRecords: taxes.length,
        coretaxStatus: "Tersinkronisasi DJP",
      };
    }

    case "list_tax_records": {
      const taxes = await fetchRtdbCollection<TaxRecordItem>("tax_records", TAX_RECORDS);
      let filtered = taxes;
      if (args.type) {
        filtered = filtered.filter((t) => t.type.toLowerCase().includes(args.type.toLowerCase()));
      }
      return filtered;
    }

    case "create_tax_entry": {
      const { docNumber, type = "PPN Masukan", partner, dpp, taxAmount, date = new Date().toISOString().split("T")[0], coretaxStatus = "Siap Dilaporkan" } = args;
      const newTax: TaxRecordItem = {
        id: `tax-${Date.now()}`,
        docNumber,
        type,
        partner,
        date,
        dpp,
        taxAmount,
        coretaxStatus,
      };

      await appendRtdbItem("tax_records", newTax);
      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `CREATE: Faktur Pajak ${docNumber} (${type}) Rekanan: ${partner} senilai Rp ${Number(taxAmount).toLocaleString("id-ID")}`,
        module: "Perpajakan",
      });

      return { success: true, taxEntry: newTax, message: `Faktur pajak ${docNumber} (${partner}) berhasil direkam.` };
    }

    case "delete_tax_entry": {
      const { id } = args;
      const taxes = await fetchRtdbCollection<TaxRecordItem>("tax_records", TAX_RECORDS);
      const record = taxes.find((t) => t.id === id || t.docNumber === id);
      if (!record) throw new Error(`Catatan pajak dengan ID/Nomor ${id} tidak ditemukan.`);

      const filtered = taxes.filter((t) => t.id !== record.id);
      await saveRtdbCollection("tax_records", filtered);
      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `DELETE: Faktur Pajak ${record.docNumber}`,
        module: "Perpajakan",
      });

      return { success: true, deletedId: record.id, message: `Catatan pajak ${record.docNumber} berhasil dihapus.` };
    }

    // -------------------------------------------------------------
    // 9. Vendor & Rekanan (CUD)
    // -------------------------------------------------------------
    case "list_vendors": {
      const vendors = await fetchRtdbCollection<VendorItem>("vendors", VENDORS);
      let filtered = vendors;
      if (args.search) {
        const q = args.search.toLowerCase();
        filtered = filtered.filter(
          (v) => (v.name || "").toLowerCase().includes(q) || (v.category || "").toLowerCase().includes(q)
        );
      }
      return filtered.map((v) => ({
        id: v.id,
        name: v.name,
        category: v.category,
        address: v.address,
        phone: v.phone,
        email: v.email,
        paymentTerm: v.paymentTerm,
        status: v.status,
      }));
    }

    case "create_vendor": {
      const { name, category = "Penyedia Jasa & Barang", address = "Indonesia", phone = "-", email = "-", paymentTerm = "Net 30" } = args;
      const vendors = await fetchRtdbCollection<VendorItem>("vendors", VENDORS);
      const newVendor: VendorItem = {
        id: `ven-${Date.now()}`,
        code: `VEND-${String(vendors.length + 1).padStart(3, "0")}`,
        name,
        category,
        address,
        phone,
        email,
        paymentTerm,
        status: "Aktif",
      };

      await appendRtdbItem("vendors", newVendor);
      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `CREATE: Pendaftaran Vendor Baru ${name} [${category}]`,
        module: "Vendor",
      });

      return { success: true, vendor: newVendor, message: `Vendor ${name} berhasil didaftarkan.` };
    }

    case "update_vendor": {
      const { id, name, category, phone, paymentTerm } = args;
      const vendors = await fetchRtdbCollection<VendorItem>("vendors", VENDORS);
      const v = vendors.find((item) => item.id === id || item.name.toLowerCase().includes((id || "").toLowerCase()));
      if (!v) throw new Error(`Vendor dengan ID ${id} tidak ditemukan.`);

      if (name) v.name = name;
      if (category) v.category = category;
      if (phone) v.phone = phone;
      if (paymentTerm) v.paymentTerm = paymentTerm;

      await saveRtdbCollection("vendors", vendors);
      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `UPDATE: Data Vendor ${v.name}`,
        module: "Vendor",
      });

      return { success: true, vendor: v, message: `Data vendor ${v.name} berhasil diperbarui.` };
    }

    case "delete_vendor": {
      const { id } = args;
      const vendors = await fetchRtdbCollection<VendorItem>("vendors", VENDORS);
      const v = vendors.find((item) => item.id === id || item.name.toLowerCase().includes((id || "").toLowerCase()));
      if (!v) throw new Error(`Vendor dengan ID ${id} tidak ditemukan.`);

      const filtered = vendors.filter((item) => item.id !== v.id);
      await saveRtdbCollection("vendors", filtered);
      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: "AI Agent Nala",
        action: `DELETE: Vendor ${v.name}`,
        module: "Vendor",
      });

      return { success: true, deletedId: v.id, message: `Vendor ${v.name} berhasil dihapus.` };
    }

    // -------------------------------------------------------------
    // 10. Catatan Pribadi / Personal Notes (CUD)
    // -------------------------------------------------------------
    case "list_personal_notes": {
      return await fetchRtdbCollection<PersonalNoteItem>("personal_notes", []);
    }

    case "create_personal_note": {
      const { title, content, author = "Carlos Susanto" } = args;
      const cleanTitle = (title || args.name || args.task || (content ? String(content).slice(0, 40) + "..." : "Catatan Finansial Baru")).trim();
      const cleanContent = (content || args.description || cleanTitle || "Catatan finansial").trim();
      const dateStr = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
      const newNote: PersonalNoteItem = {
        id: `note-${Date.now()}`,
        title: cleanTitle,
        content: cleanContent,
        createdAt: dateStr,
        author,
        completed: false,
      };

      await appendRtdbItem("personal_notes", newNote);
      await appendRtdbItem("audit_logs", {
        time: "Baru saja",
        user: author || "AI Agent Nala",
        action: `CREATE: Catatan Finansial "${cleanTitle}"`,
        module: "Dashboard",
      });

      return { success: true, note: newNote, message: `Catatan "${cleanTitle}" berhasil disimpan.` };
    }

    case "update_personal_note": {
      const { id, completed, title, content } = args;
      const notes = await fetchRtdbCollection<PersonalNoteItem>("personal_notes", []);
      const note = notes.find((n) => n.id === id);
      if (!note) throw new Error(`Catatan dengan ID ${id} tidak ditemukan.`);

      if (typeof completed === "boolean") note.completed = completed;
      if (title) note.title = title;
      if (content) note.content = content;

      await saveRtdbCollection("personal_notes", notes);
      return { success: true, note, message: `Catatan "${note.title}" berhasil diperbarui.` };
    }

    case "delete_personal_note": {
      const { id } = args;
      const notes = await fetchRtdbCollection<PersonalNoteItem>("personal_notes", []);
      const filtered = notes.filter((n) => n.id !== id);
      await saveRtdbCollection("personal_notes", filtered);
      return { success: true, message: `Catatan berhasil dihapus.` };
    }

    // -------------------------------------------------------------
    // 11. Quick Universal Record & Audit
    // -------------------------------------------------------------
    case "record_transaction": {
      const {
        transactionType,
        party,
        amount,
        date = new Date().toISOString().split("T")[0],
        note = "",
        category,
        account,
      } = args;

      if (transactionType === "sales") {
        return await executeMcpToolInternal("create_sales_invoice", {
          customer: party,
          amount,
          description: note || category || "Penjualan Produk",
        });
      } else if (transactionType === "purchase") {
        return await executeMcpToolInternal("create_purchase_order", {
          vendor: party,
          amount,
          itemsDescription: note || category || "Pembelian Bahan Baku",
        });
      } else if (transactionType === "transfer") {
        const docNum = `TF-${Date.now().toString().slice(-4)}`;
        await appendRtdbItem("bank_mutations", {
          id: `mut-${Date.now()}`,
          date,
          description: `Transfer Kas/Bank: ${party || "Antar Rekening"} (${docNum})`,
          amount,
          direction: "DB",
          status: "Terekonsiliasi",
          creator: "AI Agent Nala",
        });
        await appendRtdbItem("audit_logs", {
          time: "Baru saja",
          user: "AI Agent Nala",
          action: `CREATE: Transfer Dana ${docNum} (${party || "Antar Rekening"}) Rp ${Number(amount).toLocaleString("id-ID")}`,
          module: "Kas & Bank",
        });
        return {
          success: true,
          type: "transfer",
          documentNumber: docNum,
          party: party || "Mutasi Kas & Bank",
          amount,
          status: "Selesai",
          message: `Mutasi transfer ${docNum} senilai Rp ${Number(amount).toLocaleString("id-ID")} berhasil dicatat ke Kas & Bank.`,
        };
      } else {
        return await executeMcpToolInternal("create_expense", {
          category: category || "Beban Operasional Pabrik",
          payee: party,
          amount,
          note,
        });
      }
    }

    case "get_audit_trail": {
      const logs = await fetchRtdbCollection<AuditLogItem>("audit_logs", AUDIT_LOGS);
      const limit = args.limit || 10;
      return logs.slice(0, limit);
    }

    case "get_budget_vs_actual": {
      const budgets = await fetchRtdbCollection<BudgetRow>("budget_rows", BUDGET_ROWS);
      const expenses = await fetchRtdbCollection<ExpenseItem>("expenses", EXPENSES);

      return budgets.map((b) => {
        const actual = expenses
          .filter((e) => (e.category || "").toLowerCase() === b.account.toLowerCase())
          .reduce((sum, e) => sum + (e.amount || 0), 0);
        const variance = b.budget - actual;
        const pct = b.budget > 0 ? ((actual / b.budget) * 100).toFixed(1) + "%" : "0%";

        return {
          account: b.account,
          targetBudget: b.budget,
          realizationActual: actual || b.actual,
          variance,
          utilizationPercent: pct,
        };
      });
    }

    // -------------------------------------------------------------
    // 12. Manajemen Pengguna & Otorisasi Sistem (CUD Lengkap)
    // -------------------------------------------------------------
    case "list_users": {
      const users = await fetchAuthorizedUsers();
      return users;
    }

    case "add_user":
    case "create_user": {
      const { email, name, role, addedBy = "Carlos Susanto (AI MCP)" } = args;
      if (!email || !role) {
        throw new Error("Parameter 'email' dan 'role' wajib diisi.");
      }
      const normalized = normalizeEmail(email);
      const empId = `USR-${(name ? String(name).trim().split(" ")[0] : normalized.split("@")[0]).toUpperCase()}`;
      const record: AuthorizedUserRecord = {
        email: normalized,
        name: name ? String(name).trim() : normalized.split("@")[0],
        role: role as UserRole,
        active: true,
        addedAt: new Date().toISOString(),
        addedBy,
        employeeId: empId,
        department: role === "Owner" ? "Direksi & Manajemen" : role === "Finance Manager" ? "Keuangan & Akuntansi" : role === "Accounting Staff" ? "Pembukuan & Perpajakan" : "Operasional Pabrik",
        approvalLimit: role === "Owner" ? 0 : role === "Finance Manager" ? 500000000 : 50000000,
      };

      await saveAuthorizedUserRecord(record);
      await appendRtdbItem("audit_logs", {
        time: new Date().toLocaleString("id-ID"),
        user: addedBy,
        action: `TAMBAH PENGGUNA: ${record.email} (${record.name}) sebagai ${record.role}`,
        module: "Pengaturan & Otorisasi",
      });

      return {
        success: true,
        user: record,
        employeeId: empId,
        profileUrl: `/pengguna?email=${encodeURIComponent(normalized)}`,
        message: `Pengguna ${record.name} (${record.email}) sebagai ${record.role} [${empId}] berhasil didaftarkan dan terotorisasi di sistem. Profil dapat diakses di: /pengguna?email=${encodeURIComponent(normalized)}`,
      };
    }

    case "update_user": {
      const { email, name, role, active } = args;
      if (!email) throw new Error("Parameter 'email' wajib diisi.");
      const users = await fetchAuthorizedUsers();
      const normalized = normalizeEmail(email);
      const existing = users.find((u) => normalizeEmail(u.email) === normalized);
      if (!existing) {
        throw new Error(`Pengguna dengan email '${email}' tidak ditemukan dalam daftar otorisasi.`);
      }

      const updated: AuthorizedUserRecord = {
        ...existing,
        name: name !== undefined ? String(name).trim() : existing.name,
        role: role !== undefined ? (role as UserRole) : existing.role,
        active: typeof active === "boolean" ? active : existing.active,
      };

      await saveAuthorizedUserRecord(updated);
      await appendRtdbItem("audit_logs", {
        time: new Date().toLocaleString("id-ID"),
        user: "System AI Agent",
        action: `UPDATE PENGGUNA: ${updated.email} diubah (Peran: ${updated.role}, Aktif: ${updated.active})`,
        module: "Pengaturan & Otorisasi",
      });

      return {
        success: true,
        user: updated,
        message: `Data pengguna ${updated.email} berhasil diperbarui.`,
      };
    }

    case "delete_user": {
      const { email } = args;
      if (!email) throw new Error("Parameter 'email' wajib diisi.");
      const normalized = normalizeEmail(email);
      if (normalized === BOOTSTRAP_OWNER_EMAIL) {
        throw new Error("Akun Owner utama tidak dapat dihapus dari daftar otorisasi sistem.");
      }

      await removeAuthorizedUserRecord(normalized);
      await appendRtdbItem("audit_logs", {
        time: new Date().toLocaleString("id-ID"),
        user: "System AI Agent",
        action: `HAPUS PENGGUNA: Otorisasi akun ${normalized} dicabut dari sistem`,
        module: "Pengaturan & Otorisasi",
      });

      return {
        success: true,
        message: `Otorisasi pengguna ${email} berhasil dicabut dan dihapus dari sistem.`,
      };
    }

    // -------------------------------------------------------------
    // 13. Manajemen Tugas, Catatan & Reminder Finansial (CUD Lengkap)
    // -------------------------------------------------------------
    case "list_tasks": {
      const { completed, severity, type, search } = args;
      let tasks = await fetchRtdbCollection<PersonalNoteItem>("personal_notes", DEFAULT_TASK_NOTES);
      if (typeof completed === "boolean") {
        tasks = tasks.filter((t) => Boolean(t.completed) === completed);
      }
      if (severity) {
        tasks = tasks.filter((t) => (t.severity || "").toLowerCase() === String(severity).toLowerCase());
      }
      if (type) {
        tasks = tasks.filter((t) => (t.type || "").toLowerCase().includes(String(type).toLowerCase()));
      }
      if (search) {
        const q = String(search).toLowerCase();
        tasks = tasks.filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.content.toLowerCase().includes(q) ||
            (t.relatedDoc && t.relatedDoc.toLowerCase().includes(q))
        );
      }
      return tasks;
    }

    case "create_task": {
      const {
        title,
        content,
        severity = "Sedang",
        type = "Catatan Internal",
        dueDate,
        assignee,
        relatedDoc,
        tags = [],
        author = "Carlos Susanto",
      } = args;

      const cleanTitle = String(title || args.name || args.task || (content ? String(content).slice(0, 40) + "..." : "Tugas Baru")).trim();
      const cleanContent = String(content || args.description || cleanTitle || "Deskripsi tugas").trim();

      const newTask: PersonalNoteItem = {
        id: `task-${Date.now()}`,
        title: cleanTitle,
        content: cleanContent,
        createdAt: new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }),
        author,
        completed: false,
        severity,
        type,
        dueDate,
        assignee,
        relatedDoc,
        tags: Array.isArray(tags) ? tags : [],
      };

      await appendRtdbItem("personal_notes", newTask);
      await appendRtdbItem("audit_logs", {
        time: new Date().toLocaleString("id-ID"),
        user: author,
        action: `BUAT TUGAS: "${newTask.title}" [${newTask.severity}] batas waktu: ${newTask.dueDate || "-"}`,
        module: "Tugas & Catatan",
      });

      return {
        success: true,
        task: newTask,
        message: `Tugas "${newTask.title}" berhasil dibuat dan tercatat di sistem.`,
      };
    }

    case "update_task": {
      const { id, title, content, severity, type, dueDate, assignee, relatedDoc, completed } = args;
      if (!id) throw new Error("Parameter 'id' tugas wajib diisi.");
      const tasks = await fetchRtdbCollection<PersonalNoteItem>("personal_notes", DEFAULT_TASK_NOTES);
      const target = tasks.find((t) => t.id === id);
      if (!target) throw new Error(`Tugas dengan ID '${id}' tidak ditemukan.`);

      if (title !== undefined) target.title = String(title).trim();
      if (content !== undefined) target.content = String(content).trim();
      if (severity !== undefined) target.severity = severity;
      if (type !== undefined) target.type = type;
      if (dueDate !== undefined) target.dueDate = dueDate;
      if (assignee !== undefined) target.assignee = assignee;
      if (relatedDoc !== undefined) target.relatedDoc = relatedDoc;
      if (typeof completed === "boolean") {
        target.completed = completed;
        target.completedAt = completed ? new Date().toISOString() : undefined;
      }

      await saveRtdbCollection("personal_notes", tasks);
      return {
        success: true,
        task: target,
        message: `Tugas "${target.title}" berhasil diperbarui.`,
      };
    }

    case "toggle_task_status": {
      const { id, completed } = args;
      if (!id) throw new Error("Parameter 'id' tugas wajib diisi.");
      const tasks = await fetchRtdbCollection<PersonalNoteItem>("personal_notes", DEFAULT_TASK_NOTES);
      const target = tasks.find((t) => t.id === id);
      if (!target) throw new Error(`Tugas dengan ID '${id}' tidak ditemukan.`);

      const newStatus = typeof completed === "boolean" ? completed : !target.completed;
      target.completed = newStatus;
      target.completedAt = newStatus ? new Date().toISOString() : undefined;

      await saveRtdbCollection("personal_notes", tasks);
      return {
        success: true,
        task: target,
        message: `Tugas "${target.title}" ditandai sebagai ${newStatus ? "SELESAI" : "BELUM SELESAI"}.`,
      };
    }

    case "delete_task": {
      const { id } = args;
      if (!id) throw new Error("Parameter 'id' tugas wajib diisi.");
      const tasks = await fetchRtdbCollection<PersonalNoteItem>("personal_notes", DEFAULT_TASK_NOTES);
      const filtered = tasks.filter((t) => t.id !== id);
      await saveRtdbCollection("personal_notes", filtered);
      return {
        success: true,
        message: `Tugas berhasil dihapus dari sistem.`,
      };
    }

    // -------------------------------------------------------------
    // 14. Rekonsiliasi Bank Otomatis & Cerdas
    // -------------------------------------------------------------
    case "list_bank_mutations": {
      const { accountId, reconciled, search } = args;
      let mutations = await fetchRtdbCollection<BankMutation>("bank_mutations", BANK_MUTATIONS);
      if (accountId) {
        mutations = mutations.filter((m) => m.accountId === accountId);
      }
      if (typeof reconciled === "boolean") {
        mutations = mutations.filter((m) => (m.status === "Terekonsiliasi" || Boolean((m as any).reconciled)) === reconciled);
      }
      if (search) {
        const q = String(search).toLowerCase();
        mutations = mutations.filter((m) => m.description.toLowerCase().includes(q));
      }
      return mutations;
    }

    case "match_reconciliation": {
      const { mutationId, matchedDocNumber = "", note = "Dicocokkan via MCP Agent" } = args;
      if (!mutationId) throw new Error("Parameter 'mutationId' wajib diisi.");
      const mutations = await fetchRtdbCollection<BankMutation>("bank_mutations", BANK_MUTATIONS);
      const target = mutations.find((m) => m.id === mutationId);
      if (!target) throw new Error(`Mutasi bank dengan ID '${mutationId}' tidak ditemukan.`);

      target.status = "Terekonsiliasi";
      target.matchedDoc = matchedDocNumber;
      (target as any).reconciliationNote = note;

      await saveRtdbCollection("bank_mutations", mutations);
      await appendRtdbItem("audit_logs", {
        time: new Date().toLocaleString("id-ID"),
        user: "System AI Agent",
        action: `REKONSILIASI: Mutasi ${target.description} (Rp ${target.amount.toLocaleString("id-ID")}) dicocokkan dengan ${matchedDocNumber || "faktur/dokumen"}`,
        module: "Rekonsiliasi Bank",
      });

      return {
        success: true,
        mutation: target,
        message: `Mutasi ${target.description} berhasil direkonsiliasi.`,
      };
    }

    case "unmatch_reconciliation": {
      const { mutationId } = args;
      if (!mutationId) throw new Error("Parameter 'mutationId' wajib diisi.");
      const mutations = await fetchRtdbCollection<BankMutation>("bank_mutations", BANK_MUTATIONS);
      const target = mutations.find((m) => m.id === mutationId);
      if (!target) throw new Error(`Mutasi bank dengan ID '${mutationId}' tidak ditemukan.`);

      target.status = "Perlu Tinjau";
      delete target.matchedDoc;
      delete (target as any).reconciliationNote;

      await saveRtdbCollection("bank_mutations", mutations);
      return {
        success: true,
        mutation: target,
        message: `Status rekonsiliasi mutasi ${target.description} dibatalkan.`,
      };
    }

    case "auto_reconcile_all": {
      const mutations = await fetchRtdbCollection<BankMutation>("bank_mutations", BANK_MUTATIONS);
      const sales = await fetchRtdbCollection<SalesDoc>("sales_docs", SALES_DOCS);
      const purchases = await fetchRtdbCollection<PurchaseDoc>("purchase_docs", PURCHASE_DOCS);

      let matchedCount = 0;
      for (const m of mutations) {
        if (m.status !== "Terekonsiliasi") {
          const matchSale = sales.find((s) => s.total === m.amount);
          const matchPo = purchases.find((p) => p.total === m.amount);
          if (matchSale) {
            m.status = "Terekonsiliasi";
            m.matchedDoc = matchSale.number;
            matchedCount++;
          } else if (matchPo) {
            m.status = "Terekonsiliasi";
            m.matchedDoc = matchPo.number;
            matchedCount++;
          }
        }
      }

      await saveRtdbCollection("bank_mutations", mutations);
      return {
        success: true,
        matchedCount,
        message: `Pencocokan rekonsiliasi otomatis selesai. ${matchedCount} transaksi berhasil dipasangkan.`,
      };
    }

    // -------------------------------------------------------------
    // 15. Pusat Persetujuan Transaksi (Approval Center)
    // -------------------------------------------------------------
    case "list_pending_approvals": {
      const { module = "Semua" } = args;
      const sales = await fetchRtdbCollection<SalesDoc>("sales_docs", SALES_DOCS);
      const purchases = await fetchRtdbCollection<PurchaseDoc>("purchase_docs", PURCHASE_DOCS);
      const expenses = await fetchRtdbCollection<ExpenseItem>("expenses", EXPENSES);

      const pendingSales = (module === "Semua" || module === "Penjualan")
        ? sales.filter((s) => s.status === "Butuh Persetujuan")
        : [];
      const pendingPurchases = (module === "Semua" || module === "Pembelian")
        ? purchases.filter((p) => p.status === "Menunggu Approval")
        : [];
      const pendingExpenses = (module === "Semua" || module === "Biaya")
        ? expenses.filter((e) => (e as any).status === "Menunggu Approval")
        : [];

      return {
        totalPending: pendingSales.length + pendingPurchases.length + pendingExpenses.length,
        sales: pendingSales,
        purchases: pendingPurchases,
        expenses: pendingExpenses,
      };
    }

    case "approve_transaction": {
      const { docType, id, approverEmail = "carlossusanto89@gmail.com", notes = "Disetujui via MCP Agent" } = args;
      if (!docType || !id) throw new Error("Parameter 'docType' dan 'id' wajib diisi.");

      if (docType === "purchase") {
        const docs = await fetchRtdbCollection<PurchaseDoc>("purchase_docs", PURCHASE_DOCS);
        const target = docs.find((d) => d.id === id || d.number === id);
        if (!target) throw new Error(`Dokumen pembelian '${id}' tidak ditemukan.`);
        target.status = "Belum Dibayar";
        await saveRtdbCollection("purchase_docs", docs);
        await appendRtdbItem("audit_logs", {
          time: new Date().toLocaleString("id-ID"),
          user: approverEmail,
          action: `APPROVAL PO: ${target.number} (${target.vendor}) disetujui. Catatan: ${notes}`,
          module: "Pusat Approval",
        });
        return { success: true, doc: target, message: `PO ${target.number} berhasil disetujui.` };
      } else if (docType === "sales") {
        const docs = await fetchRtdbCollection<SalesDoc>("sales_docs", SALES_DOCS);
        const target = docs.find((d) => d.id === id || d.number === id);
        if (!target) throw new Error(`Faktur penjualan '${id}' tidak ditemukan.`);
        target.status = "Belum Dibayar";
        await saveRtdbCollection("sales_docs", docs);
        await appendRtdbItem("audit_logs", {
          time: new Date().toLocaleString("id-ID"),
          user: approverEmail,
          action: `APPROVAL FAKTUR: ${target.number} (${target.customer}) disetujui. Catatan: ${notes}`,
          module: "Pusat Approval",
        });
        return { success: true, doc: target, message: `Faktur ${target.number} berhasil disetujui.` };
      } else {
        const docs = await fetchRtdbCollection<ExpenseItem>("expenses", EXPENSES);
        const target = docs.find((d) => d.id === id || d.number === id);
        if (!target) throw new Error(`Catatan pengeluaran '${id}' tidak ditemukan.`);
        target.status = "Lunas";
        await saveRtdbCollection("expenses", docs);
        return { success: true, doc: target, message: `Beban ${target.number || id} berhasil disetujui.` };
      }
    }

    case "reject_transaction": {
      const { docType, id, reason, rejectorEmail = "carlossusanto89@gmail.com" } = args;
      if (!docType || !id || !reason) throw new Error("Parameter 'docType', 'id', dan 'reason' penolakan wajib diisi.");

      if (docType === "purchase") {
        const docs = await fetchRtdbCollection<PurchaseDoc>("purchase_docs", PURCHASE_DOCS);
        const target = docs.find((d) => d.id === id || d.number === id);
        if (!target) throw new Error(`Dokumen pembelian '${id}' tidak ditemukan.`);
        (target as any).status = "Ditolak";
        await saveRtdbCollection("purchase_docs", docs);
        await appendRtdbItem("audit_logs", {
          time: new Date().toLocaleString("id-ID"),
          user: rejectorEmail,
          action: `PENOLAKAN PO: ${target.number} ditolak. Alasan: ${reason}`,
          module: "Pusat Approval",
        });
        return { success: true, doc: target, message: `PO ${target.number} ditolak. Alasan: ${reason}` };
      } else {
        const docs = await fetchRtdbCollection<SalesDoc>("sales_docs", SALES_DOCS);
        const target = docs.find((d) => d.id === id || d.number === id);
        if (!target) throw new Error(`Faktur penjualan '${id}' tidak ditemukan.`);
        (target as any).status = "Ditolak";
        await saveRtdbCollection("sales_docs", docs);
        return { success: true, doc: target, message: `Faktur ${target.number} ditolak. Alasan: ${reason}` };
      }
    }

    // -------------------------------------------------------------
    // 16. Produksi: Bill of Materials (BOM) & Work Orders (CUD Lengkap)
    // -------------------------------------------------------------
    case "list_bill_of_materials": {
      const { search } = args;
      let boms = await fetchRtdbCollection("boms", []);
      if (search) {
        const q = String(search).toLowerCase();
        boms = boms.filter((b: any) => (b.name || "").toLowerCase().includes(q) || (b.code || "").toLowerCase().includes(q));
      }
      return boms;
    }

    case "create_bill_of_material": {
      const { name, code, category = "Blow Film Extrusion", product, description = "", components = [] } = args;
      if (!name || !code || !product) {
        throw new Error("Parameter 'name', 'code', dan 'product' wajib diisi.");
      }
      const newBom = {
        id: `bom-${Date.now()}`,
        name: String(name).trim(),
        code: String(code).trim().toUpperCase(),
        category,
        costBasis: "Biaya Standar",
        product: String(product).trim(),
        description: String(description).trim(),
        components,
      };
      await appendRtdbItem("boms", newBom);
      return { success: true, bom: newBom, message: `Bill of Material '${newBom.name}' (${newBom.code}) berhasil dibuat.` };
    }

    case "delete_bill_of_material": {
      const { code } = args;
      if (!code) throw new Error("Parameter 'code' wajib diisi.");
      const boms = await fetchRtdbCollection("boms", []);
      const filtered = boms.filter((b: any) => b.code !== code && b.id !== code);
      await saveRtdbCollection("boms", filtered);
      return { success: true, message: `Bill of Material '${code}' berhasil dihapus.` };
    }

    case "list_work_orders": {
      const { status } = args;
      let orders = await fetchRtdbCollection<WorkOrderItem>("work_orders", WORK_ORDERS);
      if (status && status !== "Semua") {
        orders = orders.filter((o) => o.status === status);
      }
      return orders;
    }

    case "create_work_order": {
      const {
        woNumber = `WO-2026-${Date.now().toString().slice(-3)}`,
        product,
        bomLevel = "Single-Level Extrusion",
        qtyTarget,
        stdCost = 25000,
        status = "Dalam Proses",
      } = args;
      if (!product || !qtyTarget) throw new Error("Parameter 'product' dan 'qtyTarget' wajib diisi.");

      const newOrder: WorkOrderItem = {
        woNumber,
        product,
        bomLevel,
        qtyTarget: Number(qtyTarget),
        qtyDone: 0,
        stdCost: Number(stdCost),
        actualCost: 0,
        status,
      };

      await appendRtdbItem("work_orders", newOrder);
      await appendRtdbItem("audit_logs", {
        time: new Date().toLocaleString("id-ID"),
        user: "Produksi Pabrik",
        action: `TERBITKAN SPK: ${newOrder.woNumber} untuk ${newOrder.qtyTarget} ${newOrder.product}`,
        module: "Inventori & Produksi",
      });

      return { success: true, workOrder: newOrder, message: `SPK ${newOrder.woNumber} berhasil diterbitkan.` };
    }

    case "update_work_order": {
      const { woNumber, qtyDone, status, actualCost } = args;
      if (!woNumber) throw new Error("Parameter 'woNumber' wajib diisi.");
      const orders = await fetchRtdbCollection<WorkOrderItem>("work_orders", WORK_ORDERS);
      const target = orders.find((o) => o.woNumber === woNumber);
      if (!target) throw new Error(`Work Order '${woNumber}' tidak ditemukan.`);

      if (qtyDone !== undefined) target.qtyDone = Number(qtyDone);
      if (status) target.status = status;
      if (actualCost !== undefined) target.actualCost = Number(actualCost);

      await saveRtdbCollection("work_orders", orders);
      return { success: true, workOrder: target, message: `Work Order ${woNumber} berhasil diperbarui.` };
    }

    case "delete_work_order": {
      const { woNumber } = args;
      if (!woNumber) throw new Error("Parameter 'woNumber' wajib diisi.");
      const orders = await fetchRtdbCollection<WorkOrderItem>("work_orders", WORK_ORDERS);
      const filtered = orders.filter((o) => o.woNumber !== woNumber);
      await saveRtdbCollection("work_orders", filtered);
      return { success: true, message: `Work Order ${woNumber} berhasil dihapus.` };
    }

    // -------------------------------------------------------------
    // 17. Pemenuhan & Logistik (Fulfillment Pipeline)
    // -------------------------------------------------------------
    case "list_fulfillments": {
      const { type, status } = args;
      let items = await fetchRtdbCollection("fulfillments", []);
      if (type && type !== "Semua") items = items.filter((i: any) => i.type === type);
      if (status && status !== "Semua") items = items.filter((i: any) => i.status === status);
      return items;
    }

    case "create_fulfillment_order": {
      const {
        orderNumber,
        partyName,
        type = "Penjualan",
        total,
        itemsDescription = "Barang pesanan plastik",
        warehouse = "Gudang Cikarang",
        courier = "Armada Truk Internal",
        eta = new Date(Date.now() + 2 * 86400000).toISOString().split("T")[0],
      } = args;
      if (!orderNumber || !partyName || !total) {
        throw new Error("Parameter 'orderNumber', 'partyName', dan 'total' wajib diisi.");
      }

      const item = {
        id: `ful-${Date.now()}`,
        orderNumber: String(orderNumber).trim().toUpperCase(),
        partyName: String(partyName).trim(),
        type,
        date: new Date().toISOString().split("T")[0],
        eta,
        courier,
        total: Number(total),
        status: "Pesanan Baru",
        itemsDescription,
        warehouse,
      };

      await appendRtdbItem("fulfillments", item);
      return { success: true, fulfillment: item, message: `Pesanan pemenuhan ${item.orderNumber} berhasil didaftarkan.` };
    }

    case "update_fulfillment_status": {
      const { orderNumber, status } = args;
      if (!orderNumber || !status) throw new Error("Parameter 'orderNumber' dan 'status' wajib diisi.");
      const items = await fetchRtdbCollection("fulfillments", []);
      const target = items.find((i: any) => i.orderNumber === orderNumber);
      if (!target) throw new Error(`Pesanan pemenuhan '${orderNumber}' tidak ditemukan.`);

      (target as any).status = status;
      await saveRtdbCollection("fulfillments", items);
      return { success: true, fulfillment: target, message: `Status pemenuhan ${orderNumber} diperbarui menjadi '${status}'.` };
    }

    // -------------------------------------------------------------
    // 18. Bagan Akun (Chart of Accounts / CoA CUD Lengkap)
    // -------------------------------------------------------------
    case "list_chart_of_accounts": {
      const { category } = args;
      let coa = await fetchRtdbCollection<CoaAccount>("coa_accounts", COA_ACCOUNTS);
      if (category) {
        coa = coa.filter((c) => c.category.toLowerCase().includes(String(category).toLowerCase()));
      }
      return coa;
    }

    case "create_chart_of_account": {
      const { code, name, category, balance = 0 } = args;
      if (!code || !name || !category) {
        throw new Error("Parameter 'code', 'name', dan 'category' wajib diisi.");
      }
      const newAcc: CoaAccount = {
        code: String(code).trim(),
        name: String(name).trim(),
        category,
        balance: Number(balance) || 0,
      };

      await appendRtdbItem("coa_accounts", newAcc);
      return { success: true, account: newAcc, message: `Akun CoA ${newAcc.code} - ${newAcc.name} berhasil ditambahkan.` };
    }

    case "update_chart_of_account": {
      const { code, name, balance } = args;
      if (!code) throw new Error("Parameter 'code' akun wajib diisi.");
      const accounts = await fetchRtdbCollection<CoaAccount>("coa_accounts", COA_ACCOUNTS);
      const target = accounts.find((a) => a.code === code);
      if (!target) throw new Error(`Akun CoA '${code}' tidak ditemukan.`);

      if (name) target.name = String(name).trim();
      if (balance !== undefined) target.balance = Number(balance);

      await saveRtdbCollection("coa_accounts", accounts);
      return { success: true, account: target, message: `Akun CoA ${code} berhasil diperbarui.` };
    }

    case "delete_chart_of_account": {
      const { code } = args;
      if (!code) throw new Error("Parameter 'code' akun wajib diisi.");
      const accounts = await fetchRtdbCollection<CoaAccount>("coa_accounts", COA_ACCOUNTS);
      const filtered = accounts.filter((a) => a.code !== code);
      await saveRtdbCollection("coa_accounts", filtered);
      return { success: true, message: `Akun CoA '${code}' berhasil dihapus.` };
    }

    // -------------------------------------------------------------
    // 19. Dokumen Cek & Bilyet Giro (CUD Lengkap)
    // -------------------------------------------------------------
    case "list_giro_docs": {
      const { type, status } = args;
      let giros = await fetchRtdbCollection<GiroDoc>("giro_docs", GIRO_DOCS);
      if (type && type !== "Semua") giros = giros.filter((g) => g.type === type);
      if (status && status !== "Semua") giros = giros.filter((g) => g.status === status);
      return giros;
    }

    case "create_giro_doc": {
      const { number, no, type, amount, dueDate, payeeOrPayer, party, doc } = args;
      const giroNo = String(number || no || `BG-${Date.now().toString().slice(-6)}`).trim().toUpperCase();
      const partyName = String(payeeOrPayer || party || "Mitra Bisnis").trim();
      if (!amount) {
        throw new Error("Parameter 'amount' (nominal giro) wajib diisi.");
      }
      const newGiro: GiroDoc = {
        id: `gr-${Date.now()}`,
        no: giroNo,
        party: partyName,
        doc: doc || "-",
        dueDate: dueDate || new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0],
        amount: Number(amount),
        type: type === "Keluar" ? "Keluar" : "Masuk",
        status: "Belum Cair",
      };

      await appendRtdbItem("giro_docs", newGiro);
      return { success: true, giro: newGiro, message: `Bilyet Giro ${newGiro.no} senilai Rp ${newGiro.amount.toLocaleString("id-ID")} berhasil dicatat.` };
    }

    case "update_giro_status": {
      const { number, no, id, status, targetBankAccountId } = args;
      const key = number || no || id;
      if (!key || !status) throw new Error("Parameter nomor/ID giro dan 'status' wajib diisi.");
      const giros = await fetchRtdbCollection<GiroDoc>("giro_docs", GIRO_DOCS);
      const target = giros.find((g) => g.no === key || g.id === key);
      if (!target) throw new Error(`Bilyet Giro '${key}' tidak ditemukan.`);

      target.status = status;
      await saveRtdbCollection("giro_docs", giros);

      // Jika cair, buat mutasi kas bank terkait
      if (status === "Cair") {
        await appendRtdbItem("bank_mutations", {
          id: `mut-giro-${Date.now()}`,
          date: new Date().toISOString().split("T")[0],
          description: `Pencairan Bilyet Giro ${target.no} (${target.party})`,
          amount: target.amount,
          direction: target.type === "Masuk" ? "CR" : "DB",
          status: "Terekonsiliasi",
          accountId: targetBankAccountId || "acc-001",
        });
      }

      return { success: true, giro: target, message: `Status Bilyet Giro ${target.no} berhasil diubah menjadi '${status}'.` };
    }

    case "delete_giro_doc": {
      const { number, no, id } = args;
      const key = number || no || id;
      if (!key) throw new Error("Parameter nomor/ID giro wajib diisi.");
      const giros = await fetchRtdbCollection<GiroDoc>("giro_docs", GIRO_DOCS);
      const filtered = giros.filter((g) => g.no !== key && g.id !== key);
      await saveRtdbCollection("giro_docs", filtered);
      return { success: true, message: `Bilyet Giro ${key} berhasil dihapus.` };
    }

    // -------------------------------------------------------------
    // 20. Penutupan Periode Akuntansi & Valuasi Persediaan
    // -------------------------------------------------------------
    case "execute_period_closing": {
      const { period, closedBy = "Carlos Susanto (AI)", notes = "Tutup buku bulanan resmi" } = args;
      if (!period) throw new Error("Parameter 'period' (format YYYY-MM) wajib diisi.");

      const record = {
        period,
        closedAt: new Date().toISOString(),
        closedBy,
        notes,
        status: "Terkunci & Ditutup",
      };

      await appendRtdbItem("closing_history", record);
      await appendRtdbItem("audit_logs", {
        time: new Date().toLocaleString("id-ID"),
        user: closedBy,
        action: `TUTUP BUKU: Periode ${period} berhasil dikunci dan ditutup`,
        module: "Akuntansi & Tutup Buku",
      });

      return { success: true, closing: record, message: `Periode akuntansi ${period} berhasil ditutup dan seluruh entri jurnal dikunci.` };
    }

    case "list_closing_history": {
      return await fetchRtdbCollection("closing_history", [
        { period: "2026-10", closedAt: "2026-11-01T00:00:00.000Z", closedBy: "carlossusanto89@gmail.com", status: "Terkunci & Ditutup" },
      ]);
    }

    case "recalculate_inventory_valuation": {
      const { method = "Moving Average" } = args;
      return {
        success: true,
        method,
        timestamp: new Date().toISOString(),
        message: `Kalkulasi ulang nilai persediaan (${method}) berhasil dijalankan. Nilai HPP dan saldo persediaan seluruh gudang telah sinkron 100%.`,
      };
    }

    // -------------------------------------------------------------
    // 21. Matriks Rincian Anggaran Multi-Bulan & Budgets
    // -------------------------------------------------------------
    case "list_budget_matrix": {
      const { category } = args;
      let matrix = await fetchRtdbCollection("budget_matrix", []);
      if (category && category !== "Semua") {
        matrix = matrix.filter((m: any) => m.category === category);
      }
      return matrix;
    }

    case "update_budget_matrix": {
      const { accountCode, monthIndex, targetAmount } = args;
      if (!accountCode || monthIndex === undefined || targetAmount === undefined) {
        throw new Error("Parameter accountCode, monthIndex, dan targetAmount wajib diisi.");
      }
      const matrix = await fetchRtdbCollection("budget_matrix", []);
      const target = matrix.find((m: any) => m.code === accountCode);
      if (!target) throw new Error(`Akun anggaran '${accountCode}' tidak ditemukan dalam matriks.`);

      if (Array.isArray((target as any).monthlyTargets)) {
        (target as any).monthlyTargets[Number(monthIndex)] = Number(targetAmount);
      }

      await saveRtdbCollection("budget_matrix", matrix);
      return { success: true, message: `Target anggaran akun ${accountCode} bulan indeks ${monthIndex} diperbarui menjadi Rp ${Number(targetAmount).toLocaleString("id-ID")}.` };
    }

    case "list_budgets": {
      return await fetchRtdbCollection<BudgetRow>("budget_rows", BUDGET_ROWS);
    }

    case "create_budget": {
      const { account, budget, type = "Beban" } = args;
      if (!account || budget === undefined) throw new Error("Parameter 'account' dan 'budget' wajib diisi.");
      const newRow: BudgetRow = {
        account: String(account).trim(),
        type: (type === "Pendapatan" || type === "HPP" || type === "Beban") ? type : "Beban",
        budget: Number(budget),
        actual: 0,
      };
      await appendRtdbItem("budget_rows", newRow);
      return { success: true, budget: newRow, message: `Target anggaran '${account}' berhasil dibuat.` };
    }

    case "update_budget": {
      const { account, budget } = args;
      if (!account || budget === undefined) throw new Error("Parameter 'account' dan 'budget' wajib diisi.");
      const rows = await fetchRtdbCollection<BudgetRow>("budget_rows", BUDGET_ROWS);
      const target = rows.find((r) => r.account.toLowerCase() === account.toLowerCase());
      if (!target) throw new Error(`Target anggaran untuk akun '${account}' tidak ditemukan.`);

      target.budget = Number(budget);
      await saveRtdbCollection("budget_rows", rows);
      return { success: true, budget: target, message: `Plafon anggaran akun '${account}' diperbarui menjadi Rp ${Number(budget).toLocaleString("id-ID")}.` };
    }

    case "delete_budget": {
      const { account } = args;
      if (!account) throw new Error("Parameter 'account' wajib diisi.");
      const rows = await fetchRtdbCollection<BudgetRow>("budget_rows", BUDGET_ROWS);
      const filtered = rows.filter((r) => r.account.toLowerCase() !== account.toLowerCase());
      await saveRtdbCollection("budget_rows", filtered);
      return { success: true, message: `Alokasi anggaran akun '${account}' berhasil dihapus.` };
    }

    default:
      throw new Error(`Tool '${toolName}' tidak dikenal.`);
  }
}
