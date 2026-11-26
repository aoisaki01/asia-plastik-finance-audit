"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  KeyRound,
  ShieldCheck,
  ShieldAlert,
  Smartphone,
  Trash2,
  UserPlus,
  Webhook,
  AlertCircle,
  Plus,
  Minus,
  CheckCircle2,
  Download,
  Search,
  Lock,
  FileCheck,
  CreditCard,
  Building2,
  Landmark,
  Eye,
  EyeOff,
  Sparkles,
  ChevronRight,
  RotateCcw,
  AlertTriangle,
  Bot,
  Cpu,
  Copy,
  Check,
  Terminal,
  Play,
  Code2,
  GripVertical,
  Info,
  AlertOctagon,
  Megaphone,
  ChevronUp,
  ChevronDown,
  Edit3,
  X,
  XCircle,
  Clock,
  Filter,
  ArrowUpRight,
  FileText,
  ShoppingCart,
  Receipt,
  DollarSign,
  Layers,
  CheckCheck,
  Sliders,
  ArrowRight,
  Save,
  LayoutDashboard,
  BarChart3,
  Layout,
} from "lucide-react";
import {
  Card,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  StatusBadge,
  Tabs,
  Modal,
  EmptyState,
  StatTile,
  Switch,
} from "@/components/ui/Primitives";
import {
  AuditLogItem,
  INTEGRATIONS,
  BankAccount,
  BANK_ACCOUNTS,
  CustomPopupItem,
  PopupIconTone,
  DEFAULT_CUSTOM_POPUPS,
  SalesDoc,
  SALES_DOCS,
  PurchaseDoc,
  PURCHASE_DOCS,
  ExpenseItem,
  EXPENSES,
  DashboardVisibilityConfig,
  DEFAULT_DASHBOARD_VISIBILITY,
} from "@/data/mock-data";
import { formatIDR } from "@/lib/format";
import { useAppContext } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { TermsAgreementStatusCard } from "@/components/TermsAgreementStatusCard";
import { useRtdbState, resetAllFinanceData } from "@/lib/useRtdbState";
import {
  ALL_ROLES,
  BOOTSTRAP_OWNER_EMAIL,
  canManageAuthorization,
  canApproveTransactions,
  UserRole,
} from "@/lib/auth-policy";

interface ApprovalRule {
  id: string;
  name: string;
  approvers: string;
  active: boolean;
}

const DEFAULT_APPROVAL_RULES: ApprovalRule[] = [
  {
    id: "rule-001",
    name: "Persetujuan PO Bahan Baku & Pengadaan Mesin > Rp 50 Juta",
    approvers: "Level 1: Procurement Lead -> Level 2: Direktur Keuangan & Owner",
    active: true,
  },
  {
    id: "rule-002",
    name: "Persetujuan Reimbursement Operasional Lapangan > Rp 5 Juta",
    approvers: "Level 1: Kepala Departemen -> Level 2: Finance Manager",
    active: true,
  },
  {
    id: "rule-003",
    name: "Persetujuan Faktur Penjualan Tenor Khusus / Plafon Kredit > Rp 100 Juta",
    approvers: "Level 1: Head of Sales -> Level 2: Finance Manager & Owner",
    active: true,
  },
];

interface RolePermissionItem {
  module: string;
  create: boolean;
  read: boolean;
  update: boolean;
  del: boolean;
  approve: boolean;
  note?: string;
}

const DEFAULT_ROLES_MATRIX: Record<string, RolePermissionItem[]> = {
  Owner: [
    { module: "AI Asisten (Nala)", create: true, read: true, update: true, del: true, approve: true, note: "Akses penuh konsultasi finansial & eksekusi AI" },
    { module: "Kas & Bank", create: true, read: true, update: true, del: true, approve: true, note: "Akses penuh mutasi, rekening & saldo" },
    { module: "Penjualan & Faktur", create: true, read: true, update: true, del: true, approve: true, note: "Penerbitan faktur & persetujuan invoice" },
    { module: "Pembelian & Tagihan", create: true, read: true, update: true, del: true, approve: true, note: "Penerbitan PO & persetujuan pembayaran" },
    { module: "Biaya & Operasional", create: true, read: true, update: true, del: true, approve: true, note: "Pencatatan & persetujuan reimbursement" },
    { module: "Inventori & Gudang", create: true, read: true, update: true, del: true, approve: true, note: "Stok bahan baku resin & barang jadi" },
    { module: "Akuntansi & Pajak", create: true, read: true, update: true, del: true, approve: true, note: "Jurnal umum, CoA & Coretax" },
    { module: "Otorisasi & Pengaturan", create: true, read: true, update: true, del: true, approve: true, note: "Invite user & reset database" },
  ],
  "Finance Manager": [
    { module: "AI Asisten (Nala)", create: true, read: true, update: true, del: true, approve: true, note: "Akses penuh konsultasi finansial & analitik AI" },
    { module: "Kas & Bank", create: true, read: true, update: true, del: true, approve: true },
    { module: "Penjualan & Faktur", create: true, read: true, update: true, del: true, approve: true },
    { module: "Pembelian & Tagihan", create: true, read: true, update: true, del: true, approve: true },
    { module: "Biaya & Operasional", create: true, read: true, update: true, del: true, approve: true },
    { module: "Inventori & Gudang", create: true, read: true, update: true, del: true, approve: true },
    { module: "Akuntansi & Pajak", create: true, read: true, update: true, del: true, approve: true },
    { module: "Otorisasi & Pengaturan", create: false, read: true, update: false, del: false, approve: false, note: "Akses aplikasi penuh KECUALI invite pengguna & reset data (Owner only)" },
  ],
  "Accounting Staff": [
    { module: "AI Asisten (Nala)", create: false, read: false, update: false, del: false, approve: false, note: "Akses dibatasi (Hanya Owner & Finance Manager)" },
    { module: "Kas & Bank", create: true, read: true, update: true, del: true, approve: false, note: "CUD mutasi operasional tanpa hak approve" },
    { module: "Penjualan & Faktur", create: true, read: true, update: true, del: true, approve: false, note: "CUD faktur penjualan tanpa hak approve" },
    { module: "Pembelian & Tagihan", create: true, read: true, update: true, del: true, approve: false, note: "CUD PO & tagihan tanpa hak approve" },
    { module: "Biaya & Operasional", create: true, read: true, update: true, del: true, approve: false, note: "CUD entri biaya tanpa hak approve" },
    { module: "Inventori & Gudang", create: true, read: true, update: true, del: true, approve: false, note: "CUD pencatatan stok tanpa hak approve" },
    { module: "Akuntansi & Pajak", create: true, read: true, update: true, del: true, approve: false, note: "CUD entri jurnal & rekap pajak tanpa hak approve" },
    { module: "Otorisasi & Pengaturan", create: false, read: false, update: false, del: false, approve: false, note: "Tidak memiliki hak akses pengaturan sistem" },
  ],
  "Restricted Banker": [
    { module: "AI Asisten (Nala)", create: false, read: false, update: false, del: false, approve: false, note: "Akses dibatasi (Hanya Owner & Finance Manager)" },
    { module: "Kas & Bank", create: true, read: true, update: true, del: false, approve: false, note: "Input mutasi, cek saldo kaslink & kartu sandbox" },
    { module: "Rekonsiliasi Bank", create: true, read: true, update: true, del: false, approve: false, note: "Pencocokan mutasi dan saldo rekening koran" },
    { module: "Penjualan & Pembelian", create: false, read: true, update: false, del: false, approve: false, note: "Hanya baca referensi arus kas masuk/keluar" },
    { module: "Inventori & Gudang", create: false, read: false, update: false, del: false, approve: false, note: "Tidak memiliki akses gudang dan pabrik" },
    { module: "Akuntansi & Pajak", create: false, read: false, update: false, del: false, approve: false, note: "Tidak memiliki akses pembukuan internal" },
    { module: "Otorisasi & Pengaturan", create: false, read: false, update: false, del: false, approve: false, note: "Tidak memiliki akses pengaturan sistem" },
  ],
  "Staff Gudang": [
    { module: "AI Asisten (Nala)", create: false, read: false, update: false, del: false, approve: false, note: "Akses dibatasi (Hanya Owner & Finance Manager)" },
    { module: "Inventori & Gudang", create: true, read: true, update: true, del: true, approve: false, note: "Kelola stok bahan baku resin, opname gudang & work orders" },
    { module: "Pembelian & Penerimaan", create: true, read: true, update: true, del: false, approve: false, note: "Cek PO pembelian & konfirmasi penerimaan barang vendor" },
    { module: "Kas & Bank", create: false, read: false, update: false, del: false, approve: false, note: "Tidak memiliki akses kas/bank" },
    { module: "Penjualan & Faktur", create: false, read: false, update: false, del: false, approve: false, note: "Tidak memiliki akses keuangan penjualan" },
    { module: "Akuntansi & Pajak", create: false, read: false, update: false, del: false, approve: false, note: "Tidak memiliki akses pembukuan internal" },
    { module: "Otorisasi & Pengaturan", create: false, read: false, update: false, del: false, approve: false, note: "Tidak memiliki akses pengaturan sistem" },
  ],
};

interface SettingSearchItem {
  id: string;
  category: string;
  tabTarget: "tampilan" | "otorisasi" | "bank-config" | "roles" | "approval" | "audit" | "integrasi" | "custom-popups";
  title: string;
  description: string;
  keywords: string[];
  isResetAction?: boolean;
}

const SETTING_SEARCH_INDEX: SettingSearchItem[] = [
  {
    id: "set-dashboard-visibility",
    category: "Tampilan & Dashboard",
    tabTarget: "tampilan",
    title: "Pengaturan Visibilitas Dashboard & Tab Analisis",
    description: "Sembunyikan menu dashboard di sidebar navigasi, atur visibilitas tab Ringkasan, Performa bisnis, Kustom Analisis (Looker), dan tombol Tambah dashboard.",
    keywords: ["dashboard", "hide dashboard", "sembunyikan dashboard", "visibilitas", "tab dashboard", "performa bisnis", "looker", "ringkasan", "sidebar dashboard", "tampilan"],
  },
  {
    id: "set-invite-user",
    category: "Otorisasi Pengguna",
    tabTarget: "otorisasi",
    title: "Tambah Akses Pengguna (Undang Pengguna Baru)",
    description: "Undang email staf (Gmail / Work Email) dengan peran Owner, Finance Manager, Accounting Staff, Restricted Banker, atau Staff Gudang.",
    keywords: ["invite", "tambah user", "undang", "email", "gmail", "otorisasi", "staff", "manager", "owner"],
  },
  {
    id: "set-auth-list",
    category: "Otorisasi Pengguna",
    tabTarget: "otorisasi",
    title: "Daftar Pengguna Terdaftar & Status Akun",
    description: "Lihat dan kelola seluruh user yang diizinkan masuk sistem, ganti peran, atau hapus akses akun.",
    keywords: ["daftar user", "list user", "status akun", "aktif", "nonaktif", "cabut akses", "ganti peran"],
  },
  {
    id: "set-reset-data",
    category: "Zona Bahaya (Danger Zone)",
    tabTarget: "otorisasi",
    title: "Reset Semua Data Finansial (Zona Bahaya)",
    description: "Kosongkan seluruh data transaksi pengujian (PO, faktur, mutasi kas, biaya) dengan konfirmasi ketik manual 'RESET ASIA PLASTIK'.",
    keywords: ["reset", "hapus data", "kosongkan database", "zona bahaya", "reset semua", "hapus semua"],
    isResetAction: true,
  },
  {
    id: "set-bank-mode",
    category: "Mode Bank & Sandbox",
    tabTarget: "bank-config",
    title: "Mode Integrasi Bank (Fiktif Sandbox vs Bank Asli)",
    description: "Ubah mode lingkungan perbankan antara simulasi fiktif terisolasi (sandbox) dan integrasi API perbankan langsung.",
    keywords: ["mode bank", "sandbox", "fiktif", "bank asli", "simulasi", "live", "bca", "mandiri"],
  },
  {
    id: "set-add-bank",
    category: "Mode Bank & Sandbox",
    tabTarget: "bank-config",
    title: "Tambah Rekening Bank & Kartu Virtual Sandbox Baru",
    description: "Buat rekening operasional baru atau kartu kredit virtual fiktif dengan saldo awal, CVV, dan nomor kartu otomatis.",
    keywords: ["tambah bank", "kartu virtual", "kartu kredit", "cvv", "saldo awal", "rekening baru"],
  },
  {
    id: "set-roles-crud",
    category: "Custom Roles",
    tabTarget: "roles",
    title: "Manajemen Custom Roles Pengguna",
    description: "Buat peran khusus baru dengan nama, deskripsi, dan warna badge sesuai hierarki operasional pabrik.",
    keywords: ["role", "peran", "custom role", "tambah peran", "hak akses", "jabatan"],
  },
  {
    id: "set-roles-matrix",
    category: "Custom Roles",
    tabTarget: "roles",
    title: "Matriks Izin Modul (CUD & Approval Matrix)",
    description: "Lihat izin Create, Read, Update, Delete, dan Approve per modul untuk masing-masing peran pengguna.",
    keywords: ["matriks", "matrix", "izin", "cud", "approve", "hak akses modul", "segregation of duties"],
  },
  {
    id: "set-approval-center",
    category: "Pusat Persetujuan",
    tabTarget: "approval",
    title: "Antrean Persetujuan Dokumen (Approval Center)",
    description: "Daftar Purchase Order bahan baku, faktur penjualan tenor khusus, dan reimbursement yang memerlukan otorisasi Manager/Owner.",
    keywords: ["approval", "persetujuan", "setujui", "tolak", "antrean approval", "po", "faktur", "reimbursement"],
  },
  {
    id: "set-approval-rules",
    category: "Pusat Persetujuan",
    tabTarget: "approval",
    title: "Aturan Multi-Level Workflow Persetujuan",
    description: "Konfigurasi batas nominal transaksi untuk persetujuan bertingkat (misal PO > 50jt butuh Owner).",
    keywords: ["workflow", "aturan approval", "multi level", "ambang batas", "nominal", "level 1", "level 2"],
  },
  {
    id: "set-approval-history",
    category: "Pusat Persetujuan",
    tabTarget: "approval",
    title: "Riwayat Audit Persetujuan & Penolakan",
    description: "Histori lengkap dokumen yang telah disetujui atau ditolak beserta catatan alasan dan nama approver.",
    keywords: ["riwayat approval", "histori persetujuan", "alasan penolakan", "jejak persetujuan"],
  },
  {
    id: "set-popups-manage",
    category: "Custom Popups",
    tabTarget: "custom-popups",
    title: "Kelola Custom Popup Page Load",
    description: "Buat popup pengumuman, peringatan SOP, atau instruksi kerja yang otomatis muncul saat staf membuka halaman tertentu.",
    keywords: ["popup", "pop-up", "modal", "page load", "pengumuman", "notifikasi", "sop"],
  },
  {
    id: "set-popups-drag",
    category: "Custom Popups",
    tabTarget: "custom-popups",
    title: "Urutan & Drag-and-Drop Pop-Up",
    description: "Atur prioritas dan urutan popup yang tampil bergantian dengan cara drag-and-drop atau panah urutan.",
    keywords: ["drag", "drop", "urutan popup", "prioritas popup", "reorder"],
  },
  {
    id: "set-popups-tone",
    category: "Custom Popups",
    tabTarget: "custom-popups",
    title: "Kustomisasi Ikon, Warna & Tombol Pop-up",
    description: "Pilih tone visual: Warning (kuning), Danger (merah), Success (hijau), Announcement (biru), atau Info.",
    keywords: ["warna popup", "ikon popup", "tone", "warning", "danger", "success", "info"],
  },
  {
    id: "set-mcp-server",
    category: "Integrasi & MCP Agent",
    tabTarget: "integrasi",
    title: "Model Context Protocol (MCP) Server untuk AI Agent",
    description: "Koneksikan Claude Desktop, Cursor, atau script automasi Anda ke sistem keuangan Asia Plastik via MCP JSON-RPC.",
    keywords: ["mcp", "agent", "ai", "claude", "cursor", "windsurf", "json-rpc", "endpoint", "api mcp"],
  },
  {
    id: "set-mcp-key",
    category: "Integrasi & MCP Agent",
    tabTarget: "integrasi",
    title: "Manajemen API Key MCP Server",
    description: "Generate API Key baru atau salin key aktif untuk autentikasi permintaan data dari AI Agent.",
    keywords: ["api key", "generate key", "kunci api", "token", "autentikasi mcp", "x-api-key"],
  },
  {
    id: "set-webhooks",
    category: "Integrasi & MCP Agent",
    tabTarget: "integrasi",
    title: "Webhook Realtime & Integrasi Eksternal",
    description: "Konfigurasi URL webhook untuk menerima event instan mutasi kas, penerbitan invoice, dan status PO.",
    keywords: ["webhook", "event", "integrasi", "callback", "url webhook", "notifikasi otomatis"],
  },
];

export default function PengaturanPage() {
  const { notify, previewPopup, confirmAction } = useAppContext();
  const {
    user,
    authorizedRecord,
    authorizedUsers,
    rtdbStatus,
    addAuthorizedUser,
    updateAuthorizedUser,
    removeAuthorizedUser,
  } = useAuth();
  const { activeWorkspaceId } = useWorkspace();

  const [tab, setTab] = useState<
    "tampilan" | "otorisasi" | "bank-config" | "roles" | "approval" | "audit" | "integrasi" | "custom-popups"
  >("tampilan");
  const [selectedRole, setSelectedRole] = useState("Owner");
  const [settingSearch, setSettingSearch] = useState("");

  // Font Size & Preference States (Freely adjustable with plus / minus buttons, without limitations)
  const [systemFontSize, setSystemFontSize] = useState<number>(16);
  const [autoSyncToast, setAutoSyncToast] = useState(true);
  const [strictValidation, setStrictValidation] = useState(true);
  const [showMcpConfig, setShowMcpConfig] = useState(false);
  const [showMcpTestRunner, setShowMcpTestRunner] = useState(false);

  React.useEffect(() => {
    try {
      const saved = localStorage.getItem("app_font_size");
      if (saved) {
        if (saved === "small") setSystemFontSize(14);
        else if (saved === "large") setSystemFontSize(18);
        else if (saved === "normal") setSystemFontSize(16);
        else {
          const parsed = parseFloat(saved);
          if (!isNaN(parsed) && parsed > 0) setSystemFontSize(parsed);
        }
      }
    } catch {}
  }, []);

  const applyAndSaveFontSize = (sizePx: number) => {
    try {
      localStorage.setItem("app_font_size", `${sizePx}px`);
      document.documentElement.style.fontSize = `${sizePx}px`;
      window.dispatchEvent(new Event("storage"));
    } catch {}
  };

  const changeFontSize = (delta: number) => {
    setSystemFontSize((prev) => {
      const next = Math.max(1, prev + delta);
      applyAndSaveFontSize(next);
      notify(`Ukuran huruf sistem: ${next}px`);
      return next;
    });
  };

  const resetFontSize = () => {
    setSystemFontSize(16);
    applyAndSaveFontSize(16);
    notify("Ukuran huruf sistem dikembalikan ke standar (16px)");
  };

  // Dashboard Visibility & Preference Configuration
  const [dashConfig, setDashConfig] = useRtdbState<DashboardVisibilityConfig>(
    "dashboard_visibility_config",
    DEFAULT_DASHBOARD_VISIBILITY
  );

  // Custom Popups on Page Load States
  const [customPopups, setCustomPopups] = useRtdbState<CustomPopupItem[]>(
    "custom_popups",
    []
  );
  const [showPopupModal, setShowPopupModal] = useState(false);
  const [editingPopupId, setEditingPopupId] = useState<string | null>(null);
  const [popTitle, setPopTitle] = useState("");
  const [popMessage, setPopMessage] = useState("");
  const [popIconTone, setPopIconTone] = useState<PopupIconTone>("warning");
  const [popTargetPage, setPopTargetPage] = useState("all");
  const [popActive, setPopActive] = useState(true);
  const [popButtonText, setPopButtonText] = useState("Saya Mengerti");
  const [popBadgeText, setPopBadgeText] = useState("");
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  // State for Add User
  const [newEmail, setNewEmail] = useState("");
  const [newName, setNewName] = useState("");
  const [newRole, setNewRole] = useState<UserRole>("Accounting Staff");
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Bank Configuration Mode (Fiktif/Sandbox vs Live)
  const [bankMode, setBankMode] = useRtdbState<"fiktif" | "live">(
    "bank_integration_mode",
    "fiktif"
  );
  const [bankAccounts, setBankAccounts] = useRtdbState<BankAccount[]>(
    "bank_accounts",
    BANK_ACCOUNTS
  );
  const [addBankModalOpen, setAddBankModalOpen] = useState(false);
  const [fBankName, setFBankName] = useState("Bank Central Asia (BCA)");
  const [fAccountCode, setFAccountCode] = useState("");
  const [fAccountDetail, setFAccountDetail] = useState("");
  const [fType, setFType] = useState<"Bank" | "Kartu Kredit" | "Kas">("Bank");
  const [fCurrency, setFCurrency] = useState<"IDR" | "USD">("IDR");
  const [fCardName, setFCardName] = useState("");
  const [fCardNumber, setFCardNumber] = useState("");
  const [fCvv, setFCvv] = useState("");
  const [fExpDate, setFExpDate] = useState("");
  const [fInitialBalance, setFInitialBalance] = useState<number>(0);
  const [fPurpose, setFPurpose] = useState("Operasional Bisnis");
  const [showCardSecret, setShowCardSecret] = useState<Record<string, boolean>>({});

  // Edit Bank Account & Balance Modal States
  const [editingAccount, setEditingAccount] = useState<BankAccount | null>(null);
  const [editAccBankLabel, setEditAccBankLabel] = useState("Bank Central Asia (BCA)");
  const [editAccName, setEditAccName] = useState("");
  const [editAccType, setEditAccType] = useState<"Bank" | "Kartu Kredit" | "Kas">("Bank");
  const [editAccCurrency, setEditAccCurrency] = useState<"IDR" | "USD">("IDR");
  const [editAccBalance, setEditAccBalance] = useState<number>(0);
  const [editAccCode, setEditAccCode] = useState("");
  const [editAccPurpose, setEditAccPurpose] = useState("Operasional Bisnis");
  const [editAccCardName, setEditAccCardName] = useState("");
  const [editAccCardNumber, setEditAccCardNumber] = useState("");
  const [editAccExpDate, setEditAccExpDate] = useState("");
  const [editAccCvv, setEditAccCvv] = useState("");

  // RTDB for Approval Rules
  const [approvalRules, setApprovalRules] = useRtdbState<ApprovalRule[]>(
    "approval_rules",
    DEFAULT_APPROVAL_RULES
  );
  const [showAddRuleModal, setShowAddRuleModal] = useState(false);
  const [newRuleName, setNewRuleName] = useState("");
  const [newRuleApprovers, setNewRuleApprovers] = useState("");

  // RTDB for Approval Center (Sales, Purchases, Expenses)
  const [salesDocs, setSalesDocs] = useRtdbState<SalesDoc[]>(
    "sales_docs",
    SALES_DOCS
  );
  const [purchaseDocs, setPurchaseDocs] = useRtdbState<PurchaseDoc[]>(
    "purchase_docs",
    PURCHASE_DOCS
  );
  const [expenses, setExpenses] = useRtdbState<ExpenseItem[]>(
    "expenses",
    EXPENSES
  );

  const [approvalSubTab, setApprovalSubTab] = useState<"queue" | "rules" | "history">("queue");
  const [approvalFilterModule, setApprovalFilterModule] = useState<"semua" | "penjualan" | "pembelian" | "biaya">("semua");
  const [approvalSearchQuery, setApprovalSearchQuery] = useState("");

  // Modals for Approval
  const [approveConfirmItem, setApproveConfirmItem] = useState<{
    id: string;
    docNumber: string;
    module: "Penjualan" | "Pembelian" | "Biaya";
    type: string;
    party: string;
    amount: number;
    date: string;
    dueDate: string;
    triggerReason: string;
  } | null>(null);
  const [approveConfirmNote, setApproveConfirmNote] = useState("");

  const [rejectItem, setRejectItem] = useState<{
    id: string;
    docNumber: string;
    module: "Penjualan" | "Pembelian" | "Biaya";
    type: string;
    party: string;
    amount: number;
  } | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const [showBatchApproveModal, setShowBatchApproveModal] = useState(false);

  // RTDB for Audit Logs
  const [auditLogs, setAuditLogs] = useRtdbState<AuditLogItem[]>("audit_logs", []);
  const [auditSearch, setAuditSearch] = useState("");

  // RTDB for Custom Roles Matrix
  const [rolesMatrix, setRolesMatrix] = useRtdbState(
    "roles_permissions",
    DEFAULT_ROLES_MATRIX
  );

  // Modal Coming Soon for external APIs
  const [comingSoonModal, setComingSoonModal] = useState<{
    open: boolean;
    title: string;
    desc: string;
  }>({
    open: false,
    title: "",
    desc: "",
  });

  // Reset All Data Confirmation States (Wajib Ketik Manual)
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetConfirmationText, setResetConfirmationText] = useState("");
  const [isResetting, setIsResetting] = useState(false);

  // MCP Gateway & System API States
  const [systemApiKey, setSystemApiKey] = useRtdbState<string>(
    "system_api_key",
    ""
  );
  const [mcpTestTool, setMcpTestTool] = useState<string>("get_financial_summary");
  const [mcpTestLoading, setMcpTestLoading] = useState<boolean>(false);
  const [mcpTestResult, setMcpTestResult] = useState<any>(null);
  const [copiedKey, setCopiedKey] = useState<boolean>(false);
  const [copiedConfig, setCopiedConfig] = useState<boolean>(false);

  const handleGenerateApiKey = () => {
    const randomHex = Array.from({ length: 24 }, () =>
      Math.floor(Math.random() * 16).toString(16)
    ).join("");
    const newKey = `ap_agent_${randomHex}`;
    setSystemApiKey(newKey);
    notify("API Key Sistem baru berhasil digenerate dan disimpan ke sistem.");
  };

  const handleCopyKey = () => {
    if (!systemApiKey) {
      notify("Belum ada API Key aktif. Klik Generate API Key Baru terlebih dahulu.");
      return;
    }
    navigator.clipboard.writeText(systemApiKey);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
    notify("API Key berhasil disalin ke clipboard.");
  };

  const handleCopyConfig = () => {
    const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3001";
    const config = JSON.stringify(
      {
        mcpServers: {
          "asia-plastik-finance": {
            url: `${origin}/api/mcp`,
            headers: {
              Authorization: `Bearer ${systemApiKey || "<YOUR_SYSTEM_API_KEY>"}`,
            },
          },
        },
      },
      null,
      2
    );
    navigator.clipboard.writeText(config);
    setCopiedConfig(true);
    setTimeout(() => setCopiedConfig(false), 2000);
    notify("Konfigurasi MCP Server berhasil disalin ke clipboard.");
  };

  const handleTestMcpTool = async (toolName: string) => {
    setMcpTestTool(toolName);
    setMcpTestLoading(true);
    setMcpTestResult(null);
    try {
      const res = await fetch("/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: Date.now(),
          method: "tools/call",
          params: { name: toolName, arguments: {} },
        }),
      });
      const data = await res.json();
      setMcpTestResult(data);
      notify(`Uji tool "${toolName}" sukses (HTTP ${res.status}).`);
    } catch (err: any) {
      setMcpTestResult({ error: err.message || "Gagal menghubungi MCP server" });
      notify("Gagal menghubungi MCP server.");
    } finally {
      setMcpTestLoading(false);
    }
  };

  const canManage = user?.email
    ? user.email.toLowerCase() === BOOTSTRAP_OWNER_EMAIL
    : false;
  const userRole: UserRole =
    authorizedRecord?.role ?? (canManage ? "Owner" : "Finance Manager");
  const canApprove = canApproveTransactions(userRole);

  const handleAddGmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage) {
      notify("Akses Ditolak: Hanya Akun Owner yang berhak mengundang pengguna.");
      return;
    }
    setFormError(null);
    setSaving(true);
    const res = await addAuthorizedUser(newEmail, newName, newRole);
    setSaving(false);
    if (!res.ok) {
      setFormError(res.error ?? "Gagal menambahkan email.");
      return;
    }

    // Also record audit log
    const now = new Date();
    const timeStr = `${now.getDate()} ${now.toLocaleString("id-ID", {
      month: "short",
    })} ${now.getFullYear()} ${now.getHours().toString().padStart(2, "0")}:${now
      .getMinutes()
      .toString()
      .padStart(2, "0")}`;
    setAuditLogs([
      {
        time: timeStr,
        user: authorizedRecord?.email ?? "User",
        action: `Otorisasi akun baru: ${newEmail.trim().toLowerCase()} (${newRole})`,
        module: "Pengaturan Akses",
      },
      ...auditLogs,
    ]);

    notify(
      `Email ${newEmail.trim().toLowerCase()} diotorisasi sebagai ${newRole}.`
    );
    setNewEmail("");
    setNewName("");
  };

  const handleAddApprovalRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleName.trim() || !newRuleApprovers.trim()) return;

    const newRule: ApprovalRule = {
      id: `rule-${Date.now()}`,
      name: newRuleName.trim(),
      approvers: newRuleApprovers.trim(),
      active: true,
    };

    setApprovalRules([...approvalRules, newRule]);
    setShowAddRuleModal(false);
    setNewRuleName("");
    setNewRuleApprovers("");
    notify(`Aturan approval "${newRule.name}" berhasil ditambahkan.`);
  };

  const handleToggleRule = (id: string) => {
    setApprovalRules(
      approvalRules.map((r) => (r.id === id ? { ...r, active: !r.active } : r))
    );
    notify("Status aturan persetujuan diperbarui.");
  };

  const handleDeleteRule = (id: string) => {
    setApprovalRules(approvalRules.filter((r) => r.id !== id));
    notify("Aturan persetujuan dihapus.");
  };

  // Approval Center Calculations
  const pendingSalesList = (Array.isArray(salesDocs) ? salesDocs : [])
    .filter((d) => d.status === "Butuh Persetujuan")
    .map((d) => ({
      id: d.id,
      docNumber: d.number,
      module: "Penjualan" as const,
      type: d.type,
      party: d.customer,
      date: d.date,
      dueDate: d.dueDate || "-",
      amount: d.total,
      triggerReason:
        d.total > 100000000
          ? "Faktur Penjualan > Rp 100 Juta (Plafon Kredit Khusus Butuh Otorisasi)"
          : "Faktur Penjualan Menunggu Persetujuan Manager",
      badgeColor: "bg-blue-50 text-blue-700 border-blue-200",
      raw: d,
    }));

  const pendingPurchasesList = (Array.isArray(purchaseDocs) ? purchaseDocs : [])
    .filter((d) => d.status === "Menunggu Approval")
    .map((d) => ({
      id: d.id,
      docNumber: d.number,
      module: "Pembelian" as const,
      type: d.type,
      party: d.vendor,
      date: d.date,
      dueDate: d.dueDate || "-",
      amount: d.total,
      triggerReason:
        d.total > 50000000
          ? "Pengadaan Bahan Baku > Rp 50 Juta (Wajib Otorisasi Procurement Lead & Manager)"
          : "Purchase Order Baru Menunggu Otorisasi",
      badgeColor: "bg-amber-50 text-amber-700 border-amber-200",
      raw: d,
    }));

  const pendingExpensesList = (Array.isArray(expenses) ? expenses : [])
    .filter((e) => e.status === "Butuh Persetujuan")
    .map((e) => ({
      id: e.id,
      docNumber: e.number,
      module: "Biaya" as const,
      type: e.category,
      party: e.payee,
      date: e.date,
      dueDate: "-",
      amount: e.amount,
      triggerReason:
        e.amount > 5000000
          ? "Klaim Biaya Operasional & Reimbursement > Rp 5 Juta (Wajib Otorisasi Keuangan)"
          : "Pengeluaran Beban Menunggu Verifikasi",
      badgeColor: "bg-purple-50 text-purple-700 border-purple-200",
      raw: e,
    }));

  const allPendingApprovals = [
    ...pendingSalesList,
    ...pendingPurchasesList,
    ...pendingExpensesList,
  ];

  const filteredApprovalQueue = allPendingApprovals.filter((item) => {
    if (approvalFilterModule === "penjualan" && item.module !== "Penjualan") return false;
    if (approvalFilterModule === "pembelian" && item.module !== "Pembelian") return false;
    if (approvalFilterModule === "biaya" && item.module !== "Biaya") return false;
    if (approvalSearchQuery.trim()) {
      const q = approvalSearchQuery.toLowerCase();
      const matchDoc = item.docNumber.toLowerCase().includes(q);
      const matchParty = item.party.toLowerCase().includes(q);
      const matchType = item.type.toLowerCase().includes(q);
      const matchReason = item.triggerReason.toLowerCase().includes(q);
      if (!matchDoc && !matchParty && !matchType && !matchReason) return false;
    }
    return true;
  });

  const totalPendingAmount = allPendingApprovals.reduce((s, i) => s + i.amount, 0);
  const salesPendingAmount = pendingSalesList.reduce((s, i) => s + i.amount, 0);
  const purchasesPendingAmount = pendingPurchasesList.reduce((s, i) => s + i.amount, 0);
  const expensesPendingAmount = pendingExpensesList.reduce((s, i) => s + i.amount, 0);

  const approvalAuditLogs = (Array.isArray(auditLogs) ? auditLogs : []).filter(
    (l) =>
      l.module?.toLowerCase().includes("approval") ||
      l.action?.toLowerCase().includes("approval") ||
      l.action?.toLowerCase().includes("disetujui") ||
      l.action?.toLowerCase().includes("ditolak")
  );

  const handleApproveDocument = (
    item: {
      id: string;
      docNumber: string;
      module: "Penjualan" | "Pembelian" | "Biaya";
      party: string;
      amount: number;
    },
    note?: string
  ) => {
    if (!canApprove) {
      notify("Akses Ditolak: Hanya Finance Manager dan Owner yang berhak menyetujui transaksi.");
      return;
    }

    if (item.module === "Penjualan") {
      setSalesDocs((prev) =>
        (Array.isArray(prev) ? prev : []).map((d) =>
          d.id === item.id ? { ...d, status: "Belum Dibayar" } : d
        )
      );
    } else if (item.module === "Pembelian") {
      setPurchaseDocs((prev) =>
        (Array.isArray(prev) ? prev : []).map((d) =>
          d.id === item.id ? { ...d, status: "Belum Dibayar" } : d
        )
      );
    } else if (item.module === "Biaya") {
      setExpenses((prev) =>
        (Array.isArray(prev) ? prev : []).map((e) =>
          e.id === item.id ? { ...e, status: "Lunas" } : e
        )
      );
    }

    const now = new Date();
    const timeStr = `${now.getDate()} ${now.toLocaleString("id-ID", {
      month: "short",
    })} ${now.getFullYear()} ${now.getHours().toString().padStart(2, "0")}:${now
      .getMinutes()
      .toString()
      .padStart(2, "0")}`;
    const approverName = authorizedRecord?.name || user?.email || "Carlos Susanto";

    setAuditLogs([
      {
        time: timeStr,
        user: approverName,
        action: `APPROVAL DISETUJUI: ${item.docNumber} (${item.party}) senilai ${formatIDR(
          item.amount
        )} disetujui oleh ${userRole}.${note?.trim() ? ` Catatan: ${note.trim()}` : ""}`,
        module: `Approval - ${item.module}`,
      },
      ...auditLogs,
    ]);

    setApproveConfirmItem(null);
    notify(`Dokumen ${item.docNumber} berhasil disetujui.`);
  };

  const handleRejectDocument = (
    item: {
      id: string;
      docNumber: string;
      module: "Penjualan" | "Pembelian" | "Biaya";
      party: string;
      amount: number;
    },
    reason: string
  ) => {
    if (!canApprove) {
      notify("Akses Ditolak: Hanya Finance Manager dan Owner yang berhak menolak transaksi.");
      return;
    }
    if (!reason.trim()) {
      notify("Wajib mengisi alasan penolakan dokumen.");
      return;
    }

    if (item.module === "Penjualan") {
      setSalesDocs((prev) =>
        (Array.isArray(prev) ? prev : []).map((d) =>
          d.id === item.id ? { ...d, status: "Dibatalkan" } : d
        )
      );
    } else if (item.module === "Pembelian") {
      setPurchaseDocs((prev) =>
        (Array.isArray(prev) ? prev : []).map((d) =>
          d.id === item.id ? { ...d, status: "Dibatalkan" } : d
        )
      );
    } else if (item.module === "Biaya") {
      setExpenses((prev) =>
        (Array.isArray(prev) ? prev : []).map((e) =>
          e.id === item.id ? { ...e, status: "Dibatalkan" } : e
        )
      );
    }

    const now = new Date();
    const timeStr = `${now.getDate()} ${now.toLocaleString("id-ID", {
      month: "short",
    })} ${now.getFullYear()} ${now.getHours().toString().padStart(2, "0")}:${now
      .getMinutes()
      .toString()
      .padStart(2, "0")}`;
    const approverName = authorizedRecord?.name || user?.email || "Carlos Susanto";

    setAuditLogs([
      {
        time: timeStr,
        user: approverName,
        action: `APPROVAL DITOLAK: ${item.docNumber} (${item.party}) senilai ${formatIDR(
          item.amount
        )} ditolak oleh ${userRole}. Alasan: ${reason.trim()}`,
        module: `Approval - ${item.module}`,
      },
      ...auditLogs,
    ]);

    setRejectItem(null);
    notify(`Dokumen ${item.docNumber} telah ditolak.`);
  };

  const handleBatchApproveQueue = () => {
    if (!canApprove) {
      notify("Akses Ditolak: Hanya Finance Manager dan Owner yang berhak mengeksekusi approval.");
      return;
    }

    const queue = [...filteredApprovalQueue];
    if (queue.length === 0) return;

    const salesIds = new Set(queue.filter((q) => q.module === "Penjualan").map((q) => q.id));
    const purchaseIds = new Set(queue.filter((q) => q.module === "Pembelian").map((q) => q.id));
    const expenseIds = new Set(queue.filter((q) => q.module === "Biaya").map((q) => q.id));

    if (salesIds.size > 0) {
      setSalesDocs((prev) =>
        (Array.isArray(prev) ? prev : []).map((d) =>
          salesIds.has(d.id) ? { ...d, status: "Belum Dibayar" } : d
        )
      );
    }
    if (purchaseIds.size > 0) {
      setPurchaseDocs((prev) =>
        (Array.isArray(prev) ? prev : []).map((d) =>
          purchaseIds.has(d.id) ? { ...d, status: "Belum Dibayar" } : d
        )
      );
    }
    if (expenseIds.size > 0) {
      setExpenses((prev) =>
        (Array.isArray(prev) ? prev : []).map((e) =>
          expenseIds.has(e.id) ? { ...e, status: "Lunas" } : e
        )
      );
    }

    const now = new Date();
    const timeStr = `${now.getDate()} ${now.toLocaleString("id-ID", {
      month: "short",
    })} ${now.getFullYear()} ${now.getHours().toString().padStart(2, "0")}:${now
      .getMinutes()
      .toString()
      .padStart(2, "0")}`;
    const approverName = authorizedRecord?.name || user?.email || "Carlos Susanto";

    setAuditLogs([
      {
        time: timeStr,
        user: approverName,
        action: `BATCH APPROVAL: ${queue.length} dokumen disetujui sekaligus oleh ${userRole}. Total nilai: ${formatIDR(
          queue.reduce((s, i) => s + i.amount, 0)
        )}`,
        module: "Approval Center",
      },
      ...auditLogs,
    ]);

    setShowBatchApproveModal(false);
    notify(`Berhasil menyetujui ${queue.length} dokumen sekaligus.`);
  };

  // Handlers for Custom Popups
  const handleOpenCreatePopup = () => {
    setEditingPopupId(null);
    setPopTitle("");
    setPopMessage("");
    setPopIconTone("warning");
    setPopTargetPage("all");
    setPopActive(true);
    setPopButtonText("Saya Mengerti");
    setPopBadgeText("Perhatian");
    setShowPopupModal(true);
  };

  const handleOpenEditPopup = (item: CustomPopupItem) => {
    setEditingPopupId(item.id);
    setPopTitle(item.title);
    setPopMessage(item.message);
    setPopIconTone(item.iconTone);
    setPopTargetPage(item.targetPage);
    setPopActive(item.active);
    setPopButtonText(item.buttonText || "Saya Mengerti");
    setPopBadgeText(item.badgeText || "");
    setShowPopupModal(true);
  };

  const handleSavePopup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!popTitle.trim() || !popMessage.trim()) {
      notify("Judul dan isi pesan popup wajib diisi.");
      return;
    }

    const currentList = Array.isArray(customPopups) ? [...customPopups] : [];

    if (editingPopupId) {
      const updated = currentList.map((p) =>
        p.id === editingPopupId
          ? {
              ...p,
              title: popTitle.trim(),
              message: popMessage.trim(),
              iconTone: popIconTone,
              targetPage: popTargetPage,
              active: popActive,
              buttonText: popButtonText.trim() || "Saya Mengerti",
              badgeText: popBadgeText.trim() || undefined,
            }
          : p
      );
      setCustomPopups(updated);
      notify("Konfigurasi popup berhasil diperbarui.");
    } else {
      const newPopup: CustomPopupItem = {
        id: `pop-${Date.now()}`,
        title: popTitle.trim(),
        message: popMessage.trim(),
        iconTone: popIconTone,
        targetPage: popTargetPage,
        active: popActive,
        order: currentList.length + 1,
        buttonText: popButtonText.trim() || "Saya Mengerti",
        badgeText: popBadgeText.trim() || undefined,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setCustomPopups([...currentList, newPopup]);
      notify("Popup baru berhasil ditambahkan.");
    }
    setShowPopupModal(false);
  };

  const handleTogglePopupActive = (id: string) => {
    const currentList = Array.isArray(customPopups) ? [...customPopups] : [];
    const updated = currentList.map((p) =>
      p.id === id ? { ...p, active: !p.active } : p
    );
    setCustomPopups(updated);
    notify("Status aktif popup berhasil diubah.");
  };

  const handleDeletePopup = (id: string, title: string) => {
    confirmAction({
      title: "Hapus Notifikasi Pop-up",
      message: `Hapus konfigurasi popup "${title}"?`,
      confirmText: "Hapus Pop-up",
      cancelText: "Batal",
      isDanger: true,
      onConfirm: () => {
        const currentList = Array.isArray(customPopups) ? [...customPopups] : [];
        const filtered = currentList
          .filter((p) => p.id !== id)
          .map((p, idx) => ({ ...p, order: idx + 1 }));
        setCustomPopups(filtered);
        notify(`Popup "${title}" berhasil dihapus.`);
      },
    });
  };

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
  };

  const handleDrop = (targetIndex: number) => {
    if (draggedIndex === null || draggedIndex === targetIndex) return;
    const currentList = Array.isArray(customPopups) ? [...customPopups] : [];
    const itemToMove = currentList[draggedIndex];
    currentList.splice(draggedIndex, 1);
    currentList.splice(targetIndex, 0, itemToMove);
    const reordered = currentList.map((p, idx) => ({ ...p, order: idx + 1 }));
    setCustomPopups(reordered);
    setDraggedIndex(null);
    notify("Urutan tayang popup berhasil diperbarui.");
  };

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    const currentList = Array.isArray(customPopups) ? [...customPopups] : [];
    const temp = currentList[index - 1];
    currentList[index - 1] = currentList[index];
    currentList[index] = temp;
    const reordered = currentList.map((p, idx) => ({ ...p, order: idx + 1 }));
    setCustomPopups(reordered);
    notify("Urutan popup dinaikkan.");
  };

  const handleMoveDown = (index: number) => {
    const currentList = Array.isArray(customPopups) ? [...customPopups] : [];
    if (index >= currentList.length - 1) return;
    const temp = currentList[index + 1];
    currentList[index + 1] = currentList[index];
    currentList[index] = temp;
    const reordered = currentList.map((p, idx) => ({ ...p, order: idx + 1 }));
    setCustomPopups(reordered);
    notify("Urutan popup diturunkan.");
  };

  const handleTogglePermission = (
    moduleName: string,
    field: "create" | "read" | "update" | "del" | "approve"
  ) => {
    const currentList = rolesMatrix[selectedRole] ?? [];
    const updated = currentList.map((row) => {
      if (row.module === moduleName) {
        return { ...row, [field]: !row[field] };
      }
      return row;
    });
    setRolesMatrix({
      ...rolesMatrix,
      [selectedRole]: updated,
    });
  };

  const handleExportAuditLogs = () => {
    let csv = "data:text/csv;charset=utf-8,Waktu,Pengguna,Aksi,Modul\r\n";
    auditLogs.forEach((l) => {
      csv += `"${l.time}","${l.user}","${l.action.replace(/"/g, '""')}","${l.module}"\r\n`;
    });
    const encodedUri = encodeURI(csv);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `audit_log_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    notify("Audit log berhasil diekspor ke format CSV.");
  };

  const handleCreateFictionalBank = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fBankName.trim() || !fAccountDetail.trim()) return;

    const newAcc: BankAccount = {
      id: `acc-${Date.now()}`,
      code: fAccountCode.trim() || `110${bankAccounts.length + 1}`,
      name: fAccountDetail.trim(),
      bankLabel: fBankName.trim(),
      type: fType,
      currency: fCurrency,
      balanceBank: Number(fInitialBalance) || 0,
      balanceBook: Number(fInitialBalance) || 0,
      unreconciledCount: 0,
      cashlink: bankMode === "live",
      lastSync: "Tersinkronisasi Realtime",
      isFictional: bankMode === "fiktif",
      cardName: fCardName.trim() || fAccountDetail.trim(),
      cardNumber:
        fCardNumber.trim() ||
        `4${Math.floor(100 + Math.random() * 900)} ${Math.floor(
          1000 + Math.random() * 9000
        )} ${Math.floor(1000 + Math.random() * 9000)} ${Math.floor(
          1000 + Math.random() * 9000
        )}`,
      cvv: fCvv.trim() || "888",
      expDate: fExpDate.trim() || "12/28",
      purpose: fPurpose.trim() || "Operasional Bisnis",
    };

    setBankAccounts([...bankAccounts, newAcc]);
    setAddBankModalOpen(false);

    // Record audit log
    const now = new Date();
    const timeStr = `${now.getDate()} ${now.toLocaleString("id-ID", {
      month: "short",
    })} ${now.getFullYear()} ${now.getHours().toString().padStart(2, "0")}:${now
      .getMinutes()
      .toString()
      .padStart(2, "0")}`;
    setAuditLogs([
      {
        time: timeStr,
        user: authorizedRecord?.email ?? "User",
        action: `Tambah Rekening Fiktif: ${newAcc.bankLabel} - ${newAcc.name} (${newAcc.purpose})`,
        module: "Kas & Bank",
      },
      ...auditLogs,
    ]);

    notify(`Rekening/Kartu fiktif "${newAcc.bankLabel}" berhasil didaftarkan.`);
    // Reset form
    setFAccountCode("");
    setFAccountDetail("");
    setFCardName("");
    setFCardNumber("");
    setFCvv("");
    setFExpDate("");
    setFInitialBalance(0);
    setFPurpose("Operasional Bisnis");
  };

  const handleDeleteBankAccount = (id: string, name: string) => {
    confirmAction({
      title: "Hapus Rekening Bank",
      message: `Hapus rekening "${name}" dari sistem?`,
      confirmText: "Hapus Rekening",
      cancelText: "Batal",
      isDanger: true,
      onConfirm: () => {
        setBankAccounts(bankAccounts.filter((a) => a.id !== id));
        notify(`Rekening "${name}" berhasil dihapus.`);
      },
    });
  };

  const handleOpenEditAccount = (acc: BankAccount) => {
    setEditingAccount(acc);
    setEditAccBankLabel(acc.bankLabel || "Bank Central Asia (BCA)");
    setEditAccName(acc.name || "");
    setEditAccType(acc.type || "Bank");
    setEditAccCurrency(acc.currency === "USD" ? "USD" : "IDR");
    setEditAccBalance(acc.balanceBank ?? 0);
    setEditAccCode(acc.code || "");
    setEditAccPurpose(acc.purpose || "Operasional Bisnis");
    setEditAccCardName(acc.cardName || "");
    setEditAccCardNumber(acc.cardNumber || "");
    setEditAccExpDate(acc.expDate || "");
    setEditAccCvv(acc.cvv || "");
  };

  const handleSaveEditAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount || !editAccName.trim()) return;

    const newBalance = Number(editAccBalance) || 0;
    const updated: BankAccount = {
      ...editingAccount,
      bankLabel: editAccBankLabel.trim() || editingAccount.bankLabel,
      name: editAccName.trim(),
      type: editAccType,
      currency: editAccCurrency,
      balanceBank: newBalance,
      balanceBook: newBalance,
      code: editAccCode.trim() || editingAccount.code,
      purpose: editAccPurpose.trim() || undefined,
      cardName: editAccCardName.trim() || undefined,
      cardNumber: editAccCardNumber.trim() || undefined,
      expDate: editAccExpDate.trim() || undefined,
      cvv: editAccCvv.trim() || undefined,
      lastSync: "Update Manual",
    };

    setBankAccounts((prev) =>
      prev.map((a) => (a.id === editingAccount.id ? updated : a))
    );

    setAuditLogs([
      {
        time: "Baru saja",
        user: authorizedRecord?.name || "Carlos Susanto",
        action: `Perbarui Rekening & Saldo: ${updated.name} (${updated.bankLabel}) - Saldo: ${formatIDR(newBalance)}`,
        module: "Pengaturan Kas/Bank",
      },
      ...auditLogs,
    ]);

    setEditingAccount(null);
    notify(`Detail dan saldo rekening "${updated.name}" berhasil diperbarui.`);
  };

  const activeMatrix = rolesMatrix[selectedRole] ?? DEFAULT_ROLES_MATRIX["Owner"] ?? [];

  const filteredLogs = auditLogs.filter(
    (l) =>
      l.action.toLowerCase().includes(auditSearch.toLowerCase()) ||
      l.user.toLowerCase().includes(auditSearch.toLowerCase()) ||
      l.module.toLowerCase().includes(auditSearch.toLowerCase())
  );

  const handleExecuteResetAll = async () => {
    if (!canManage) {
      notify("Akses Ditolak: Hanya Akun Pemilik (Owner) yang berhak mereset seluruh data.");
      return;
    }
    if (resetConfirmationText.trim() !== "RESET ASIA PLASTIK") return;
    setIsResetting(true);
    try {
      const success = await resetAllFinanceData(
        user?.email || "carlossusanto89@gmail.com",
        activeWorkspaceId
      );
      if (success) {
        setBankAccounts([]);
        setApprovalRules([]);
        setSalesDocs([]);
        setPurchaseDocs([]);
        setExpenses([]);
        setAuditLogs([
          {
            time: "Baru saja",
            user: user?.email || "carlossusanto89@gmail.com",
            action: "RESET TOTAL SISTEM: Seluruh data keuangan, vendor, transaksi, dan inventori di-reset ke kondisi kosong",
            module: "Pengaturan & Keamanan",
          },
        ]);
        setShowResetModal(false);
        setResetConfirmationText("");
        notify("Seluruh data finansial berhasil di-reset ke kondisi kosong.");
      } else {
        notify("Gagal mereset data. Periksa izin akses sistem.");
      }
    } catch {
      notify("Terjadi kesalahan teknis saat mereset data.");
    } finally {
      setIsResetting(false);
    }
  };

  const filteredSettingResults = settingSearch.trim()
    ? SETTING_SEARCH_INDEX.filter((item) => {
        const q = settingSearch.toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.keywords.some((k) => k.toLowerCase().includes(q))
        );
      })
    : [];

  return (
    <div>
      <PageHeader
        title="Pengaturan Akses, Keamanan & Integrasi"
        description="Manajemen otorisasi pengguna sistem, konfigurasi rekening fiktif/sandbox, Custom Roles (CRUD), approval berlapis, dan jejak audit real-time."
        actions={
          canManage ? (
            <button
              type="button"
              onClick={() => setShowResetModal(true)}
              className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 hover:border-rose-300 transition-all shadow-xs cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 text-rose-600" />
              <span>Reset Semua Data</span>
            </button>
          ) : null
        }
      />

      {/* Navigation: Responsive Dropdown & Setting Search Bar (NO Horizontal Scroll) */}
      {/* Navigation: Responsive Dropdown, Quick Anchors & Setting Search Bar (Continuous Vertical Scroll) */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs mb-6 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Dropdown Tab Selector */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Sliders className="h-3.5 w-3.5 text-blue-600" />
              <span>Kategori Pengaturan:</span>
            </label>
            <div className="relative">
              <select
                value={tab}
                onChange={(e) => {
                  const target = e.target.value;
                  setTab(target as any);
                  setSettingSearch("");
                  const el = document.getElementById(`sec-${target}`);
                  if (el) {
                    el.scrollIntoView({ behavior: "smooth", block: "start" });
                  }
                }}
                className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/80 py-2.5 pl-4 pr-10 text-sm font-bold text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none transition-all cursor-pointer shadow-2xs"
              >
                <option value="tampilan">A. Tampilan, Font & Visibilitas Dashboard</option>
                <option value="otorisasi">1. Otorisasi Pengguna ({authorizedUsers.length} User)</option>
                <option value="bank-config">2. Mode Bank & Sandbox Fiktif ({bankAccounts.length} Rekening)</option>
                <option value="roles">3. Custom Roles & Matriks Izin</option>
                <option value="approval">4. Pusat Persetujuan / Approval ({allPendingApprovals.length} Tertunda)</option>
                <option value="custom-popups">5. Custom Popup Page Load ({(Array.isArray(customPopups) ? customPopups : []).length} Popup)</option>
                <option value="integrasi">6. Integrasi & MCP Agent ({INTEGRATIONS.length + 1} Layanan)</option>
                <option value="daftar-lainnya">7. Daftar Lainnya (Master Hub & Utilitas)</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3.5 top-3.5 h-4 w-4 text-slate-400" />
            </div>
          </div>

          {/* Global Setting Search Bar */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Search className="h-3.5 w-3.5 text-blue-600" />
              <span>Cari Pengaturan & Fitur:</span>
            </label>
            <div className="relative">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={settingSearch}
                onChange={(e) => setSettingSearch(e.target.value)}
                placeholder="Cari: mcp, api key, reset, sandbox, approval, role, popup, audit..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2.5 pl-10 pr-16 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none transition-all shadow-2xs placeholder:text-slate-400"
              />
              {settingSearch && (
                <button
                  type="button"
                  onClick={() => setSettingSearch("")}
                  className="absolute right-3 top-2.5 text-xs font-semibold text-slate-500 hover:text-slate-800 bg-slate-200/70 rounded px-1.5 py-0.5"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Quick jump anchor badges */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
          <span className="text-[11px] font-bold text-slate-400 mr-1">Lompat langsung:</span>
          {[
            { id: "tampilan", label: "A. Tampilan & Font" },
            { id: "otorisasi", label: "1. Otorisasi" },
            { id: "bank-config", label: "2. Bank & Sandbox" },
            { id: "roles", label: "3. Roles & Izin" },
            { id: "approval", label: "4. Approval" },
            { id: "custom-popups", label: "5. Custom Popup" },
            { id: "integrasi", label: "6. Integrasi MCP" },
            { id: "daftar-lainnya", label: "7. Daftar Lainnya" },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id as any);
                const el = document.getElementById(`sec-${item.id}`);
                if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 transition-colors shadow-2xs cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* SEARCH RESULTS VIEW (Appears when search query is typed) */}
      {settingSearch.trim().length > 0 && (
        <div className="space-y-4 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">Hasil pencarian pengaturan untuk:</span>
              <span className="font-bold text-sm text-blue-600">"{settingSearch}"</span>
              <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-800">
                {filteredSettingResults.length} Pengaturan Ditemukan
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSettingSearch("")}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer"
            >
              <X className="h-3 w-3" />
              <span>Tutup Hasil Cari</span>
            </button>
          </div>

          {filteredSettingResults.length === 0 ? (
            <Card className="p-8 text-center">
              <Search className="h-8 w-8 mx-auto text-slate-300 mb-2" />
              <div className="text-sm font-bold text-slate-800">Pengaturan tidak ditemukan</div>
              <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
                Coba gunakan kata kunci lain seperti <em>mcp, api key, reset, sandbox, approval, role, popup, audit</em> atau pilih langsung kategori dari dropdown di atas.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredSettingResults.map((item) => (
                <div
                  key={item.id}
                  onClick={() => {
                    if (item.isResetAction) {
                      setShowResetModal(true);
                      setSettingSearch("");
                      const el = document.getElementById("sec-danger");
                      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
                    } else {
                      setTab(item.tabTarget);
                      setSettingSearch("");
                      const el = document.getElementById(`sec-${item.tabTarget}`);
                      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
                    }
                  }}
                  className={`group rounded-2xl border p-4 shadow-2xs hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between ${
                    item.isResetAction
                      ? "border-rose-200 bg-rose-50/40 hover:border-rose-400"
                      : "border-slate-200 bg-white hover:border-blue-300"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        item.isResetAction
                          ? "bg-rose-100 text-rose-800"
                          : "bg-slate-100 text-slate-600"
                      }`}>
                        {item.category}
                      </span>
                      <span className={`text-[11px] font-bold group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5 ${
                        item.isResetAction ? "text-rose-600" : "text-blue-600"
                      }`}>
                        <span>{item.isResetAction ? "Buka Modal Reset" : "Lompat ke Bagian"}</span>
                        <ArrowRight className="h-3 w-3" />
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                      {item.title}
                    </h4>
                    <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                  <div className="mt-3 pt-2 border-t border-slate-100 flex flex-wrap gap-1">
                    {item.keywords.slice(0, 4).map((kw) => (
                      <span key={kw} className="text-[10px] text-slate-400">
                        #{kw}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CONTINUOUS VERTICAL SCROLL: ALL SETTINGS SECTIONS STACKED */}
      <div className="space-y-12">

        {/* A. Tampilan & Aksesibilitas Font */}
        <section id="sec-tampilan" className="space-y-4 scroll-mt-6">
          <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white font-bold text-sm shadow-xs">
              A
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Tampilan & Aksesibilitas Font</h2>
              <p className="text-xs text-slate-500">
                Sesuaikan ukuran font antarmuka dan preferensi interaksi sistem
              </p>
            </div>
          </div>

          <Card className="border border-blue-100 bg-white">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Ukuran Huruf Sistem (Font Size)
                </label>
                <p className="text-[11px] text-slate-500 mb-3 leading-relaxed">
                  Perbesar atau perkecil skala huruf seluruh aplikasi untuk kenyamanan membaca laporan dan angka keuangan.
                </p>

                {/* Plus & Minus Stepper Control without limitations */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center border border-slate-200 bg-slate-50/80 rounded-2xl p-1 shadow-2xs">
                    {/* Minus Button */}
                    <button
                      type="button"
                      onClick={() => changeFontSize(-1)}
                      className="h-9 w-9 rounded-xl bg-white hover:bg-slate-100 active:scale-95 text-slate-700 hover:text-slate-900 border border-slate-200/80 flex items-center justify-center transition-all shadow-xs cursor-pointer"
                      title="Perkecil Ukuran Huruf (-1px)"
                    >
                      <Minus className="h-4 w-4 stroke-[2.5]" />
                    </button>

                    {/* Numeric Display */}
                    <div className="px-4 text-center min-w-[76px]">
                      <span className="text-base font-black text-slate-900 num block leading-none">
                        {systemFontSize}px
                      </span>
                      <span className="text-[9.5px] font-semibold text-slate-400 block mt-0.5">
                        {systemFontSize === 16
                          ? "Standar"
                          : systemFontSize < 16
                          ? "Ringkas"
                          : "Diperbesar"}
                      </span>
                    </div>

                    {/* Plus Button */}
                    <button
                      type="button"
                      onClick={() => changeFontSize(1)}
                      className="h-9 w-9 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white flex items-center justify-center transition-all shadow-xs cursor-pointer"
                      title="Perbesar Ukuran Huruf (+1px)"
                    >
                      <Plus className="h-4 w-4 stroke-[2.5]" />
                    </button>
                  </div>

                  {/* Reset Button */}
                  <button
                    type="button"
                    onClick={resetFontSize}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors border border-transparent hover:border-slate-200 cursor-pointer"
                    title="Kembalikan ke ukuran standar 16px"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-slate-400" />
                    <span>Reset (16px)</span>
                  </button>
                </div>
              </div>

              <div className="space-y-3 pt-1 border-t md:border-t-0 md:border-l md:border-slate-100 md:pl-6">
                <Switch
                  checked={autoSyncToast}
                  onChange={(val) => {
                    setAutoSyncToast(val);
                    notify(val ? "Notifikasi status sistem diaktifkan" : "Notifikasi status sistem dimatikan");
                  }}
                  label="Notifikasi Toast Status Sistem"
                  description="Tampilkan konfirmasi saat transaksi atau mutasi berhasil disimpan."
                />

                <Switch
                  checked={strictValidation}
                  onChange={(val) => {
                    setStrictValidation(val);
                    notify(val ? "Validasi ketat input diaktifkan" : "Validasi fleksibel diaktifkan");
                  }}
                  label="Validasi Format Input Dokumen"
                  description="Wajibkan kelengkapan nomor dokumen dan referensi faktur fisik."
                />
              </div>
            </div>
          </Card>

          {/* Card 2: Visibilitas & Preferensi Tampilan Dashboard */}
          <div id="sec-dashboard-config" className="scroll-mt-6">
            <Card className="border border-indigo-100 bg-white shadow-xs overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-4 border-b border-slate-100 gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 shadow-2xs">
                    <LayoutDashboard className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <span>Visibilitas & Preferensi Tampilan Dashboard</span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                        Kustomisasi UI
                      </span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Sembunyikan dashboard dari menu navigasi sidebar atau tentukan sub-tab mana saja yang ditampilkan ke staf
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDashConfig(DEFAULT_DASHBOARD_VISIBILITY);
                      notify("Preferensi visibilitas dashboard dikembalikan ke default.");
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors border border-slate-200 cursor-pointer"
                    title="Kembalikan semua tampilan ke standar"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-slate-400" />
                    <span>Reset Default</span>
                  </button>

                  <Link
                    href="/"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 transition-all shadow-xs"
                  >
                    <span>Buka Dashboard</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              <div className="space-y-6">
                {/* Setting 1: Sidebar Dashboard Item Visibility */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition-all">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">
                          Tampilkan Menu Dashboard di Sidebar Navigasi
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            dashConfig?.showDashboardInSidebar !== false
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {dashConfig?.showDashboardInSidebar !== false ? "Aktif di Sidebar" : "Disembunyikan"}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
                        Jika dinonaktifkan (disembunyikan), menu <strong>Dashboard</strong> tidak akan ditampilkan di bilah navigasi utama sebelah kiri (baik desktop maupun mobile). Staf operasional langsung fokus ke modul transaksi seperti Kas & Bank, Penjualan, atau Pembelian.
                      </p>
                    </div>
                    <div className="shrink-0 pt-1">
                      <Switch
                        checked={dashConfig?.showDashboardInSidebar !== false}
                        onChange={(val) => {
                          setDashConfig((prev) => ({
                            ...(prev || DEFAULT_DASHBOARD_VISIBILITY),
                            showDashboardInSidebar: val,
                          }));
                          notify(
                            val
                              ? "Menu Dashboard sekarang ditampilkan di navigasi sidebar."
                              : "Menu Dashboard telah disembunyikan dari navigasi sidebar."
                          );
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Setting 2: Sub-tab Visibilities */}
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                        Visibilitas Sub-Tab Analisis di Halaman Dashboard
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Pilih tab apa saja yang ditampilkan di bagian atas halaman Dashboard.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {/* Tab 1: Ringkasan */}
                    <div
                      className={`rounded-2xl border p-4 transition-all flex flex-col justify-between ${
                        dashConfig?.showRingkasanTab !== false
                          ? "border-blue-200 bg-blue-50/20"
                          : "border-slate-200 bg-slate-50/50 opacity-70"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                            <Layers className="h-4 w-4 text-blue-600" />
                            <span>Tab Ringkasan</span>
                          </span>
                          <Switch
                            checked={dashConfig?.showRingkasanTab !== false}
                            onChange={(val) => {
                              setDashConfig((prev) => ({
                                ...(prev || DEFAULT_DASHBOARD_VISIBILITY),
                                showRingkasanTab: val,
                              }));
                              notify(
                                val
                                  ? 'Tab "Ringkasan" diaktifkan di dashboard.'
                                  : 'Tab "Ringkasan" disembunyikan dari dashboard.'
                              );
                            }}
                          />
                        </div>
                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          Total saldo kas & bank, health score bisnis, kurva balance overview, rasio keuangan, dan catatan tugas operasional.
                        </p>
                      </div>
                      <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">Status Tab:</span>
                        <span className={`font-bold ${dashConfig?.showRingkasanTab !== false ? "text-blue-600" : "text-slate-400"}`}>
                          {dashConfig?.showRingkasanTab !== false ? "Ditampilkan" : "Disembunyikan"}
                        </span>
                      </div>
                    </div>

                    {/* Tab 2: Performa Bisnis */}
                    <div
                      className={`rounded-2xl border p-4 transition-all flex flex-col justify-between ${
                        dashConfig?.showPerformaTab !== false
                          ? "border-indigo-200 bg-indigo-50/20"
                          : "border-slate-200 bg-slate-50/50 opacity-70"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                            <BarChart3 className="h-4 w-4 text-indigo-600" />
                            <span>Tab Performa bisnis</span>
                          </span>
                          <Switch
                            checked={dashConfig?.showPerformaTab !== false}
                            onChange={(val) => {
                              setDashConfig((prev) => ({
                                ...(prev || DEFAULT_DASHBOARD_VISIBILITY),
                                showPerformaTab: val,
                              }));
                              notify(
                                val
                                  ? 'Tab "Performa bisnis" diaktifkan di dashboard.'
                                  : 'Tab "Performa bisnis" disembunyikan dari dashboard.'
                              );
                            }}
                          />
                        </div>
                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          Grafik arus kas masuk/keluar/bersih bulanan (Mekari style) serta ringkasan tagihan penjualan & pembelian berjalan.
                        </p>
                      </div>
                      <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">Status Tab:</span>
                        <span className={`font-bold ${dashConfig?.showPerformaTab !== false ? "text-indigo-600" : "text-slate-400"}`}>
                          {dashConfig?.showPerformaTab !== false ? "Ditampilkan" : "Disembunyikan"}
                        </span>
                      </div>
                    </div>

                    {/* Tab 3: Looker Studio */}
                    <div
                      className={`rounded-2xl border p-4 transition-all flex flex-col justify-between ${
                        dashConfig?.showLookerTab !== false
                          ? "border-purple-200 bg-purple-50/20"
                          : "border-slate-200 bg-slate-50/50 opacity-70"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                            <Layout className="h-4 w-4 text-purple-600" />
                            <span>Kustom Analisis (Looker)</span>
                          </span>
                          <Switch
                            checked={dashConfig?.showLookerTab !== false}
                            onChange={(val) => {
                              setDashConfig((prev) => ({
                                ...(prev || DEFAULT_DASHBOARD_VISIBILITY),
                                showLookerTab: val,
                              }));
                              notify(
                                val
                                  ? 'Tab "Kustom Analisis (Looker)" diaktifkan.'
                                  : 'Tab "Kustom Analisis (Looker)" disembunyikan.'
                              );
                            }}
                          />
                        </div>
                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          Kanvas analitik interaktif Google Looker Studio dengan kartu metrik dan diagram kustom multi-kolom yang dapat diatur bebas.
                        </p>
                      </div>
                      <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">Status Tab:</span>
                        <span className={`font-bold ${dashConfig?.showLookerTab !== false ? "text-purple-600" : "text-slate-400"}`}>
                          {dashConfig?.showLookerTab !== false ? "Ditampilkan" : "Disembunyikan"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Setting 3: Tombol Tambah Dashboard & Default Tab Selector */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                  {/* Switch: Tombol + Tambah Dashboard */}
                  <div className="rounded-2xl border border-slate-200 p-4 bg-slate-50/40 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">
                        Tombol "+ Tambah dashboard"
                      </span>
                      <span className="text-[11px] text-slate-500 mt-0.5 block max-w-sm">
                        Tampilkan tombol aksi cepat untuk mendesain kartu Looker baru langsung di barisan sub-tab dashboard.
                      </span>
                    </div>
                    <Switch
                      checked={dashConfig?.showAddDashboardBtn !== false}
                      onChange={(val) => {
                        setDashConfig((prev) => ({
                          ...(prev || DEFAULT_DASHBOARD_VISIBILITY),
                          showAddDashboardBtn: val,
                        }));
                        notify(
                          val
                            ? 'Tombol "+ Tambah dashboard" sekarang muncul.'
                            : 'Tombol "+ Tambah dashboard" disembunyikan.'
                        );
                      }}
                    />
                  </div>

                  {/* Select: Default Tab saat Membuka Dashboard */}
                  <div className="rounded-2xl border border-slate-200 p-4 bg-slate-50/40">
                    <label className="text-xs font-bold text-slate-900 block mb-1">
                      Default Tab Saat Membuka Dashboard
                    </label>
                    <p className="text-[11px] text-slate-500 mb-2.5">
                      Tab yang otomatis terbuka pertama kali saat pengguna mengakses menu Dashboard.
                    </p>
                    <select
                      value={dashConfig?.defaultTab || "ringkasan"}
                      onChange={(e) => {
                        const val = e.target.value as "ringkasan" | "performa" | "looker";
                        setDashConfig((prev) => ({
                          ...(prev || DEFAULT_DASHBOARD_VISIBILITY),
                          defaultTab: val,
                        }));
                        notify(`Default tab dashboard disetel ke ${val === "ringkasan" ? "Ringkasan Lengkap" : val === "performa" ? "Performa Bisnis" : "Kustom Analisis Looker"}.`);
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-xs font-bold text-slate-800 focus:border-blue-500 focus:outline-none shadow-2xs cursor-pointer"
                    >
                      <option value="ringkasan">Tab Ringkasan Lengkap (Standar)</option>
                      <option value="performa">Tab Performa Bisnis (Mekari Arus Kas)</option>
                      <option value="looker">Tab Kustom Analisis (Looker Studio)</option>
                    </select>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </section>

        {/* 1. Otorisasi Pengguna */}
        <section id="sec-otorisasi" className="space-y-6 scroll-mt-6">
          <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white font-bold text-sm shadow-xs">
              1
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Otorisasi & Akses Pengguna</h2>
              <p className="text-xs text-slate-500">
                Kelola staf operasional, undang pengguna baru, dan atur peran hak akses sistem
              </p>
            </div>
          </div>
          {!canManage && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-900 shadow-xs flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-sm text-amber-950">
                  Akses Terbatas: Hanya Akun Owner yang Berhak Mengundang & Mengubah Otorisasi
                </h4>
                <p className="mt-1 leading-relaxed text-amber-800">
                  Anda login sebagai <strong>{authorizedRecord?.role ?? "Finance Manager"}</strong>. Sesuai kebijakan tata kelola Asia Plastik, Manager memiliki akses penuh ke operasional aplikasi, namun wewenang menambah/mengundang pengguna (Invite User), mengganti peran, dan menghapus otorisasi secara eksklusif hanya dipegang oleh Pemilik (Owner).
                </p>
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card>
              <div className="mb-3 flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-[#0284C7]" />
                <h3 className="text-base font-semibold text-[#0B192C]">
                  Tambah Akses Pengguna
                </h3>
              </div>
              <p className="text-xs text-[#475E78]">
                Hanya email terdaftar dan aktif di sistem yang dapat membuka aplikasi ini.
              </p>

              <form onSubmit={handleAddGmail} className="mt-4 space-y-3 text-sm">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#334760]">
                    Alamat Email (Gmail / Work Email)
                  </label>
                  <input
                    type="email"
                    required
                    disabled={!canManage}
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="nama@perusahaan.com"
                    className="w-full rounded-lg border border-[#DCE7F5] bg-[#F8FBFF] px-3 py-2 text-sm focus:border-[#0284C7] focus:bg-white focus:outline-none disabled:opacity-60"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#334760]">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    disabled={!canManage}
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Contoh: Rina Hartono"
                    className="w-full rounded-lg border border-[#DCE7F5] bg-[#F8FBFF] px-3 py-2 text-sm focus:border-[#0284C7] focus:bg-white focus:outline-none disabled:opacity-60"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#334760]">
                    Peran (Role)
                  </label>
                  <select
                    disabled={!canManage}
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as UserRole)}
                    className="w-full rounded-lg border border-[#DCE7F5] bg-white px-3 py-2 text-sm disabled:opacity-60"
                  >
                    {ALL_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                {formError && (
                  <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#991B1B]">
                    {formError}
                  </div>
                )}

                <PrimaryButton
                  type="submit"
                  disabled={!canManage || saving}
                  className="w-full justify-center"
                >
                  {saving ? "Menyimpan ke sistem..." : "Otorisasi Pengguna"}
                </PrimaryButton>
              </form>
            </Card>

            <Card padding={false} className="lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE7F5] px-5 py-3.5">
                <div>
                  <h3 className="text-sm font-semibold text-[#0B192C]">
                    Daftar Pengguna Terotorisasi
                  </h3>
                  <div className="mt-0.5 text-[11px] text-[#475E78]">
                    Penyimpanan: Basis Data Sistem
                  </div>
                </div>
                <StatusBadge
                  status={
                    rtdbStatus === "connected"
                      ? "Sistem Terhubung"
                      : rtdbStatus === "permission-denied"
                      ? "Izin Akses Perlu Diperbarui"
                      : "Menghubungkan"
                  }
                />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#DCE7F5] bg-[#EDF4FC] text-xs font-semibold text-[#334760]">
                    <tr>
                      <th className="px-5 py-3">Email & Nama</th>
                      <th className="px-4 py-3">Peran</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF4FC]">
                    {authorizedUsers.map((u) => {
                      const isBootstrap =
                        u.email.toLowerCase() === BOOTSTRAP_OWNER_EMAIL;
                      return (
                        <tr key={u.email} className="hover:bg-[#F8FBFF]">
                          <td className="px-5 py-3.5">
                            <div className="flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <div className="font-semibold text-[#0B192C] truncate">
                                  {u.email}
                                </div>
                                <div className="text-xs text-[#475E78] truncate">
                                  {u.name}
                                  {isBootstrap ? " · Owner Utama" : ""}
                                </div>
                              </div>
                              <Link
                                href={`/pengguna?email=${encodeURIComponent(u.email)}`}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 text-xs font-bold transition shrink-0"
                                title="Buka profil lengkap pengguna ini"
                              >
                                <span>Profil</span>
                                <ArrowUpRight className="h-3 w-3" />
                              </Link>
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <select
                              disabled={!canManage || isBootstrap}
                              value={u.role}
                              onChange={async (e) => {
                                const role = e.target.value as UserRole;
                                const res = await updateAuthorizedUser(u.email, {
                                  role,
                                });
                                if (res.ok) {
                                  notify(`Peran ${u.email} diubah ke ${role}.`);
                                } else {
                                  notify(res.error ?? "Gagal mengubah peran.");
                                }
                              }}
                              className="rounded-md border border-[#DCE7F5] bg-white px-2.5 py-1 text-xs font-medium text-[#0B192C] disabled:bg-[#F8FBFF] disabled:text-[#475E78]"
                            >
                              {ALL_ROLES.map((r) => (
                                <option key={r} value={r}>
                                  {r}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-4 py-3.5">
                            <button
                              type="button"
                              disabled={!canManage || isBootstrap}
                              onClick={async () => {
                                const res = await updateAuthorizedUser(u.email, {
                                  active: !u.active,
                                });
                                if (res.ok) {
                                  notify(
                                    `${u.email} ${
                                      !u.active ? "diaktifkan" : "dinonaktifkan"
                                    }.`
                                  );
                                }
                              }}
                            >
                              <StatusBadge
                                status={u.active ? "Aktif" : "Nonaktif"}
                              />
                            </button>
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            {!isBootstrap && canManage ? (
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await removeAuthorizedUser(u.email);
                                  if (res.ok) {
                                    notify(`Akses ${u.email} dicabut.`);
                                  } else {
                                    notify(res.error ?? "Gagal mencabut akses.");
                                  }
                                }}
                                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[#991B1B] hover:bg-[#FEF2F2]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Hapus</span>
                              </button>
                            ) : (
                              <span className="text-xs text-[#475E78]">
                                Terlindungi
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          {/* Collapsible Terms & Regulations Agreement Tracker */}
          <TermsAgreementStatusCard />

          {rtdbStatus === "permission-denied" && (
            <Card className="border-[#FDE68A] bg-[#FFFBEB]">
              <h3 className="text-sm font-semibold text-[#92400E]">
                Pengaturan izin database sistem perlu diperbarui
              </h3>
              <p className="mt-1 text-xs text-[#92400E]">
                Database sistem menolak akses baca/tulis. Pastikan aturan otorisasi sistem telah disesuaikan.
              </p>
            </Card>
          )}
        </section>

        {/* 2. Mode Bank & Sandbox Fiktif */}
        <section id="sec-bank-config" className="space-y-6 pt-10 border-t-2 border-slate-200/80 scroll-mt-6">
          <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white font-bold text-sm shadow-xs">
              2
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Mode Bank & Saldo Sandbox Fiktif</h2>
              <p className="text-xs text-slate-500">
                Kelola rekening bank virtual, kartu korporat, kartu debit/kredit, dan saldo untuk simulasi
              </p>
            </div>
          </div>
          {/* Card Pemilihan Mode Integrasi Bank */}
          <Card className="border-blue-100 bg-gradient-to-r from-blue-50/40 via-white to-slate-50">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Landmark className="h-5 w-5 text-blue-600" />
                  <h3 className="text-base font-semibold text-slate-900">
                    Mode Konfigurasi Perbankan
                  </h3>
                </div>
                <p className="mt-1 text-xs text-slate-600 max-w-2xl leading-relaxed">
                  Karena integrasi open banking komersial belum terhubung secara live, Anda dapat memilih apakah ingin menggunakan <b>Mode Rekening Fiktif (Sandbox)</b> untuk simulasi operasional & transaksi finansial nyata di dalam workspace.
                </p>
              </div>

              {/* Toggle Switch Mode */}
              <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl shrink-0 border border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setBankMode("fiktif");
                    notify("Mode Sandbox / Rekening Fiktif diaktifkan.");
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    bankMode === "fiktif"
                      ? "bg-white text-blue-600 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                  <span>Mode Fiktif (Sandbox)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setComingSoonModal({
                      open: true,
                      title: "Integrasi API Bank Terhubung (Live)",
                      desc: "Mode Bank Live memerlukan aktivasi Open Banking BI-FAST, BCA Snap, atau Mandiri Cash Management API dengan sertifikat mTLS dan API Key perbankan. Fitur ini sedang dalam antrean sertifikasi (Coming Soon).",
                    });
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    bankMode === "live"
                      ? "bg-white text-blue-600 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Lock className="h-3.5 w-3.5 text-amber-600" />
                  <span>Mode Bank Live (API)</span>
                </button>
              </div>
            </div>

            {/* Banner status mode aktif */}
            <div className="mt-4 flex items-center justify-between border-t border-slate-200/60 pt-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="font-semibold text-slate-700">
                  Status Saat Ini:{" "}
                  <span className="text-emerald-700 font-bold">
                    {bankMode === "fiktif"
                      ? "Rekening Fiktif / Sandbox Aktif"
                      : "Mode Live Terkunci"}
                  </span>
                </span>
              </div>
              <span className="text-slate-500 text-[11px]">
                {bankAccounts.length} Rekening & Kartu Terdaftar
              </span>
            </div>
          </Card>

          {/* Section Rekening & Kartu Fiktif */}
          <div>
            <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Daftar Rekening & Kartu Fiktif (Sandbox)
                </h3>
                <p className="text-xs text-slate-500">
                  Detail nomor rekening, kartu kredit fiktif, CVV, dan peruntukan (purpose) untuk transaksi kas & bank.
                </p>
              </div>
              <PrimaryButton onClick={() => setAddBankModalOpen(true)}>
                <Plus className="h-4 w-4" />
                <span>Tambah Bank / Kartu Fiktif</span>
              </PrimaryButton>
            </div>

            {bankAccounts.length === 0 ? (
              <EmptyState
                title="Belum Ada Rekening Bank / Kartu Fiktif"
                description="Tambahkan rekening fiktif pertama Anda untuk mulai mencatat transaksi kas & bank, rekonsiliasi, dan pembayaran invoice."
                actionLabel="Tambah Rekening Pertama"
                onAction={() => setAddBankModalOpen(true)}
              />
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {bankAccounts.map((acc) => {
                  const showSecret = Boolean(showCardSecret[acc.id]);
                  const isCard = acc.type === "Kartu Kredit" || Boolean(acc.cardNumber);

                  return (
                    <div
                      key={acc.id}
                      className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-blue-100 bg-white p-5 text-slate-800 shadow-2xs transition-all hover:border-blue-300 hover:shadow-md"
                    >
                      {/* Top Header Card */}
                      <div>
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="text-[11px] font-bold tracking-wider uppercase text-blue-600">
                              {acc.bankLabel}
                            </div>
                            <div className="text-sm font-bold text-slate-900 mt-0.5">
                              {acc.name}
                            </div>
                          </div>
                          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-semibold text-blue-700 border border-blue-200/60">
                            {acc.type}
                          </span>
                        </div>

                        {/* Chip Visual & Currency */}
                        <div className="mt-4 flex items-center justify-between">
                          <div className="h-6 w-9 rounded-md bg-gradient-to-tr from-amber-400 to-yellow-200 shadow-2xs border border-amber-400/60 relative">
                            <div className="absolute inset-0.5 border-t border-b border-amber-600/30" />
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono font-bold">
                            {acc.currency}
                          </div>
                        </div>

                        {/* Card Number */}
                        <div className="mt-4 flex items-center justify-between">
                          <div className="font-mono text-sm tracking-widest text-slate-800 font-bold">
                            {showSecret
                              ? acc.cardNumber || "4532 8920 1234 5678"
                              : acc.cardNumber
                              ? `•••• •••• •••• ${acc.cardNumber.slice(-4)}`
                              : "•••• •••• •••• 5678"}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setShowCardSecret((prev) => ({
                                ...prev,
                                [acc.id]: !prev[acc.id],
                              }))
                            }
                            className="text-slate-400 hover:text-blue-600 p-1 transition-colors"
                            title={showSecret ? "Sembunyikan detail" : "Lihat detail"}
                          >
                            {showSecret ? (
                              <EyeOff className="h-3.5 w-3.5" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>

                        {/* Cardholder, Exp Date, CVV */}
                        <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-2.5 text-[10px]">
                          <div>
                            <div className="text-slate-400 font-medium">PEMEGANG</div>
                            <div className="font-bold truncate text-slate-800 uppercase mt-0.5">
                              {acc.cardName || acc.name}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-400 font-medium">EXP</div>
                            <div className="font-bold text-slate-800 mt-0.5 font-mono">
                              {acc.expDate || "12/28"}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-400 font-medium">CVV</div>
                            <div className="font-bold text-slate-800 mt-0.5 font-mono">
                              {showSecret ? acc.cvv || "888" : "•••"}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Bottom Info & Purpose */}
                      <div className="mt-4 pt-3 border-t border-slate-100">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-500 font-medium">Saldo Riil:</span>
                          <span className="font-bold num text-blue-600 text-sm">
                            {formatIDR(acc.balanceBank)}
                          </span>
                        </div>
                        {acc.purpose && (
                          <div className="mt-2 flex items-center justify-between text-[11px]">
                            <span className="text-slate-400">Peruntukan:</span>
                            <span className="rounded-lg bg-blue-50/70 px-2 py-0.5 font-medium text-blue-700 border border-blue-100 truncate max-w-[180px]">
                              {acc.purpose}
                            </span>
                          </div>
                        )}

                        <div className="mt-3 flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                          <span className="text-slate-400 font-mono text-[10px]">
                            Kode: {acc.code}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleOpenEditAccount(acc)}
                              className="text-blue-600 hover:text-blue-700 text-[11px] font-semibold flex items-center gap-1 transition-colors"
                            >
                              <Edit3 className="h-3 w-3" />
                              <span>Ubah Saldo & Detail</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteBankAccount(acc.id, acc.name)}
                              className="text-slate-400 hover:text-rose-600 text-[11px] flex items-center gap-1 font-medium transition-colors"
                            >
                              <Trash2 className="h-3 w-3" />
                              <span>Hapus</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* 3. Custom Roles & Matriks Izin */}
        <section id="sec-roles" className="space-y-6 pt-10 border-t-2 border-slate-200/80 scroll-mt-6">
          <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white font-bold text-sm shadow-xs">
              3
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Custom Roles & Matriks Perizinan</h2>
              <p className="text-xs text-slate-500">
                Konfigurasi hak akses modul dan perizinan Create, Read, Update, Delete untuk tiap peran
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card>
            <div className="mb-3 flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#0284C7]" />
              <h3 className="text-base font-semibold text-[#0B192C]">
                Daftar Peran (Roles)
              </h3>
            </div>
            <div className="space-y-1.5">
              {Object.keys(rolesMatrix).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setSelectedRole(role)}
                  className={`w-full rounded-lg px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                    selectedRole === role
                      ? "bg-[#E6F2FE] font-semibold text-[#0369A1]"
                      : "text-[#334760] hover:bg-[#F4F8FD]"
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
            <div className="mt-4 rounded-lg border border-[#DCE7F5] bg-[#F8FBFF] p-3 text-xs text-[#586E89]">
              Setiap perubahan izin akan tersimpan otomatis ke sistem dan langsung berlaku pada sesi pengguna aktif.
            </div>
          </Card>

          <Card padding={false} className="lg:col-span-2">
            <div className="flex items-center justify-between border-b border-[#DCE7F5] px-5 py-3.5">
              <div>
                <h3 className="text-sm font-semibold text-[#0B192C]">
                  Matriks Hak Akses CRUD: {selectedRole}
                </h3>
              </div>
              <PrimaryButton
                className="px-3 py-1.5 text-xs"
                onClick={() =>
                  notify(`Hak akses peran "${selectedRole}" berhasil disimpan ke sistem.`)
                }
              >
                Simpan Wewenang
              </PrimaryButton>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#DCE7F5] bg-[#EDF4FC] text-xs font-semibold text-[#334760]">
                  <tr>
                    <th className="px-5 py-3">Modul Sistem</th>
                    <th className="px-4 py-3 text-center">Create</th>
                    <th className="px-4 py-3 text-center">Read</th>
                    <th className="px-4 py-3 text-center">Update</th>
                    <th className="px-4 py-3 text-center">Delete</th>
                    <th className="px-4 py-3 text-center">Approve</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF4FC]">
                  {activeMatrix.map((row) => (
                    <tr key={row.module} className="hover:bg-[#F8FBFF]">
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-[#0B192C]">
                          {row.module}
                        </div>
                        {row.note && (
                          <div className="text-[11px] text-[#0369A1]">
                            {row.note}
                          </div>
                        )}
                      </td>
                      {(["create", "read", "update", "del", "approve"] as const).map(
                        (col) => (
                          <td key={col} className="px-4 py-3.5 text-center">
                            <input
                              type="checkbox"
                              checked={!!row[col]}
                              onChange={() => handleTogglePermission(row.module, col)}
                              className="h-4 w-4 rounded accent-[#0284C7] cursor-pointer"
                            />
                          </td>
                        )
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          </div>
        </section>

        {/* 4. Pusat Persetujuan / Approval */}
        <section id="sec-approval" className="space-y-6 pt-10 border-t-2 border-slate-200/80 scroll-mt-6">
          <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white font-bold text-sm shadow-xs">
              4
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Pusat Persetujuan / Approval Transaksi</h2>
              <p className="text-xs text-slate-500">
                Verifikasi transaksi bernilai tinggi, invoice, PO, dan pengeluaran sebelum finalisasi
              </p>
            </div>
          </div>
          {/* Role Access Banner if staff */}
          {!canApprove && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-900 shadow-xs flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-sm text-amber-950">
                  Mode Akses Terbatas Staf: {userRole}
                </h4>
                <p className="mt-1 leading-relaxed text-amber-800">
                  Sesuai kebijakan tata kelola finansial Asia Plastik, peran <strong>{userRole}</strong> hanya berhak membuat dan mengedit draft operasional (CUD tanpa approval). Hak persetujuan dan penolakan transaksi bernilai tinggi secara eksklusif hanya dapat dieksekusi oleh <strong>Finance Manager</strong> dan <strong>Owner</strong>.
                </p>
              </div>
            </div>
          )}

          {/* Sub-tab Pill Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE7F5] pb-3">
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setApprovalSubTab("queue")}
                className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  approvalSubTab === "queue"
                    ? "bg-white text-blue-700 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>Antrean Menunggu Persetujuan</span>
                <span
                  className={`num rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    approvalSubTab === "queue"
                      ? "bg-blue-100 text-blue-800"
                      : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {allPendingApprovals.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setApprovalSubTab("rules")}
                className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  approvalSubTab === "rules"
                    ? "bg-white text-blue-700 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Aturan Approval</span>
                <span
                  className={`num rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    approvalSubTab === "rules"
                      ? "bg-blue-100 text-blue-800"
                      : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {approvalRules.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setApprovalSubTab("history")}
                className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  approvalSubTab === "history"
                    ? "bg-white text-blue-700 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>Riwayat Audit Persetujuan</span>
              </button>
            </div>

            {approvalSubTab === "queue" && canApprove && filteredApprovalQueue.length > 0 && (
              <SecondaryButton
                className="text-xs text-emerald-700 border-emerald-200 bg-emerald-50 hover:bg-emerald-100"
                onClick={() => setShowBatchApproveModal(true)}
              >
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span>Setujui Semua ({filteredApprovalQueue.length})</span>
              </SecondaryButton>
            )}

            {approvalSubTab === "rules" && (
              <PrimaryButton onClick={() => setShowAddRuleModal(true)}>
                <Plus className="h-4 w-4" />
                <span>Tambah Aturan Baru</span>
              </PrimaryButton>
            )}
          </div>

          {/* Sub-tab: Queue */}
          {approvalSubTab === "queue" && (
            <>
              {/* KPI Summary Tiles for Queue */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatTile
                  label="Total Menunggu Persetujuan"
                  value={`${allPendingApprovals.length} Dokumen`}
                  subtext="Otorisasi lintas departemen"
                  tone={allPendingApprovals.length > 0 ? "warning" : "positive"}
                />
                <StatTile
                  label="Nilai Komitmen Tertahan"
                  value={formatIDR(totalPendingAmount)}
                  subtext="Total dana dalam antrean"
                  tone="neutral"
                />
                <StatTile
                  label="Pengadaan / PO Tertahan"
                  value={`${pendingPurchasesList.length} PO / PR`}
                  subtext={formatIDR(purchasesPendingAmount)}
                  tone="neutral"
                />
                <StatTile
                  label="Penjualan & Beban Tertahan"
                  value={`${pendingSalesList.length + pendingExpensesList.length} Dokumen`}
                  subtext={formatIDR(salesPendingAmount + expensesPendingAmount)}
                  tone="neutral"
                />
              </div>

              {/* Filter and Search Bar */}
              <Card padding={false}>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE7F5] p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[#586E89] mr-1 flex items-center gap-1">
                      <Filter className="h-3 w-3" /> Filter Modul:
                    </span>
                    {(
                      [
                        { id: "semua", label: "Semua", count: allPendingApprovals.length },
                        { id: "penjualan", label: "Penjualan", count: pendingSalesList.length },
                        { id: "pembelian", label: "Pembelian", count: pendingPurchasesList.length },
                        { id: "biaya", label: "Biaya & Beban", count: pendingExpensesList.length },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setApprovalFilterModule(f.id)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                          approvalFilterModule === f.id
                            ? "bg-[#0B192C] text-white shadow-2xs"
                            : "bg-[#EDF4FC] text-[#334760] hover:bg-[#DCE7F5]"
                        }`}
                      >
                        <span>{f.label}</span>
                        <span className="text-[10px] opacity-75">({f.count})</span>
                      </button>
                    ))}
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#586E89]" />
                    <input
                      type="text"
                      placeholder="Cari nomor, pihak, alasan..."
                      value={approvalSearchQuery}
                      onChange={(e) => setApprovalSearchQuery(e.target.value)}
                      className="w-full rounded-xl border border-[#DCE7F5] bg-white py-1.5 pl-8 pr-3 text-xs focus:border-[#0284C7] focus:outline-none"
                    />
                  </div>
                </div>

                {filteredApprovalQueue.length === 0 ? (
                  <div className="p-8">
                    <EmptyState
                      title="Antrean Approval Bersih"
                      description="Tidak ada transaksi yang menunggu persetujuan pada filter ini."
                    />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#F8FBFF] border-b border-[#DCE7F5] text-[#586E89] uppercase font-semibold">
                        <tr>
                          <th className="px-5 py-3">Dokumen & Tipe</th>
                          <th className="px-5 py-3">Pihak / Rekanan</th>
                          <th className="px-5 py-3">Tanggal & Tempo</th>
                          <th className="px-5 py-3 text-right">Nilai Transaksi</th>
                          <th className="px-5 py-3">Aturan Pemicu Otorisasi</th>
                          <th className="px-5 py-3 text-center">Status</th>
                          <th className="px-5 py-3 text-right">Aksi Otorisasi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EDF4FC]">
                        {filteredApprovalQueue.map((item) => (
                          <tr
                            key={`${item.module}-${item.id}`}
                            className="hover:bg-[#F8FBFF] transition-colors"
                          >
                            <td className="px-5 py-3.5">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-bold ${item.badgeColor}`}
                                >
                                  {item.module}
                                </span>
                                <div>
                                  <div className="font-bold text-[#0B192C]">
                                    {item.docNumber}
                                  </div>
                                  <div className="text-[11px] text-[#586E89]">
                                    {item.type}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-5 py-3.5 font-medium text-[#0B192C]">
                              {item.party}
                            </td>
                            <td className="px-5 py-3.5 text-[#586E89]">
                              <div>{item.date}</div>
                              {item.dueDate !== "-" && (
                                <div className="text-[10px] text-slate-400">
                                  Tempo: {item.dueDate}
                                </div>
                              )}
                            </td>
                            <td className="num px-5 py-3.5 text-right font-bold text-[#0B192C]">
                              {formatIDR(item.amount)}
                            </td>
                            <td className="px-5 py-3.5 text-[#475E78]">
                              <span className="inline-block max-w-xs leading-snug">
                                {item.triggerReason}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-center">
                              <StatusBadge status="Menunggu Approval" />
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {canApprove ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setApproveConfirmItem(item);
                                        setApproveConfirmNote("");
                                      }}
                                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors shadow-2xs"
                                      title="Setujui Dokumen"
                                    >
                                      <Check className="h-3 w-3" />
                                      <span>Setujui</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setRejectItem(item);
                                        setRejectReason("");
                                      }}
                                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
                                      title="Tolak Dokumen"
                                    >
                                      <X className="h-3 w-3" />
                                      <span>Tolak</span>
                                    </button>
                                  </>
                                ) : (
                                  <span
                                    title="Peran Anda tidak memiliki hak approval (Staff CUD tanpa approve - hanya Manager & Owner)"
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-400 cursor-not-allowed"
                                  >
                                    <Lock className="h-3 w-3" />
                                    <span>Perlu Manager/Owner</span>
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            </>
          )}

          {/* Sub-tab: Rules */}
          {approvalSubTab === "rules" && (
            <Card>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-[#0B192C]">
                    Aturan Persetujuan Transaksi
                  </h3>
                  <p className="text-xs text-[#586E89]">
                    Transaksi di atas ambang batas otomatis berstatus menunggu persetujuan dan dicatat di sistem.
                  </p>
                </div>
                <PrimaryButton onClick={() => setShowAddRuleModal(true)}>
                  <Plus className="h-4 w-4" />
                  <span>Tambah Aturan Baru</span>
                </PrimaryButton>
              </div>

              {approvalRules.length === 0 ? (
                <EmptyState
                  title="Belum Ada Aturan Persetujuan"
                  description="Tambahkan aturan approval untuk mengontrol transaksi bernilai tinggi."
                  actionLabel="Tambah Aturan"
                  onAction={() => setShowAddRuleModal(true)}
                />
              ) : (
                <div className="space-y-3 text-sm">
                  {approvalRules.map((rule) => (
                    <div
                      key={rule.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#DCE7F5] bg-[#F8FBFF] p-4 transition-colors hover:border-[#BAE6FD]"
                    >
                      <div>
                        <div className="font-semibold text-[#0B192C]">{rule.name}</div>
                        <div className="mt-0.5 text-xs text-[#586E89]">
                          {rule.approvers}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => handleToggleRule(rule.id)}
                        >
                          <StatusBadge status={rule.active ? "Aktif" : "Nonaktif"} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRule(rule.id)}
                          className="rounded p-1 text-[#991B1B] hover:bg-[#FEF2F2]"
                          title="Hapus Aturan"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {/* Sub-tab: History */}
          {approvalSubTab === "history" && (
            <Card padding={false}>
              <div className="border-b border-[#DCE7F5] px-5 py-3.5">
                <h3 className="text-sm font-semibold text-[#0B192C]">
                  Histori Jejak Audit Persetujuan & Penolakan
                </h3>
                <p className="text-[11px] text-[#586E89]">
                  Log permanen seluruh otorisasi transaksi yang dilakukan oleh Finance Manager dan Owner
                </p>
              </div>
              {approvalAuditLogs.length === 0 ? (
                <div className="p-8">
                  <EmptyState
                    title="Belum Ada Riwayat Persetujuan"
                    description="Seluruh aksi persetujuan atau penolakan transaksi akan otomatis terekam di sini."
                  />
                </div>
              ) : (
                <div className="divide-y divide-[#EDF4FC]">
                  {approvalAuditLogs.map((log, i) => (
                    <div
                      key={i}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-xs hover:bg-[#F8FBFF]"
                    >
                      <div className="space-y-0.5">
                        <div className="font-medium text-[#0B192C] leading-relaxed">
                          {log.action}
                        </div>
                        <div className="text-[11px] text-[#586E89]">
                          Oleh <strong>{log.user}</strong> · Modul {log.module}
                        </div>
                      </div>
                      <div className="num text-[11px] font-semibold text-slate-500 whitespace-nowrap">
                        {log.time}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}
        </section>

      {/* 5. Custom Popup Page Load */}
      <section id="sec-custom-popups" className="space-y-6 pt-10 border-t-2 border-slate-200/80 scroll-mt-6">
        <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white font-bold text-sm shadow-xs">
            5
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Konfigurasi Custom Popup Page Load</h2>
            <p className="text-xs text-slate-500">
              Atur popup pengumuman atau pengingat yang muncul saat halaman dibuka
            </p>
          </div>
        </div>

        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  Konfigurasi Custom Popup Page Load
                </h3>
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-blue-700 border border-blue-200">
                  {customPopups.filter((p) => p.active).length} Aktif
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Tampilkan pengumuman atau pengingat saat pengguna membuka halaman tertentu.
              </p>
            </div>

            <PrimaryButton onClick={handleOpenCreatePopup} className="text-xs">
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah Popup Baru</span>
            </PrimaryButton>
          </div>

          {/* Instruction Banner */}
          <div className="mt-4 rounded-2xl border border-blue-100 bg-blue-50/50 p-4 text-xs text-slate-700 space-y-1.5">
            <div className="font-bold text-blue-900 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-blue-600" />
              Fitur Urutan Tayang (Drag & Drop) & Multi-Popup
            </div>
            <p className="text-[11px] leading-relaxed text-slate-600">
              1. <strong>Drag & Drop</strong>: Klik dan tahan pegangan <span className="font-mono bg-white px-1 py-0.5 rounded border border-slate-200 text-slate-700">⠿</span> untuk menggeser dan mengatur urutan tayang popup.<br />
              2. <strong>Multi-Popup</strong>: Jika suatu halaman memiliki lebih dari 1 popup aktif, sistem akan menampilkannya secara bertahap menggunakan tombol <em>Lanjut</em> hingga selesai.<br />
              3. <strong>Uji Langsung</strong>: Klik tombol <em>Uji Popup</em> pada baris untuk melihat pratinjau tampilan popup di layar.
            </p>
          </div>

          {/* List of Popups with Drag and Drop */}
          <div className="mt-5 space-y-3">
            {customPopups.length === 0 ? (
              <EmptyState
                title="Belum Ada Custom Popup"
                description="Tambahkan pesan popup untuk memperingatkan pengguna saat membuka halaman tertentu."
                actionLabel="Tambah Popup Pertama"
                onAction={handleOpenCreatePopup}
              />
            ) : (
              customPopups
                .slice()
                .sort((a, b) => (a.order || 0) - (b.order || 0))
                .map((p, index) => {
                  const isDragging = draggedIndex === index;

                  const toneMap: Record<
                    PopupIconTone,
                    { label: string; icon: any; color: string; bg: string; border: string }
                  > = {
                    warning: {
                      label: "Peringatan",
                      icon: AlertTriangle,
                      color: "text-amber-700",
                      bg: "bg-amber-50",
                      border: "border-amber-200",
                    },
                    danger: {
                      label: "Bahaya / Urgent",
                      icon: AlertOctagon,
                      color: "text-rose-700",
                      bg: "bg-rose-50",
                      border: "border-rose-200",
                    },
                    info: {
                      label: "Informasi",
                      icon: Info,
                      color: "text-sky-700",
                      bg: "bg-sky-50",
                      border: "border-sky-200",
                    },
                    success: {
                      label: "Sukses",
                      icon: CheckCircle2,
                      color: "text-emerald-700",
                      bg: "bg-emerald-50",
                      border: "border-emerald-200",
                    },
                    announcement: {
                      label: "Pengumuman",
                      icon: Megaphone,
                      color: "text-purple-700",
                      bg: "bg-purple-50",
                      border: "border-purple-200",
                    },
                  };

                  const tone = toneMap[p.iconTone || "info"] || toneMap.info;
                  const IconComp = tone.icon;

                  const pageLabelMap: Record<string, string> = {
                    all: "Semua Halaman (Global)",
                    "/": "Dashboard / Overview",
                    "/kas-bank": "Kas & Bank",
                    "/rekonsiliasi": "Rekonsiliasi Bank",
                    "/biaya-anggaran": "Biaya & Anggaran",
                    "/penjualan": "Penjualan & Faktur",
                    "/pembelian": "Pembelian & Tagihan",
                    "/inventori-produksi": "Inventori & Gudang",
                    "/akuntansi": "Akuntansi & Jurnal",
                    "/perpajakan": "Pajak & Coretax",
                    "/laporan": "Laporan Keuangan",
                    "/pengaturan": "Pengaturan Sistem",
                    "/dokumentasi": "Dokumentasi & Panduan",
                  };

                  return (
                    <div
                      key={p.id}
                      draggable
                      onDragStart={() => handleDragStart(index)}
                      onDragOver={(e) => handleDragOver(e, index)}
                      onDrop={() => handleDrop(index)}
                      className={`group relative flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border p-4 transition-all ${
                        isDragging
                          ? "opacity-50 border-blue-500 bg-blue-50/40 shadow-inner"
                          : p.active
                          ? "border-slate-200 bg-white hover:border-blue-300 hover:shadow-xs"
                          : "border-slate-200 bg-slate-50/60 opacity-70"
                      }`}
                    >
                      {/* Drag Handle & Info */}
                      <div className="flex items-start gap-3.5 flex-1 min-w-0">
                        {/* Drag handle */}
                        <div
                          className="flex items-center cursor-grab active:cursor-grabbing text-slate-400 hover:text-blue-600 transition-colors p-1"
                          title="Tahan dan geser untuk mengubah urutan tayang"
                        >
                          <GripVertical className="h-5 w-5" />
                        </div>

                        {/* Order Badge */}
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-xs font-bold font-mono text-slate-700">
                          #{index + 1}
                        </div>

                        {/* Icon Tone Avatar */}
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${tone.bg} ${tone.border} ${tone.color}`}
                        >
                          <IconComp className="h-5 w-5" />
                        </div>

                        {/* Details */}
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-sm font-bold text-slate-900 truncate">
                              {p.title}
                            </h4>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${tone.bg} ${tone.border} ${tone.color}`}
                            >
                              {tone.label}
                            </span>
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                              {pageLabelMap[p.targetPage] || p.targetPage}
                            </span>
                            {p.badgeText && (
                              <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700 border border-blue-200">
                                {p.badgeText}
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-slate-600 line-clamp-2">
                            {p.message}
                          </p>

                          <div className="text-[10px] text-slate-400 flex items-center gap-2 pt-0.5">
                            <span>Tombol: &ldquo;{p.buttonText || "Saya Mengerti"}&rdquo;</span>
                            <span>•</span>
                            <span>Status: <strong className={p.active ? "text-emerald-600 font-bold" : "text-slate-400"}>{p.active ? "Aktif" : "Nonaktif"}</strong></span>
                          </div>
                        </div>
                      </div>

                      {/* Actions & Reorder controls */}
                      <div className="flex items-center justify-end gap-1.5 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                        {/* Test / Preview Button */}
                        <button
                          type="button"
                          onClick={() => previewPopup(p)}
                          className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 transition-colors shadow-2xs cursor-pointer"
                          title="Uji tampilan popup di layar"
                        >
                          <Eye className="h-3.5 w-3.5 text-blue-600" />
                          <span>Uji Popup</span>
                        </button>

                        {/* Toggle Active */}
                        <button
                          type="button"
                          onClick={() => handleTogglePopupActive(p.id)}
                          className={`rounded-xl px-2.5 py-1.5 text-[11px] font-bold border transition-colors cursor-pointer ${
                            p.active
                              ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                              : "bg-slate-100 border-slate-200 text-slate-500 hover:bg-slate-200"
                          }`}
                        >
                          {p.active ? "Aktif" : "Nonaktif"}
                        </button>

                        {/* Move Up / Down Buttons */}
                        <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl overflow-hidden">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => handleMoveUp(index)}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
                            title="Pindahkan Urutan Naik"
                          >
                            <ChevronUp className="h-3.5 w-3.5" />
                          </button>
                          <div className="w-[1px] h-4 bg-slate-200" />
                          <button
                            type="button"
                            disabled={index === customPopups.length - 1}
                            onClick={() => handleMoveDown(index)}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
                            title="Pindahkan Urutan Turun"
                          >
                            <ChevronDown className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {/* Edit Button */}
                        <button
                          type="button"
                          onClick={() => handleOpenEditPopup(p)}
                          className="rounded-xl border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-blue-600 transition-colors cursor-pointer"
                          title="Edit Popup"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>

                        {/* Delete Button */}
                        <button
                          type="button"
                          onClick={() => handleDeletePopup(p.id, p.title)}
                          className="rounded-xl border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Hapus Popup"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        </Card>
      </section>

      {/* 7. Integrasi & MCP Agent */}
      <section id="sec-integrasi" className="space-y-6 pt-10 border-t-2 border-slate-200/80 scroll-mt-6">
        <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white font-bold text-sm shadow-xs">
            7
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Integrasi Eksternal & MCP Agent Gateway</h2>
            <p className="text-xs text-slate-500">
              Hubungkan sistem dengan MCP AI Agent, WhatsApp Notifier, Coretax DJP, dan Bank API
            </p>
          </div>
        </div>

        <div className="space-y-6">
          {/* MCP Agent & System API Gateway Card */}
          <Card className="border border-blue-100 bg-white shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-200">
                  <Bot className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Model Context Protocol (MCP) Gateway API
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Koneksikan AI coding agent langsung ke sistem keuangan Asia Plastik
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleGenerateApiKey}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
                >
                  Generate API Key Baru
                </button>
              </div>
            </div>

            {/* Key & Connection Details */}
            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className="lg:col-span-2 space-y-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <KeyRound className="h-3.5 w-3.5 text-blue-600" />
                      Active Key (Bearer Token)
                    </label>
                    <span className="text-[11px] text-slate-400">Endpoint: /api/mcp</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 font-mono text-xs bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800 select-all overflow-x-auto">
                      {systemApiKey || "Belum dikonfigurasi (klik Generate API Key Baru)"}
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyKey}
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
                    >
                      {copiedKey ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-blue-600" />
                          <span className="text-blue-600 font-bold">Disalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 text-slate-400" />
                          <span>Salin</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Collapsible Client Configuration JSON */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setShowMcpConfig(!showMcpConfig)}
                    className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors cursor-pointer"
                  >
                    <span>{showMcpConfig ? "Sembunyikan Konfigurasi Client" : "Tampilkan Konfigurasi Client (JSON)"}</span>
                    {showMcpConfig ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  </button>

                  {showMcpConfig && (
                    <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50/40 p-4 font-mono text-xs text-slate-800 space-y-2">
                      <div className="flex items-center justify-between text-slate-500 text-[11px] pb-2 border-b border-blue-200">
                        <span className="font-sans font-semibold">Format Konfigurasi (Claude / Cursor):</span>
                        <button
                          type="button"
                          onClick={handleCopyConfig}
                          className="text-blue-600 hover:underline flex items-center gap-1 cursor-pointer font-sans"
                        >
                          <Copy className="h-3 w-3" />
                          <span>{copiedConfig ? "Tersalin!" : "Salin JSON"}</span>
                        </button>
                      </div>
                      <pre className="text-[11px] text-slate-700 overflow-x-auto leading-relaxed pt-1">
{`{
  "mcpServers": {
    "asia-plastik-finance": {
      "url": "https://finance-blond-psi.vercel.app/api/mcp",
      "headers": {
        "Authorization": "Bearer ${systemApiKey || "<YOUR_SYSTEM_API_KEY>"}"
      }
    }
  }
}`}
                      </pre>
                    </div>
                  )}
                </div>
              </div>

              {/* Tool Capabilities Card */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Cpu className="h-3.5 w-3.5 text-blue-600" />
                    Tools Terdaftar di Endpoint
                  </h4>
                  <ul className="mt-3 space-y-2 text-xs text-slate-600">
                    <li className="flex items-center justify-between font-mono text-[11px]">
                      <span>get_financial_summary</span>
                      <span className="text-[10px] text-slate-400 font-sans">Ringkasan</span>
                    </li>
                    <li className="flex items-center justify-between font-mono text-[11px]">
                      <span>list_bank_accounts</span>
                      <span className="text-[10px] text-slate-400 font-sans">Rekening</span>
                    </li>
                    <li className="flex items-center justify-between font-mono text-[11px]">
                      <span>transfer_funds</span>
                      <span className="text-[10px] text-slate-400 font-sans">Mutasi</span>
                    </li>
                    <li className="flex items-center justify-between font-mono text-[11px]">
                      <span>list_sales_invoices</span>
                      <span className="text-[10px] text-slate-400 font-sans">Piutang</span>
                    </li>
                    <li className="flex items-center justify-between font-mono text-[11px]">
                      <span>create_sales_invoice</span>
                      <span className="text-[10px] text-slate-400 font-sans">Faktur</span>
                    </li>
                    <li className="flex items-center justify-between font-mono text-[11px]">
                      <span>list_purchase_orders</span>
                      <span className="text-[10px] text-slate-400 font-sans">PO</span>
                    </li>
                    <li className="flex items-center justify-between font-mono text-[11px]">
                      <span>create_purchase_order</span>
                      <span className="text-[10px] text-slate-400 font-sans">Order</span>
                    </li>
                    <li className="flex items-center justify-between font-mono text-[11px]">
                      <span>list_expenses</span>
                      <span className="text-[10px] text-slate-400 font-sans">Beban</span>
                    </li>
                    <li className="flex items-center justify-between font-mono text-[11px]">
                      <span>create_expense</span>
                      <span className="text-[10px] text-slate-400 font-sans">Biaya</span>
                    </li>
                    <li className="flex items-center justify-between font-mono text-[11px]">
                      <span>get_inventory_stock</span>
                      <span className="text-[10px] text-slate-400 font-sans">Gudang</span>
                    </li>
                    <li className="flex items-center justify-between font-mono text-[11px]">
                      <span>get_audit_trail</span>
                      <span className="text-[10px] text-slate-400 font-sans">Audit</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Collapsible Live MCP Test Runner */}
            <div className="mt-5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowMcpTestRunner(!showMcpTestRunner)}
                className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors cursor-pointer"
              >
                <span>{showMcpTestRunner ? "Tutup Uji Tool MCP" : "Uji Tool MCP"}</span>
                {showMcpTestRunner ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </button>

              {showMcpTestRunner && (
                <div className="mt-3 rounded-xl border border-blue-200 bg-white p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      Uji Pemanggilan Tool MCP (JSON-RPC 2.0)
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        { id: "get_financial_summary", label: "Ringkasan Finansial" },
                        { id: "get_inventory_stock", label: "Stok Gudang" },
                        { id: "list_bank_accounts", label: "Rekening Bank" },
                        { id: "list_sales_invoices", label: "Faktur Piutang" },
                        { id: "get_audit_trail", label: "Jejak Audit" },
                      ].map((btn) => (
                        <button
                          key={btn.id}
                          type="button"
                          disabled={mcpTestLoading}
                          onClick={() => handleTestMcpTool(btn.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                            mcpTestTool === btn.id
                              ? "bg-blue-600 border-blue-600 text-white shadow-xs"
                              : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          {btn.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {mcpTestLoading ? (
                    <div className="rounded-xl bg-blue-50/50 border border-blue-200 p-4 text-xs font-mono text-blue-600 flex items-center gap-2">
                      <span className="animate-spin">⚙️</span>
                      <span>Menjalankan permintaan tool ke /api/mcp...</span>
                    </div>
                  ) : mcpTestResult ? (
                    <div className="rounded-xl bg-blue-50/30 border border-blue-200 p-4 text-[11px] font-mono text-slate-800 space-y-2 overflow-x-auto max-h-72">
                      <div className="flex items-center justify-between text-slate-500 text-[10px] pb-1 border-b border-blue-200">
                        <span>Hasil Tool: {mcpTestTool}</span>
                        <span className="text-blue-600 font-bold">200 OK</span>
                      </div>
                      <pre className="text-slate-800 leading-relaxed">
                        {JSON.stringify(mcpTestResult, null, 2)}
                      </pre>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-4 text-center text-xs text-slate-500">
                      Pilih salah satu tombol tool di atas untuk melihat data respons riil dari endpoint.
                    </div>
                  )}
                </div>
              )}
            </div>
          </Card>

          <div className="rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] p-4 text-xs text-[#0C4A6E] flex items-start gap-3">
            <Lock className="h-4 w-4 shrink-0 text-[#0284C7] mt-0.5" />
            <div>
              <span className="font-semibold text-[#0369A1]">Integrasi API Pihak Ketiga Terkunci (Coming Soon):</span>
              <p className="mt-1 leading-relaxed">
                Seluruh fitur sinkronisasi langsung dengan perbankan, DJP e-Faktur/Coretax, dan omnichannel luar sedang dalam tahap sertifikasi keamanan. Semua modul saat ini berjalan optimal menggunakan database terenkripsi sistem.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {INTEGRATIONS.map((intg) => (
              <Card
                key={intg.name}
                className="flex items-center justify-between cursor-pointer transition-shadow hover:shadow-md"
                onClick={() =>
                  setComingSoonModal({
                    open: true,
                    title: intg.name,
                    desc: `Integrasi live API dengan ${intg.name} (${intg.category}) sedang dikunci untuk sertifikasi keamanan tahap akhir.`,
                  })
                }
              >
                <div>
                  <div className="text-sm font-semibold text-[#0B192C]">
                    {intg.name}
                  </div>
                  <div className="mt-0.5 text-xs text-[#586E89]">
                    {intg.category} · Status: API Terkunci
                  </div>
                </div>
                <StatusBadge status="Coming Soon" />
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <div className="mb-3 flex items-center gap-2">
                <Webhook className="h-4 w-4 text-[#0284C7]" />
                <h3 className="text-base font-semibold text-[#0B192C]">
                  Open API & Event Webhook
                </h3>
              </div>
              <p className="text-xs text-[#586E89]">
                Konektor REST API & webhook untuk menghubungkan ERP internal atau toko e-commerce kustom.
              </p>
              <div className="mt-4 rounded-lg border border-[#DCE7F5] bg-[#F8FBFF] p-3 text-xs">
                <div className="text-[#586E89]">Mode Sandbox Testing:</div>
                <div className="num mt-1 font-semibold text-[#0369A1]">
                  https://api.asiaplasticfinance.com/v1/sandbox/webhook
                </div>
              </div>
              <div className="mt-3 flex gap-2">
                <SecondaryButton
                  className="px-3 py-1.5 text-xs"
                  onClick={() => {
                    const now = new Date();
                    const timeStr = `${now.getDate()} ${now.toLocaleString("id-ID", {
                      month: "short",
                    })} ${now.getFullYear()} ${now.getHours().toString().padStart(2, "0")}:${now
                      .getMinutes()
                      .toString()
                      .padStart(2, "0")}`;
                    setAuditLogs([
                      {
                        time: timeStr,
                        user: authorizedRecord?.email ?? "Tester",
                        action: "Simulasi Uji Webhook Sandbox (HTTP 200 OK)",
                        module: "Integrasi API",
                      },
                      ...auditLogs,
                    ]);
                    notify("Uji payload webhook sandbox berhasil: HTTP 200 OK (terekam di audit log).");
                  }}
                >
                  Uji Event Webhook (Sandbox)
                </SecondaryButton>
                <SecondaryButton
                  className="px-3 py-1.5 text-xs"
                  onClick={() =>
                    setComingSoonModal({
                      open: true,
                      title: "Kredensial Produksi API Webhook",
                      desc: "Pembuatan token live secret API produksi memerlukan otorisasi multi-faktor dan sedang dalam persiapan rilis.",
                    })
                  }
                >
                  Token Produksi (Coming Soon)
                </SecondaryButton>
              </div>
            </Card>

            <Card>
              <div className="mb-3 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#0284C7]" />
                <h3 className="text-base font-semibold text-[#0B192C]">
                  Keamanan Cloud & Akses Mobile
                </h3>
              </div>
              <ul className="space-y-2 text-xs text-[#334760]">
                <li className="flex items-center justify-between">
                  <span>Sertifikasi Keamanan & Mutu</span>
                  <span className="font-semibold text-[#0B192C]">
                    ISO 27001 & ISO 9001:2015
                  </span>
                </li>
                <li className="flex items-center justify-between">
                  <span>Enkripsi Data Realtime</span>
                  <span className="num font-semibold text-[#0B192C]">
                    AES-256 & SSL 2048-bit (Enkripsi Sistem)
                  </span>
                </li>
                <li className="flex items-center justify-between">
                  <span>Registrasi Resmi</span>
                  <span className="font-semibold text-[#0B192C]">
                    Komdigi & DJP Compliance Ready
                  </span>
                </li>
                <li className="flex items-center justify-between pt-1">
                  <span className="flex items-center gap-1.5">
                    <Smartphone className="h-3.5 w-3.5 text-[#0284C7]" />
                    Aplikasi Mobile (Android & iOS)
                  </span>
                  <StatusBadge status="Coming Soon" />
                </li>
              </ul>
            </Card>
          </div>
        </div>
      </section>

      {/* SECTION 8: Daftar Lainnya (Mekari Jurnal Style Master Hub) */}
      <section id="sec-daftar-lainnya" className="space-y-6 pt-10 border-t-2 border-slate-200/80 scroll-mt-6">
        <div>
          <h2 className="text-base font-bold text-slate-900">Daftar Lainnya</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Pusat konfigurasi master data, klasifikasi tag, syarat pembayaran, penutupan periode akuntansi, dan utilitas persediaan.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs">
          {/* Left Column */}
          <div className="space-y-6 divide-y divide-slate-100">
            <div className="group cursor-pointer">
              <Link href="/pengaturan#sec-roles" className="text-sm font-bold text-blue-600 hover:text-blue-800 transition-colors flex items-center justify-between">
                <span>Kategori Tag</span>
                <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity text-blue-600" />
              </Link>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Menampilkan kategori yang berisi tag untuk pengelompokan divisi pabrik, proyek pesanan, dan armada distribusi.
              </p>
            </div>

            <div className="pt-5 group cursor-pointer">
              <Link href="/penjualan" className="text-sm font-bold text-blue-600 hover:text-blue-800 transition-colors flex items-center justify-between">
                <span>Daftar Transaksi</span>
                <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity text-blue-600" />
              </Link>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Daftar dari seluruh transaksi aktif dan historis di penjualan, pembelian, kas/bank, dan jurnal umum.
              </p>
            </div>

            <div className="pt-5 group cursor-pointer">
              <Link href="/inventori-produksi" className="text-sm font-bold text-blue-600 hover:text-blue-800 transition-colors flex items-center justify-between">
                <span>Kategori produk</span>
                <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity text-blue-600" />
              </Link>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Berisi daftar kategori produk Anda: Biji Plastik, Kantong Roll HDPE, Lembaran PP, Masterbatch, dan Mesin Pabrik.
              </p>
            </div>

            <div className="pt-5 group cursor-pointer">
              <Link href="/kas-bank" className="text-sm font-bold text-blue-600 hover:text-blue-800 transition-colors flex items-center justify-between">
                <span>Cara Pembayaran</span>
                <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity text-blue-600" />
              </Link>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Menampilkan cara pembayaran yang Anda pakai atau dipakai oleh Supplier Anda: Transfer Bank BCA, Mandiri, Giro, dan Tunai Kas.
              </p>
            </div>

            <div className="pt-5 group cursor-pointer">
              <div
                onClick={() => notify("Satuan produk terdaftar: Pcs, Roll, Kg, Ton, Meter, Lembar, Unit.")}
                className="text-sm font-bold text-blue-600 hover:text-blue-800 transition-colors flex items-center justify-between"
              >
                <span>Unit / Satuan</span>
                <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity text-blue-600" />
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Berisi daftar satuan (unit) produk Anda: Pcs, Kg, Ton, Roll, Meter, Pack.
              </p>
            </div>

            {authorizedRecord?.role === "Owner" && (
              <div className="pt-5 group cursor-pointer">
                <Link href="/log-aktivitas" className="text-sm font-bold text-blue-600 hover:text-blue-800 transition-colors flex items-center justify-between">
                  <span>Log Aktivitas Sistem</span>
                  <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity text-blue-600" />
                </Link>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Pantau seluruh riwayat kunjungan, CRUD, unduh/impor database, dan aktivitas pengguna (Khusus Owner).
                </p>
              </div>
            )}

            <div className="pt-5 group cursor-pointer">
              <div
                onClick={() => notify("Nilai persediaan (COGS FIFO) sudah dihitung ulang sesuai stok gudang.")}
                className="text-sm font-bold text-blue-600 hover:text-blue-800 transition-colors flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <span>Penghitungan ulang nilai persediaan</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white">Baru</span>
                </div>
                <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity text-blue-600" />
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Menampilkan status dan log penghitungan nilai persediaan yang disebabkan oleh perubahan data transaksi atau penerimaan bahan baku.
              </p>
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-6 divide-y divide-slate-100">
            <div className="group cursor-pointer">
              <div
                onClick={() => notify("Jadwal transaksi berulang: Sewa Gudang (Bulanan), Gaji Karyawan (Tgl 25), Beban Listrik PLN (Tgl 10).")}
                className="text-sm font-bold text-blue-600 hover:text-blue-800 transition-colors flex items-center justify-between"
              >
                <span>Daftar Jadwal Berulang</span>
                <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity text-blue-600" />
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Daftar pengaturan jadwal untuk transaksi berulang otomatis (recurring expenses & depreciation).
              </p>
            </div>

            <div className="pt-5 group cursor-pointer">
              <Link href="/akuntansi#sec-tutup-buku" className="text-sm font-bold text-blue-600 hover:text-blue-800 transition-colors flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span>Daftar Kunci Periode & Tutup Buku</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white">Baru</span>
                </div>
                <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity text-blue-600" />
              </Link>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Menampilkan daftar periode yang dikunci dan buku yang sudah ditutup dalam satu tabel akuntansi terpadu.
              </p>
            </div>

            <div className="pt-5 group cursor-pointer">
              <div
                onClick={() => notify("Semua dokumen lampiran faktur pajak, kwitansi, dan resi ekspedisi tersimpan aman di sistem.")}
                className="text-sm font-bold text-blue-600 hover:text-blue-800 transition-colors flex items-center justify-between"
              >
                <span>Daftar Lampiran</span>
                <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity text-blue-600" />
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Daftar seluruh berkas lampiran faktur, surat jalan, dan bukti potong pada transaksi.
              </p>
            </div>

            <div className="pt-5 group cursor-pointer">
              <Link href="/perpajakan" className="text-sm font-bold text-blue-600 hover:text-blue-800 transition-colors flex items-center justify-between">
                <span>Pajak</span>
                <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity text-blue-600" />
              </Link>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Menampilkan tipe-tipe pajak yang Anda pakai untuk penjualan kepada pelanggan atau pembelian dari supplier: PPN 11%, PPh 22 Impor, PPh 23.
              </p>
            </div>

            <div className="pt-5 group cursor-pointer">
              <div
                onClick={() => notify("Syarat pembayaran aktif: Net 30 hari (Standar), Cash On Delivery (COD), DP 30% Termin.")}
                className="text-sm font-bold text-blue-600 hover:text-blue-800 transition-colors flex items-center justify-between"
              >
                <span>Syarat Pembayaran</span>
                <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity text-blue-600" />
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Menampilkan daftar syarat pembayaran yang menentukan tanggal jatuh tempo untuk pelanggan atau dari supplier.
              </p>
            </div>

            <div className="pt-5 group cursor-pointer">
              <div
                onClick={() => notify("Pusat ekspor & impor mendukung format CSV, Excel XLS/XLSX, dan PDF laporan.")}
                className="text-sm font-bold text-blue-600 hover:text-blue-800 transition-colors flex items-center justify-between"
              >
                <span>Daftar Impor & Ekspor</span>
                <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity text-blue-600" />
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Menampilkan daftar riwayat impor dan ekspor di sistem. Anda dapat melihat status dan data dari masing-masing impor & ekspor.
              </p>
            </div>

            <div className="pt-5 group cursor-pointer">
              <div
                onClick={() => notify("Migrasi data dari software akuntansi lain (Mekari Jurnal, Accurate, SAP) siap digunakan via CSV template.")}
                className="text-sm font-bold text-blue-600 hover:text-blue-800 transition-colors flex items-center justify-between"
              >
                <span>Data Migrasi</span>
                <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity text-blue-600" />
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Dapatkan kemudahan dalam pemindahan saldo awal dan data historis transaksi dari software akuntansi lama ke sistem ini.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>

      {/* Danger Zone: Reset Semua Data Finansial */}
      <section id="sec-danger" className="scroll-mt-6">
        <div className="mt-12 rounded-3xl border-2 border-dashed border-rose-200 bg-rose-50/60 p-6 sm:p-7">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 shadow-xs">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-rose-950">
                    Zona Bahaya: Reset Seluruh Data Finansial
                  </h4>
                  <span className="rounded-md bg-rose-200/80 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                    Tindakan Permanen
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-rose-800/80 leading-relaxed max-w-3xl">
                  Tindakan ini akan mengosongkan seluruh data transaksi (penjualan, pembelian, biaya operasional, mutasi bank, rekening fiktif/sandbox, inventori produk, work order, jurnal umum, aset tetap, giro mundur, faktur pajak, dan catatan) dari database sistem. Tindakan ini tidak dapat dibatalkan dan memerlukan konfirmasi manual dengan mengetik.
                </p>
              </div>
            </div>
            {canManage ? (
              <button
                type="button"
                onClick={() => {
                  setResetConfirmationText("");
                  setShowResetModal(true);
                }}
                className="shrink-0 flex items-center justify-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-700 px-4 py-2.5 text-xs font-bold text-white transition-all shadow-sm shadow-rose-600/20 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset Semua Data Sekarang</span>
              </button>
            ) : (
              <div className="shrink-0 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-100/70 px-4 py-2.5 text-xs font-semibold text-rose-800 cursor-not-allowed">
                <Lock className="h-4 w-4 text-rose-600" />
                <span>Hanya Owner yang Berhak Reset Data</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Modal: Tambah Bank / Kartu Fiktif (Sandbox) */}
      <Modal
        open={addBankModalOpen}
        onClose={() => setAddBankModalOpen(false)}
        title="Tambah Bank & Kartu Fiktif (Sandbox)"
        subtitle="Daftarkan akun kas/bank atau kartu kredit virtual untuk simulasi transaksi & rekonsiliasi"
      >
        <form onSubmit={handleCreateFictionalBank} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Bank / Lembaga *
              </label>
              <select
                value={fBankName}
                onChange={(e) => setFBankName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="Bank Central Asia (BCA)">Bank Central Asia (BCA)</option>
                <option value="Bank Mandiri">Bank Mandiri</option>
                <option value="Bank Negara Indonesia (BNI)">Bank Negara Indonesia (BNI)</option>
                <option value="Bank Rakyat Indonesia (BRI)">Bank Rakyat Indonesia (BRI)</option>
                <option value="CIMB Niaga">CIMB Niaga</option>
                <option value="Bank Permata">Bank Permata</option>
                <option value="Bank Danamon">Bank Danamon</option>
                <option value="Bank Jago">Bank Jago</option>
                <option value="Jenius (BTPN)">Jenius (BTPN)</option>
                <option value="Kas Tunai / Kasir">Kas Tunai / Kasir</option>
                <option value="Bank Lainnya">Bank Lainnya</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tipe Akun
              </label>
              <select
                value={fType}
                onChange={(e) => setFType(e.target.value as any)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="Bank">Rekening Bank</option>
                <option value="Kartu Kredit">Kartu Kredit / Debit Korporat</option>
                <option value="Kas">Kas Tunai</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Detail / Nama Rekening *
            </label>
            <input
              type="text"
              required
              value={fAccountDetail}
              onChange={(e) => setFAccountDetail(e.target.value)}
              placeholder="Contoh: Rek Giro Operasional 014-992-1234"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Saldo / Limit Awal (IDR)
              </label>
              <input
                type="number"
                value={fInitialBalance || ""}
                onChange={(e) => setFInitialBalance(Number(e.target.value))}
                placeholder="Contoh: 50000000"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Peruntukan / Purpose
              </label>
              <select
                value={fPurpose}
                onChange={(e) => setFPurpose(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="Operasional Bisnis">Operasional Bisnis</option>
                <option value="Pembayaran Vendor & Bahan Baku">Pembayaran Vendor & Bahan Baku</option>
                <option value="Gaji & Tunjangan Karyawan">Gaji & Tunjangan Karyawan</option>
                <option value="Iklan & Pemasaran Digital">Iklan & Pemasaran Digital</option>
                <option value="Petty Cash / Kas Kecil Kantor">Petty Cash / Kas Kecil Kantor</option>
                <option value="Pajak & Legalitas">Pajak & Legalitas</option>
              </select>
            </div>
          </div>

          {/* Rincian Kartu Virtual Fiktif (CC / Debit) */}
          <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-3.5 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-blue-900">
              <CreditCard className="h-4 w-4 text-blue-600" />
              <span>Rincian Kartu Fiktif (Sandbox Card)</span>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Nama Pemegang Kartu (Cardholder Name)
              </label>
              <input
                type="text"
                value={fCardName}
                onChange={(e) => setFCardName(e.target.value)}
                placeholder="Contoh: ASIA PLASTIC FINANCE / CARLOS"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none uppercase"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Nomor Kartu 16 Digit (CC / Debit)
              </label>
              <input
                type="text"
                value={fCardNumber}
                onChange={(e) => setFCardNumber(e.target.value)}
                placeholder="Contoh: 4532 8920 1234 5678"
                maxLength={19}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Masa Berlaku (MM/YY)
                </label>
                <input
                  type="text"
                  value={fExpDate}
                  onChange={(e) => setFExpDate(e.target.value)}
                  placeholder="12/28"
                  maxLength={5}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Kode Keamanan (CVV)
                </label>
                <input
                  type="password"
                  value={fCvv}
                  onChange={(e) => setFCvv(e.target.value)}
                  placeholder="888"
                  maxLength={4}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <SecondaryButton onClick={() => setAddBankModalOpen(false)}>
              Batal
            </SecondaryButton>
            <PrimaryButton type="submit">
              Simpan Rekening Fiktif
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Modal: Ubah Saldo & Edit Detail Rekening / Kartu Fiktif */}
      {editingAccount && (
        <Modal
          open={Boolean(editingAccount)}
          onClose={() => setEditingAccount(null)}
          title={`Ubah Saldo & Detail: ${editingAccount.name}`}
          subtitle={`Lembaga: ${editingAccount.bankLabel} · Kode Akun: ${editingAccount.code}`}
        >
          <form onSubmit={handleSaveEditAccount} className="space-y-4">
            {/* Saldo Riil Rekening (Highlight Callout) */}
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                  <DollarSign className="h-4 w-4 text-emerald-600" />
                  <span>Saldo Kas / Bank (IDR) *</span>
                </label>
                <span className="text-xs font-bold text-emerald-700 num">
                  {formatIDR(editAccBalance || 0)}
                </span>
              </div>
              <input
                type="number"
                required
                min={0}
                value={editAccBalance ?? ""}
                onChange={(e) => setEditAccBalance(Number(e.target.value))}
                placeholder="Contoh: 75000000"
                className="w-full rounded-lg border border-emerald-300 bg-white px-3 py-2 text-sm font-bold text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
              <span className="text-[10px] text-emerald-800 block">
                Saldo ini digunakan untuk simulasi mutasi kas/bank dan pencatatan pelunasan transaksi operasional.
              </span>
            </div>

            {/* Bagian 1: Identitas Rekening / Bank */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Bank / Lembaga *
                </label>
                <select
                  value={editAccBankLabel}
                  onChange={(e) => setEditAccBankLabel(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                >
                  <option value="Bank Central Asia (BCA)">Bank Central Asia (BCA)</option>
                  <option value="Bank Mandiri">Bank Mandiri</option>
                  <option value="Bank Negara Indonesia (BNI)">Bank Negara Indonesia (BNI)</option>
                  <option value="Bank Rakyat Indonesia (BRI)">Bank Rakyat Indonesia (BRI)</option>
                  <option value="CIMB Niaga">CIMB Niaga</option>
                  <option value="Bank Permata">Bank Permata</option>
                  <option value="Bank Danamon">Bank Danamon</option>
                  <option value="Bank Jago">Bank Jago</option>
                  <option value="Jenius (BTPN)">Jenius (BTPN)</option>
                  <option value="Kas Tunai / Kasir">Kas Tunai / Kasir</option>
                  <option value="Bank Lainnya">Bank Lainnya</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tipe Akun
                </label>
                <select
                  value={editAccType}
                  onChange={(e) => setEditAccType(e.target.value as any)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                >
                  <option value="Bank">Rekening Bank</option>
                  <option value="Kartu Kredit">Kartu Kredit / Debit Korporat</option>
                  <option value="Kas">Kas Tunai</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Detail / Nama Rekening *
                </label>
                <input
                  type="text"
                  required
                  value={editAccName}
                  onChange={(e) => setEditAccName(e.target.value)}
                  placeholder="Contoh: Corporate Card Mandiri Purchasing"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kode CoA
                </label>
                <input
                  type="text"
                  value={editAccCode}
                  onChange={(e) => setEditAccCode(e.target.value)}
                  placeholder="1-10101"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Peruntukan / Purpose
              </label>
              <select
                value={editAccPurpose}
                onChange={(e) => setEditAccPurpose(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="Operasional Bisnis">Operasional Bisnis</option>
                <option value="Pembayaran Vendor & Bahan Baku">Pembayaran Vendor & Bahan Baku</option>
                <option value="Pengadaan Sparepart Mesin & Keperluan Urgent">Pengadaan Sparepart Mesin & Keperluan Urgent</option>
                <option value="Giro Pembayaran Supplier & Penerimaan Pelanggan">Giro Pembayaran Supplier & Penerimaan Pelanggan</option>
                <option value="Gaji & Tunjangan Karyawan">Gaji & Tunjangan Karyawan</option>
                <option value="Iklan & Pemasaran Digital">Iklan & Pemasaran Digital</option>
                <option value="Petty Cash / Kas Kecil Kantor">Petty Cash / Kas Kecil Kantor</option>
                <option value="Pajak & Legalitas">Pajak & Legalitas</option>
              </select>
            </div>

            {/* Bagian 2: Rincian Kartu Virtual (Card Detail) */}
            <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-3.5 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-blue-900">
                <CreditCard className="h-4 w-4 text-blue-600" />
                <span>Rincian Kartu Virtual / No. Rekening</span>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Nama Pemegang Kartu / Rekening (Cardholder Name)
                </label>
                <input
                  type="text"
                  value={editAccCardName}
                  onChange={(e) => setEditAccCardName(e.target.value)}
                  placeholder="PURCHASING DEPT AP"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none uppercase"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Nomor Kartu / Nomor Rekening (16 Digit)
                </label>
                <input
                  type="text"
                  value={editAccCardNumber}
                  onChange={(e) => setEditAccCardNumber(e.target.value)}
                  placeholder="4222 5566 7788 9900"
                  maxLength={19}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Masa Berlaku (MM/YY)
                  </label>
                  <input
                    type="text"
                    value={editAccExpDate}
                    onChange={(e) => setEditAccExpDate(e.target.value)}
                    placeholder="08/27"
                    maxLength={5}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Kode CVV
                  </label>
                  <input
                    type="text"
                    value={editAccCvv}
                    onChange={(e) => setEditAccCvv(e.target.value)}
                    placeholder="554"
                    maxLength={4}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <SecondaryButton onClick={() => setEditingAccount(null)}>
                Batal
              </SecondaryButton>
              <PrimaryButton type="submit">
                <Save className="h-4 w-4" />
                <span>Simpan Perubahan</span>
              </PrimaryButton>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Tambah Approval Rule */}
      <Modal
        open={showAddRuleModal}
        onClose={() => setShowAddRuleModal(false)}
        title="Tambah Aturan Approval Baru"
      >
        <form onSubmit={handleAddApprovalRule} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#334760] mb-1">
              Nama Aturan & Batasan Nominal
            </label>
            <input
              type="text"
              required
              value={newRuleName}
              onChange={(e) => setNewRuleName(e.target.value)}
              placeholder="Contoh: Faktur Penjualan > Rp 100.000.000"
              className="w-full rounded-lg border border-[#DCE7F5] bg-[#F8FBFF] px-3 py-2 text-sm focus:border-[#0284C7] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#334760] mb-1">
              Alur Persetujuan (Hirarki Approver)
            </label>
            <input
              type="text"
              required
              value={newRuleApprovers}
              onChange={(e) => setNewRuleApprovers(e.target.value)}
              placeholder="Contoh: Level 1: Sales Supervisor -> Level 2: Direktur Utama"
              className="w-full rounded-lg border border-[#DCE7F5] bg-[#F8FBFF] px-3 py-2 text-sm focus:border-[#0284C7] focus:bg-white focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton onClick={() => setShowAddRuleModal(false)}>
              Batal
            </SecondaryButton>
            <PrimaryButton type="submit">
              Simpan Aturan
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Modal: Konfirmasi Setujui Dokumen */}
      <Modal
        open={!!approveConfirmItem}
        onClose={() => setApproveConfirmItem(null)}
        title="Konfirmasi Persetujuan Transaksi"
        subtitle={`Otorisasi oleh ${userRole}: ${authorizedRecord?.name || user?.email || "Carlos Susanto"}`}
      >
        {approveConfirmItem && (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-emerald-950 text-sm">
                  {approveConfirmItem.docNumber}
                </span>
                <span className="rounded bg-white px-2 py-0.5 font-bold text-emerald-800 border border-emerald-200">
                  {approveConfirmItem.module}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-emerald-900 pt-1">
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-semibold">Pihak / Rekanan</span>
                  <span className="font-semibold">{approveConfirmItem.party}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-semibold">Tipe Dokumen</span>
                  <span className="font-semibold">{approveConfirmItem.type}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-semibold">Tanggal</span>
                  <span className="font-semibold">{approveConfirmItem.date}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-semibold">Nominal Disetujui</span>
                  <span className="font-bold text-sm text-emerald-900 num">{formatIDR(approveConfirmItem.amount)}</span>
                </div>
              </div>
              <div className="border-t border-emerald-200/80 pt-2 text-[11px] text-emerald-800">
                <strong>Alasan Otorisasi:</strong> {approveConfirmItem.triggerReason}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334760] mb-1">
                Catatan Persetujuan (Opsional)
              </label>
              <textarea
                rows={2}
                value={approveConfirmNote}
                onChange={(e) => setApproveConfirmNote(e.target.value)}
                placeholder="Contoh: Dokumen lengkap, limit kredit valid, disetujui untuk proses berikutnya."
                className="w-full rounded-lg border border-[#DCE7F5] bg-[#F8FBFF] px-3 py-2 text-xs focus:border-[#0284C7] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <SecondaryButton onClick={() => setApproveConfirmItem(null)}>
                Batal
              </SecondaryButton>
              <PrimaryButton
                className="bg-emerald-600 hover:bg-emerald-700 border-emerald-700"
                onClick={() => handleApproveDocument(approveConfirmItem, approveConfirmNote)}
              >
                <Check className="h-3.5 w-3.5" />
                <span>Konfirmasi Setujui</span>
              </PrimaryButton>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal: Penolakan Dokumen */}
      <Modal
        open={!!rejectItem}
        onClose={() => setRejectItem(null)}
        title="Konfirmasi Penolakan Transaksi"
        subtitle={`Otorisasi Penolakan oleh ${userRole}`}
      >
        {rejectItem && (
          <div className="space-y-4">
            <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-rose-950 text-sm">
                  {rejectItem.docNumber}
                </span>
                <span className="rounded bg-white px-2 py-0.5 font-bold text-rose-800 border border-rose-200">
                  {rejectItem.module}
                </span>
              </div>
              <div className="text-rose-900 text-xs">
                <div>Pihak: <strong>{rejectItem.party}</strong></div>
                <div>Nominal: <strong>{formatIDR(rejectItem.amount)}</strong></div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334760] mb-1">
                Alasan Penolakan <span className="text-rose-500">* (Wajib diisi)</span>
              </label>
              <textarea
                rows={3}
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Contoh: Harga satuan melampaui RAB, dokumen kelengkapan vendor belum ada, atau plafon piutang telah melebihi batas."
                className="w-full rounded-lg border border-[#DCE7F5] bg-white px-3 py-2 text-xs focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <SecondaryButton onClick={() => setRejectItem(null)}>
                Batal
              </SecondaryButton>
              <button
                type="button"
                onClick={() => handleRejectDocument(rejectItem, rejectReason)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 transition-colors"
              >
                <X className="h-3.5 w-3.5" />
                <span>Tolak Dokumen</span>
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal: Batch Approve */}
      <Modal
        open={showBatchApproveModal}
        onClose={() => setShowBatchApproveModal(false)}
        title="Setujui Semua Transaksi Sekaligus"
        subtitle={`Otorisasi Massal oleh ${userRole}`}
      >
        <div className="space-y-4">
          <p className="text-xs text-[#586E89] leading-relaxed">
            Anda akan menyetujui sebanyak <strong>{filteredApprovalQueue.length} transaksi</strong> dalam antrean saat ini dengan total nilai <strong>{formatIDR(filteredApprovalQueue.reduce((s, i) => s + i.amount, 0))}</strong>.
          </p>
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            Seluruh transaksi penjualan dan pembelian akan berstatus aktif/siap tagih, dan beban operasional akan ditandai Lunas di sistem.
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton onClick={() => setShowBatchApproveModal(false)}>
              Batal
            </SecondaryButton>
            <PrimaryButton
              className="bg-emerald-600 hover:bg-emerald-700"
              onClick={handleBatchApproveQueue}
            >
              <Check className="h-3.5 w-3.5" />
              <span>Ya, Setujui Semua ({filteredApprovalQueue.length})</span>
            </PrimaryButton>
          </div>
        </div>
      </Modal>

      {/* Modal: Coming Soon API */}
      <Modal
        open={comingSoonModal.open}
        onClose={() =>
          setComingSoonModal({ open: false, title: "", desc: "" })
        }
        title="Fitur API Eksternal — Coming Soon"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] p-4">
            <AlertCircle className="h-5 w-5 shrink-0 text-[#0284C7] mt-0.5" />
            <div>
              <div className="font-semibold text-sm text-[#0369A1]">
                {comingSoonModal.title}
              </div>
              <p className="mt-1 text-xs text-[#0C4A6E] leading-relaxed">
                {comingSoonModal.desc}
              </p>
            </div>
          </div>
          <p className="text-xs text-[#586E89]">
            Fitur perbankan dan eksternal ini saat ini dikunci untuk menghindari kegagalan autentikasi di lingkungan produksi. Anda dapat mengelola transaksi secara manual dan aman menggunakan fitur yang sudah terhubung ke sistem.
          </p>
          <div className="flex justify-end">
            <PrimaryButton
              onClick={() =>
                setComingSoonModal({ open: false, title: "", desc: "" })
              }
            >
              Tutup
            </PrimaryButton>
          </div>
        </div>
      </Modal>

      {/* Modal: Konfirmasi Reset Semua Data (Wajib Ketik Manual) */}
      <Modal
        open={showResetModal}
        onClose={() => {
          if (!isResetting) {
            setShowResetModal(false);
            setResetConfirmationText("");
          }
        }}
        title="Konfirmasi Reset Total Seluruh Data"
        subtitle="Tindakan permanen dan berisiko tinggi pada database"
      >
        <div className="space-y-4">
          <div className="rounded-2xl border border-rose-200 bg-rose-50/80 p-4 text-xs text-rose-900 space-y-2.5">
            <div className="flex items-center gap-2 font-bold text-rose-950 text-sm">
              <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />
              <span>Peringatan Penghapusan Data Total</span>
            </div>
            <p className="leading-relaxed">
              Seluruh data operasional di bawah ini akan dihapus secara permanen dari database sistem dan dikosongkan:
            </p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-rose-800 font-medium pt-1">
              <div>• Faktur Penjualan & Piutang</div>
              <div>• Pesanan Pembelian (PO) & Vendor</div>
              <div>• Beban & Biaya Operasional</div>
              <div>• Mutasi Kas & Rekonsiliasi Bank</div>
              <div>• Rekening Bank & Kartu Virtual</div>
              <div>• Katalog Produk & Stok Multi-Gudang</div>
              <div>• Perintah Kerja Produksi (Work Order)</div>
              <div>• Bagan Akun (CoA) & Jurnal Umum</div>
              <div>• Aset Tetap & Depresiasi</div>
              <div>• Cek/Giro & Rekam Faktur Pajak</div>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <label className="block text-xs font-semibold text-slate-800">
              Ketik kalimat konfirmasi di bawah ini secara manual untuk mengaktifkan tombol reset:
            </label>
            <div className="select-all rounded-xl bg-slate-100 px-3 py-2 text-center font-mono text-xs font-bold text-rose-700 border border-slate-200 tracking-wider">
              RESET ASIA PLASTIK
            </div>
            <input
              type="text"
              autoFocus
              value={resetConfirmationText}
              onChange={(e) => setResetConfirmationText(e.target.value)}
              placeholder='Ketik "RESET ASIA PLASTIK"'
              disabled={isResetting}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-900 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 focus:outline-none placeholder:text-slate-400 text-center"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <SecondaryButton
              type="button"
              onClick={() => {
                setShowResetModal(false);
                setResetConfirmationText("");
              }}
              disabled={isResetting}
            >
              Batal
            </SecondaryButton>
            <button
              type="button"
              onClick={handleExecuteResetAll}
              disabled={resetConfirmationText.trim() !== "RESET ASIA PLASTIK" || isResetting}
              className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                resetConfirmationText.trim() === "RESET ASIA PLASTIK" && !isResetting
                  ? "bg-rose-600 text-white hover:bg-rose-700 shadow-sm shadow-rose-600/30 cursor-pointer"
                  : "bg-slate-200 text-slate-400 cursor-not-allowed opacity-60"
              }`}
            >
              <RotateCcw className={`h-3.5 w-3.5 ${isResetting ? "animate-spin" : ""}`} />
              <span>{isResetting ? "Mereset Seluruh Data..." : "Saya Paham, Reset Semua Data"}</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal: Tambah / Edit Custom Popup */}
      <Modal
        open={showPopupModal}
        onClose={() => setShowPopupModal(false)}
        title={editingPopupId ? "Edit Konfigurasi Custom Popup" : "Tambah Custom Popup Page Load"}
        subtitle="Atur judul, pesan, tone icon, halaman target, dan status popup"
      >
        <form onSubmit={handleSavePopup} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700">
              Judul Popup *
            </label>
            <input
              type="text"
              value={popTitle}
              onChange={(e) => setPopTitle(e.target.value)}
              placeholder="Contoh: Sinkronisasi Coretax DJP & PPN 11%"
              required
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Isi Pesan / Instruksi Popup *
            </label>
            <textarea
              rows={3}
              value={popMessage}
              onChange={(e) => setPopMessage(e.target.value)}
              placeholder="Tulis pesan lengkap yang ingin disampaikan ke pengguna..."
              required
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          {/* Tone & Icon Selector */}
          <div>
            <label className="text-xs font-semibold text-slate-700 mb-1.5 block">
              Pilihan Icon & Tone Peringatan *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { id: "warning", label: "Peringatan", icon: AlertTriangle, bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200" },
                { id: "danger", label: "Bahaya / Urgent", icon: AlertOctagon, bg: "bg-rose-50", text: "text-rose-700", border: "border-rose-200" },
                { id: "info", label: "Informasi", icon: Info, bg: "bg-sky-50", text: "text-sky-700", border: "border-sky-200" },
                { id: "success", label: "Sukses / OK", icon: CheckCircle2, bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200" },
                { id: "announcement", label: "Pengumuman", icon: Megaphone, bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-200" },
              ].map((tone) => {
                const Icon = tone.icon;
                const isSelected = popIconTone === tone.id;
                return (
                  <button
                    key={tone.id}
                    type="button"
                    onClick={() => setPopIconTone(tone.id as PopupIconTone)}
                    className={`flex items-center gap-2 rounded-xl border p-2.5 text-xs font-bold transition-all text-left ${
                      isSelected
                        ? "border-blue-600 bg-blue-50/60 ring-2 ring-blue-500/20 text-blue-900 shadow-xs"
                        : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${tone.bg} ${tone.border} ${tone.text}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="truncate">{tone.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Muncul di Halaman *
              </label>
              <select
                value={popTargetPage}
                onChange={(e) => setPopTargetPage(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="all">Semua Halaman (Global)</option>
                <option value="/">Dashboard / Overview</option>
                <option value="/kas-bank">Kas & Bank</option>
                <option value="/rekonsiliasi">Rekonsiliasi Bank</option>
                <option value="/biaya-anggaran">Biaya & Anggaran</option>
                <option value="/penjualan">Penjualan & Faktur</option>
                <option value="/pembelian">Pembelian & Tagihan</option>
                <option value="/inventori-produksi">Inventori & Gudang</option>
                <option value="/akuntansi">Akuntansi & Jurnal</option>
                <option value="/perpajakan">Pajak & Coretax</option>
                <option value="/laporan">Laporan Keuangan</option>
                <option value="/pengaturan">Pengaturan Sistem</option>
                <option value="/dokumentasi">Dokumentasi</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">
                Teks Badge Tambahan
              </label>
              <input
                type="text"
                value={popBadgeText}
                onChange={(e) => setPopBadgeText(e.target.value)}
                placeholder="Contoh: Kepatuhan 2026 / SOP"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Teks Tombol Aksi Penutup
            </label>
            <input
              type="text"
              value={popButtonText}
              onChange={(e) => setPopButtonText(e.target.value)}
              placeholder="Contoh: Saya Mengerti / Lanjutkan Kerja"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="popActiveCheck"
              checked={popActive}
              onChange={(e) => setPopActive(e.target.checked)}
              className="rounded text-blue-600 focus:ring-blue-500"
            />
            <label htmlFor="popActiveCheck" className="text-xs text-slate-700 cursor-pointer select-none">
              Aktifkan popup ini (akan langsung muncul saat halaman target dimuat)
            </label>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
            <SecondaryButton onClick={() => setShowPopupModal(false)}>
              Batal
            </SecondaryButton>
            <PrimaryButton type="submit">
              {editingPopupId ? "Simpan Perubahan" : "Simpan Popup Baru"}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
