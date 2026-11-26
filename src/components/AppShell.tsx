"use client";

import React, { createContext, useContext, useState, useRef, useEffect, useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Landmark,
  GitCompareArrows,
  FileText,
  ShoppingCart,
  Wallet,
  BookOpen,
  Boxes,
  ReceiptText,
  BarChart3,
  Settings,
  Calendar,
  Plus,
  Search,
  Menu,
  X,
  CheckCircle2,
  ChevronDown,
  LogOut,
  ShieldAlert,
  Mail,
  Bell,
  Download,
  Command,
  User,
  ArrowUpRight,
  Clock,
  Sparkles,
  CheckCheck,
  Trash2,
  Filter,
  HelpCircle,
  AlertTriangle,
  Info,
  AlertOctagon,
  Megaphone,
  ChevronRight,
  Building2,
  Bot,
  CheckSquare,
  Truck,
  Activity,
} from "lucide-react";
import {
  ENTITIES,
  AuditLogItem,
  PurchaseDoc,
  SalesDoc,
  BankMutation,
  VendorItem,
  ExpenseItem,
  BankAccount,
  ProductItem,
  CoaAccount,
  TaxRecordItem,
  CustomPopupItem,
  PopupIconTone,
  DEFAULT_CUSTOM_POPUPS,
  DashboardVisibilityConfig,
  DEFAULT_DASHBOARD_VISIBILITY,
  PersonalTaskNote,
  DEFAULT_TASK_NOTES,
  GiroDoc,
  GIRO_DOCS,
  WorkOrderItem,
  WORK_ORDERS,
} from "@/data/mock-data";
import { formatIDR } from "@/lib/format";
import { useAuth } from "@/components/AuthProvider";
import { useRtdbState } from "@/lib/useRtdbState";
import { SlideDrawer, EmptyState, SecondaryButton } from "@/components/ui/Primitives";
import {
  UserRole,
  canAccessPath,
  ROLE_ALLOWED_PATHS,
  canAccessDocument,
  canAccessModule,
} from "@/lib/auth-policy";
import { AsiaPlastikMark } from "@/components/AsiaPlastikLogo";
import { useWorkspace } from "@/components/WorkspaceProvider";
import { WorkspaceSwitcher } from "@/components/WorkspaceSwitcher";
import { TermsGateModal } from "@/components/TermsGateModal";
import { logUserActivity, getRouteModuleLabel } from "@/lib/activity-logger";

export interface ConfirmOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  isDanger?: boolean;
  onConfirm: () => void;
  onCancel?: () => void;
}

export interface AppContextValue {
  entityId: string;
  setEntityId: (id: string) => void;
  period: string;
  setPeriod: (p: string) => void;
  notify: (msg: string) => void;
  previewPopup: (popup: CustomPopupItem) => void;
  confirmAction: (options: ConfirmOptions) => void;
}

const AppContext = createContext<AppContextValue>({
  entityId: "utama",
  setEntityId: () => {},
  period: "Nov 2026",
  setPeriod: () => {},
  notify: () => {},
  previewPopup: () => {},
  confirmAction: () => {},
});

export function useAppContext() {
  return useContext(AppContext);
}

// Groupings tailored to Reference Image 2 ("Uwang")
const NAV_GROUPS = [
  {
    label: "MENU",
    items: [
      { href: "/", label: "Dashboard", icon: LayoutDashboard },
      { href: "/ai", label: "AI Asisten", icon: Bot },
      { href: "/tugas", label: "Tugas & Catatan", icon: CheckSquare },
      { href: "/kas-bank", label: "Kas & Bank", icon: Landmark },
      { href: "/rekonsiliasi", label: "Rekonsiliasi", icon: GitCompareArrows },
      { href: "/biaya-anggaran", label: "Budgeting & Biaya", icon: Wallet },
      { href: "/laporan", label: "Reports", icon: BarChart3 },
    ],
  },
  {
    label: "MANAGEMENT",
    items: [
      { href: "/penjualan", label: "Invoices & Penjualan", icon: FileText },
      { href: "/pembelian", label: "Pembelian & Tagihan", icon: ShoppingCart },
      { href: "/pemenuhan", label: "Pemenuhan & Logistik", icon: Truck },
      { href: "/vendor", label: "Vendor & Pemasok", icon: Building2 },
      { href: "/inventori-produksi", label: "Inventori & Gudang", icon: Boxes },
      { href: "/perpajakan", label: "Pajak & Coretax", icon: ReceiptText },
    ],
  },
  {
    label: "SYSTEM",
    items: [
      { href: "/pengguna", label: "Profil & Pengguna", icon: User },
      { href: "/akuntansi", label: "Akuntansi & CoA", icon: BookOpen },
      { href: "/pengaturan", label: "Settings & Akses", icon: Settings },
      { href: "/log-aktivitas", label: "Log Aktivitas", icon: Activity },
      { href: "/dokumentasi", label: "Dokumentasi & Panduan", icon: HelpCircle },
    ],
  },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { authorizedRecord, authorizedUsers, rtdbStatus, logout } = useAuth();
  const [entityId, setEntityId] = useState("utama");
  const [period, setPeriod] = useState("Nov 2026");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [isNavigating, setIsNavigating] = useState(false);

  // Turn off loading indicator once route has loaded
  useEffect(() => {
    setIsNavigating(false);
  }, [pathname]);

  // Global Font Size Persistence & Application (supports custom px, without limitations)
  useEffect(() => {
    const applyFontSize = () => {
      try {
        const raw = localStorage.getItem("app_font_size") || "16px";
        let px = 16;
        if (raw === "small") px = 14;
        else if (raw === "large") px = 18;
        else if (raw === "normal") px = 16;
        else {
          const parsed = parseFloat(raw);
          if (!isNaN(parsed) && parsed > 0) px = parsed;
        }
        document.documentElement.style.fontSize = `${px}px`;
      } catch {}
    };
    applyFontSize();
    window.addEventListener("storage", applyFontSize);
    return () => window.removeEventListener("storage", applyFontSize);
  }, []);

  // Warm-up & prefetch all navigation routes on idle so transitions are instantaneous
  useEffect(() => {
    const allHrefs = NAV_GROUPS.flatMap((g) => g.items.map((i) => i.href));
    allHrefs.forEach((href) => {
      router.prefetch(href);
    });
  }, [router]);

  // Active Data Workspace (Multi-Version Switcher)
  const { activeWorkspaceId, activeWorkspace } = useWorkspace();

  // Automatic page & document VIEW activity tracking
  useEffect(() => {
    if (!authorizedRecord?.email) return;
    const qs = typeof window !== "undefined" ? window.location.search : "";
    const fullTarget = `${pathname}${qs}`;
    const modLabel = getRouteModuleLabel(pathname);
    const docId =
      pathname === "/dokumen" && qs
        ? new URLSearchParams(qs).get("id")
        : null;

    logUserActivity({
      userName: authorizedRecord.name,
      userEmail: authorizedRecord.email,
      userRole: authorizedRecord.role,
      actionType: "VIEW",
      module: modLabel,
      workspaceId: activeWorkspaceId,
      workspaceName: activeWorkspace.name,
      description: docId
        ? `Melihat rincian dokumen ${docId}`
        : `Membuka halaman ${modLabel}`,
      target: fullTarget,
    });
  }, [pathname, authorizedRecord?.email, authorizedRecord?.name, authorizedRecord?.role, activeWorkspaceId, activeWorkspace.name]);

  // Notification Drawer & Activity History & Universal Search data
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifFilter, setNotifFilter] = useState<"semua" | "transaksi" | "sistem">("semua");
  const [auditLogs] = useRtdbState<AuditLogItem[]>("audit_logs", []);
  const [purchaseDocs] = useRtdbState<PurchaseDoc[]>("purchase_docs", []);
  const [salesDocs] = useRtdbState<SalesDoc[]>("sales_docs", []);
  const [bankMutations] = useRtdbState<BankMutation[]>("bank_mutations", []);
  const [vendors] = useRtdbState<VendorItem[]>("vendors", []);
  const [expenses] = useRtdbState<ExpenseItem[]>("expenses", []);
  const [bankAccounts] = useRtdbState<BankAccount[]>("bank_accounts", []);
  const [products] = useRtdbState<ProductItem[]>("products", []);
  const [coaAccounts] = useRtdbState<CoaAccount[]>("coa_accounts", []);
  const [taxRecords] = useRtdbState<TaxRecordItem[]>("tax_records", []);
  const [tasks] = useRtdbState<PersonalTaskNote[]>("personal_notes", DEFAULT_TASK_NOTES);
  const [giroDocs] = useRtdbState<GiroDoc[]>("giro_docs", GIRO_DOCS);
  const [workOrders] = useRtdbState<WorkOrderItem[]>("work_orders", WORK_ORDERS);
  const [fulfillments] = useRtdbState<any[]>("fulfillments", []);

  // Dashboard Visibility Configuration
  const [dashConfig] = useRtdbState<DashboardVisibilityConfig>(
    "dashboard_visibility_config",
    DEFAULT_DASHBOARD_VISIBILITY
  );

  // Custom Popups on Page Load
  const [customPopups, , popupsSynced] = useRtdbState<CustomPopupItem[]>(
    "custom_popups",
    []
  );
  const [activePopupIndex, setActivePopupIndex] = useState<number | null>(null);
  const [currentPathQueue, setCurrentPathQueue] = useState<CustomPopupItem[]>([]);
  const lastShownPathRef = useRef<string | null>(null);

  useEffect(() => {
    // 1. Never trigger on-load popups before Firebase RTDB has finished syncing
    if (!popupsSynced) return;

    const list = Array.isArray(customPopups) ? customPopups : [];
    const matched = list
      .filter((p) => p.active && (p.targetPage === "all" || p.targetPage === pathname))
      .sort((a, b) => (a.order || 0) - (b.order || 0));

    // 2. If no popups match (or the active popup was deleted/deactivated), close popup immediately
    if (matched.length === 0) {
      setCurrentPathQueue([]);
      setActivePopupIndex(null);
      return;
    }

    // 3. Trigger only when navigating to a new pathname
    if (lastShownPathRef.current !== pathname) {
      lastShownPathRef.current = pathname;
      setCurrentPathQueue(matched);
      setActivePopupIndex(0);
    }
  }, [pathname, customPopups, popupsSynced]);

  const previewPopup = (popup: CustomPopupItem) => {
    setCurrentPathQueue([popup]);
    setActivePopupIndex(0);
  };

  const userRole: UserRole = (authorizedRecord?.role as UserRole) ?? "Owner";
  const hasRouteAccess = pathname ? canAccessPath(userRole, pathname) : true;
  const fallbackHref = (userRole in ROLE_ALLOWED_PATHS ? (ROLE_ALLOWED_PATHS as Record<string, string[]>)[userRole]?.[0] : "/") ?? "/";

  const quickTransactionItems = useMemo(() => {
    return [
      { label: "Faktur Penjualan Baru", href: "/penjualan?new=1", path: "/penjualan" },
      { label: "Pesanan / Tagihan Pembelian", href: "/pembelian?new=1", path: "/pembelian" },
      { label: "Daftarkan Vendor Baru", href: "/vendor?new=1", path: "/vendor" },
      { label: "Catat Biaya Operasional", href: "/biaya-anggaran?new=1", path: "/biaya-anggaran" },
      { label: "Transfer Kas & Bank", href: "/kas-bank?new=transfer", path: "/kas-bank" },
      { label: "Jurnal Umum Manual", href: "/akuntansi?new=jurnal", path: "/akuntansi" },
    ].filter((item) => canAccessPath(userRole, item.path));
  }, [userRole]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const [confirmModalState, setConfirmModalState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText: string;
    cancelText: string;
    isDanger: boolean;
    onConfirm: () => void;
    onCancel?: () => void;
  }>({
    isOpen: false,
    title: "",
    message: "",
    confirmText: "Lanjutkan",
    cancelText: "Batal",
    isDanger: true,
    onConfirm: () => {},
  });

  const confirmAction = (options: ConfirmOptions) => {
    setConfirmModalState({
      isOpen: true,
      title: options.title || "Konfirmasi Tindakan",
      message: options.message,
      confirmText: options.confirmText || "Lanjutkan",
      cancelText: options.cancelText || "Batal",
      isDanger: options.isDanger !== false,
      onConfirm: options.onConfirm,
      onCancel: options.onCancel,
    });
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.alert = (msg: any) => {
        notify(String(msg));
      };
    }
  }, []);

  // Consolidate all activities ever recorded in RTDB
  interface UnifiedActivity {
    id: string;
    action: string;
    user: string;
    time: string;
    module: string;
    category: "transaksi" | "sistem";
    typeColor: string;
    targetUrl: string;
  }

  const resolveActivityTargetUrl = (moduleName: string, actionText: string, customId?: string): string => {
    const text = (actionText || "") + " " + (customId || "");
    const isDeleted = /\b(hapus|delete|dihapus|bersihkan|clean duplicates)\b/i.test(actionText);

    // Look for document codes (PO, PR, INV, SO, EXP, SJ, DO, BGR, MUT, BG, JV, SPK, WO, VND)
    const docMatch = text.match(/\b(PO-[A-Za-z0-9\-_]+|PR-[A-Za-z0-9\-_]+|INV-[A-Za-z0-9\-_]+|SO-[A-Za-z0-9\-_]+|EXP-[A-Za-z0-9\-_]+|SJ-[A-Za-z0-9\-_]+|DO-[A-Za-z0-9\-_]+|BGR-[A-Za-z0-9\-_]+|MUT-[A-Za-z0-9\-_]+|BG-[A-Za-z0-9\-_]+|JV-[A-Za-z0-9\-_]+|SPK-[A-Za-z0-9\-_]+|WO-[A-Za-z0-9\-_]+|VND-[A-Za-z0-9\-_]+)\b/i);

    if (docMatch && docMatch[1]) {
      const code = docMatch[1].toUpperCase();
      if (!isDeleted) {
        if (code.startsWith("VND-")) return `/vendor`;
        if (code.startsWith("WO-")) return `/inventori-produksi`;
        return `/dokumen?id=${encodeURIComponent(code)}`;
      }
    }

    // Module fallbacks
    const m = (moduleName || "").toLowerCase();
    if (m.includes("beli") || m.includes("pembelian")) return `/pembelian`;
    if (m.includes("jual") || m.includes("penjualan")) return `/penjualan`;
    if (m.includes("biaya") || m.includes("anggaran") || m.includes("beban")) return `/biaya-anggaran`;
    if (m.includes("kas") || m.includes("bank")) return `/kas-bank`;
    if (m.includes("rekonsiliasi")) return `/rekonsiliasi`;
    if (m.includes("inventori") || m.includes("gudang") || m.includes("produksi")) return `/inventori-produksi`;
    if (m.includes("tugas") || m.includes("catatan")) return `/tugas`;
    if (m.includes("pajak") || m.includes("perpajakan") || m.includes("coretax")) return `/perpajakan`;
    if (m.includes("akun") || m.includes("coa") || m.includes("akuntansi")) return `/akuntansi`;
    if (m.includes("setting") || m.includes("pengaturan") || m.includes("akses")) return `/pengaturan`;
    if (m.includes("ai") || m.includes("asisten")) return `/ai`;
    if (m.includes("laporan") || m.includes("report")) return `/laporan`;
    return `/`;
  };

  const allActivities: UnifiedActivity[] = useMemo(() => {
    try {
      return [
        // From audit logs
        ...(auditLogs || []).filter(Boolean).map((l, idx) => ({
          id: `audit-${idx}-${l?.time || idx}`,
          action: String(l?.action || "Aktivitas Sistem"),
          user: String(l?.user || "Sistem"),
          time: String(l?.time || ""),
          module: String(l?.module || "Sistem"),
          category: (["Kas & Bank", "Penjualan", "Pembelian", "Rekonsiliasi", "Biaya & Anggaran", "Inventori", "Perpajakan"].includes(l?.module)
            ? "transaksi"
            : "sistem") as "transaksi" | "sistem",
          typeColor: ["Kas & Bank", "Penjualan", "Pembelian", "Rekonsiliasi", "Biaya & Anggaran", "Inventori", "Perpajakan"].includes(l?.module)
            ? "bg-blue-50 text-blue-700 border-blue-200"
            : "bg-slate-50 text-slate-700 border-slate-200",
          targetUrl: resolveActivityTargetUrl(l?.module || "", l?.action || "", l?.time),
        })),
        // Sales docs
        ...(salesDocs || []).filter(Boolean).map((s) => ({
          id: `sales-${s?.id || s?.number}`,
          action: `Faktur Penjualan ${s?.number || ""} (${s?.customer || ""}) senilai ${formatIDR(s?.total || 0)} [${s?.status || ""}]`,
          user: (s as any)?.creator || "Sales Lead",
          time: s?.date || "",
          module: "Penjualan",
          category: "transaksi" as const,
          typeColor: "bg-blue-50 text-blue-700 border-blue-200",
          targetUrl: `/dokumen?id=${encodeURIComponent(s?.number || "")}`,
        })),
        // Purchase docs
        ...(purchaseDocs || []).filter(Boolean).map((p) => ({
          id: `purch-${p?.id || p?.number}`,
          action: `Pembelian & PO ${p?.number || ""} (${p?.vendor || ""}) senilai ${formatIDR(p?.total || 0)} [${p?.status || ""}]`,
          user: (p as any)?.creator || "Procurement",
          time: p?.date || "",
          module: "Pembelian",
          category: "transaksi" as const,
          typeColor: "bg-blue-50 text-blue-700 border-blue-200",
          targetUrl: `/dokumen?id=${encodeURIComponent(p?.number || "")}`,
        })),
        // Expenses docs
        ...(expenses || []).filter(Boolean).map((e) => ({
          id: `exp-${e?.id || e?.number}`,
          action: `Beban Operasional ${e?.number || ""} (${e?.payee || ""}) senilai ${formatIDR(e?.amount || 0)} [${e?.category || ""}]`,
          user: (e as any)?.creator || "Finance",
          time: e?.date || "",
          module: "Biaya & Anggaran",
          category: "transaksi" as const,
          typeColor: "bg-blue-50 text-blue-700 border-blue-200",
          targetUrl: `/dokumen?id=${encodeURIComponent(e?.number || "")}`,
        })),
        // Bank mutations
        ...(bankMutations || []).filter(Boolean).map((m) => ({
          id: `mut-${m?.id || Math.random()}`,
          action: `Mutasi Bank ${m?.direction === "CR" ? "Masuk" : "Keluar"}: ${m?.description || ""} (${formatIDR(m?.amount || 0)})`,
          user: (m as any)?.creator || "Bank Cashlink",
          time: m?.date || "",
          module: "Kas & Bank",
          category: "transaksi" as const,
          typeColor: "bg-blue-50 text-blue-700 border-blue-200",
          targetUrl: `/kas-bank`,
        })),
      ];
    } catch (err) {
      console.error("Gagal membuat daftar aktivitas:", err);
      return [];
    }
  }, [auditLogs, salesDocs, purchaseDocs, expenses, bankMutations]);

  // Filter notifikasi sesuai wewenang peran pengguna (Segregation of Duties)
  const unifiedActivities: UnifiedActivity[] = useMemo(() => {
    try {
      return allActivities.filter((act) => {
        if (!act) return false;
        if (act.module && !canAccessModule(userRole, act.module)) {
          return false;
        }
        if (act.targetUrl && !canAccessDocument(userRole, act.targetUrl)) {
          return false;
        }
        return true;
      });
    } catch (err) {
      console.error("Gagal memfilter aktivitas notifikasi:", err);
      return allActivities;
    }
  }, [allActivities, userRole]);

  const filteredActivities = useMemo(() => {
    if (notifFilter === "transaksi") return unifiedActivities.filter((act) => act.category === "transaksi");
    if (notifFilter === "sistem") return unifiedActivities.filter((act) => act.category === "sistem");
    return unifiedActivities;
  }, [unifiedActivities, notifFilter]);

  const handleExportGlobalReport = () => {
    let csv = "data:text/csv;charset=utf-8,";
    csv += "LAPORAN RINGKASAN FINANSIAL ASIA PLASTIK\r\n";
    csv += `Tanggal Cetak: ${new Date().toLocaleDateString("id-ID")}\r\n`;
    csv += `Pengguna: ${authorizedRecord?.name || "Carlos Susanto"} (${authorizedRecord?.role || "Owner"})\r\n\r\n`;
    csv += "1. SALDO KAS & BANK\r\n";
    csv += "Kode,Nama Akun,Bank,Tipe,Mata Uang,Saldo Bank,Saldo Buku\r\n";
    bankAccounts.forEach((b) => {
      csv += `"${b.code}","${b.name}","${b.bankLabel}","${b.type}","${b.currency}",${b.balanceBank},${b.balanceBook}\r\n`;
    });
    csv += "\r\n2. REKAP FAKTUR PENJUALAN\r\n";
    csv += "Nomor,Tanggal,Pelanggan,Status,Total\r\n";
    salesDocs.forEach((s) => {
      csv += `"${s.number}","${s.date}","${s.customer}","${s.status}",${s.total}\r\n`;
    });
    csv += "\r\n3. REKAP TAGIHAN PEMBELIAN\r\n";
    csv += "Nomor,Tanggal,Vendor,Status,Total\r\n";
    purchaseDocs.forEach((p) => {
      csv += `"${p.number}","${p.date}","${p.vendor}","${p.status}",${p.total}\r\n`;
    });
    csv += "\r\n4. REKAP BEBAN OPERASIONAL\r\n";
    csv += "Nomor,Tanggal,Kategori,Penerima,Nominal,Status\r\n";
    expenses.forEach((e) => {
      csv += `"${e.number}","${e.date}","${e.category}","${e.payee}",${e.amount},"${e.status}"\r\n`;
    });
    const encoded = encodeURI(csv);
    const link = document.createElement("a");
    link.setAttribute("href", encoded);
    link.setAttribute(
      "download",
      `Ringkasan_Finansial_Asia_Plastik_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    notify("Laporan ringkasan finansial Asia Plastik berhasil diekspor ke CSV.");
  };

  const handleExportActivitiesCsv = () => {
    let csv = "data:text/csv;charset=utf-8,Waktu,Modul,Pengguna,Aktivitas\r\n";
    filteredActivities.forEach((a) => {
      csv += `"${a.time}","${a.module}","${a.user}","${a.action.replace(/"/g, '""')}"\r\n`;
    });
    const encodedUri = encodeURI(csv);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `riwayat_aktivitas_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    logUserActivity({
      userName: authorizedRecord?.name,
      userEmail: authorizedRecord?.email,
      userRole: authorizedRecord?.role,
      actionType: "DOWNLOAD",
      module: "Riwayat Aktivitas",
      workspaceId: activeWorkspaceId,
      workspaceName: activeWorkspace.name,
      description: "Mengunduh riwayat aktivitas ke CSV",
      target: `riwayat_aktivitas_${new Date().toISOString().slice(0, 10)}.csv`,
    });
    notify("Riwayat aktivitas berhasil diekspor ke CSV.");
  };

  // Universal Search Item Interface
  interface SearchResultItem {
    id: string;
    category:
      | "Halaman"
      | "Pengaturan"
      | "Tugas & Catatan"
      | "Penjualan"
      | "Pembelian"
      | "Vendor"
      | "Kas & Bank"
      | "Biaya"
      | "Giro"
      | "Inventori"
      | "Akuntansi"
      | "Pajak"
      | "Pemenuhan"
      | "Dokumen"
      | "Pengguna & Profil";
    title: string;
    subtitle: string;
    href: string;
    badge?: string;
    searchKeys?: string[];
  }

  // Universal Search Index: combines Pages, Settings/Features, and Dynamic Records
  const searchIndex: SearchResultItem[] = useMemo(() => {
    if (!searchOpen) return [];
    const list: SearchResultItem[] = [];

    // 1. Navigation Pages
    list.push(
      { id: "p-dash", category: "Halaman", title: "Dashboard Finansial", subtitle: "Ringkasan saldo, cashflow, net profit & analytics", href: "/" },
      { id: "p-tugas", category: "Halaman", title: "Tugas & Catatan Finansial", subtitle: "Manajemen tugas operasional, severity, tipe & filter", href: "/tugas" },
      { id: "p-catatan", category: "Halaman", title: "Semua Catatan", subtitle: "Daftar semua catatan transaksi, memo, dan tugas", href: "/tugas?tab=catatan" },
      { id: "p-kas", category: "Halaman", title: "Kas & Bank", subtitle: "Rekening operasional, valas, kartu kredit & mutasi", href: "/kas-bank" },
      { id: "p-rekon", category: "Halaman", title: "Rekonsiliasi Bank", subtitle: "Pencocokan mutasi bank & catatan pembukuan", href: "/rekonsiliasi" },
      { id: "p-biaya", category: "Halaman", title: "Budgeting & Biaya", subtitle: "Beban operasional, anggaran departemen & klaim", href: "/biaya-anggaran" },
      { id: "p-lap", category: "Halaman", title: "Laporan Keuangan", subtitle: "Neraca, Laba Rugi, Arus Kas & Analisis Rasio", href: "/laporan" },
      { id: "p-jual", category: "Halaman", title: "Invoices & Penjualan", subtitle: "Faktur penjualan, piutang pelanggan & delivery", href: "/penjualan" },
      { id: "p-beli", category: "Halaman", title: "Pembelian & Tagihan Vendor", subtitle: "Purchase Order, utang usaha & master vendor", href: "/pembelian" },
      { id: "p-vnd", category: "Halaman", title: "Vendor & Pemasok", subtitle: "Direktori master vendor, kontak rekanan & tambah vendor baru", href: "/vendor" },
      { id: "p-inv", category: "Halaman", title: "Inventori & Gudang", subtitle: "Stok bahan baku resin, barang jadi & produksi", href: "/inventori-produksi" },
      { id: "p-pjk", category: "Halaman", title: "Pajak & Coretax", subtitle: "PPN 11%, PPh 21/23/Final & pelaporan pajak", href: "/perpajakan" },
      { id: "p-akun", category: "Halaman", title: "Akuntansi & CoA", subtitle: "Bagan akun (CoA), jurnal memorial & buku besar", href: "/akuntansi" },
      { id: "p-set", category: "Halaman", title: "Settings & Akses", subtitle: "Pengaturan sistem, otorisasi, sandbox & audit", href: "/pengaturan" },
      { id: "p-log", category: "Halaman", title: "Log Aktivitas Sistem (Owner Only)", subtitle: "Pantau seluruh aktivitas pengguna: lihat, CRUD, unduh, impor & AI", href: "/log-aktivitas" },
      { id: "p-dok", category: "Halaman", title: "Dokumentasi & Panduan Operasional", subtitle: "Panduan alur bisnis, instruksi per menu, edukasi finansial & MCP API", href: "/dokumentasi" }
    );

    // 2. Settings & Key Features
    list.push(
      { id: "s-all-notes", category: "Tugas & Catatan", title: "Semua Catatan", subtitle: "Daftar catatan transaksi, invoice, PO, biaya, mutasi, dan tugas", href: "/tugas?tab=catatan" },
      { id: "s-dash-hide", category: "Pengaturan", title: "Visibilitas & Hide Dashboard di Sidebar", subtitle: "Pengaturan sembunyikan dashboard dan sub-tab analisis di sidebar navigasi", href: "/pengaturan#sec-dashboard-config" },
      { id: "s-reset", category: "Pengaturan", title: "Reset Semua Data (Zona Bahaya)", subtitle: "Hapus dan kosongkan seluruh data finansial dengan konfirmasi ketik", href: "/pengaturan" },
      { id: "s-bank-mode", category: "Pengaturan", title: "Mode Bank Fiktif / Sandbox", subtitle: "Konfigurasi kartu kredit, CVV, exp date dan rekening simulasi", href: "/pengaturan" },
      { id: "s-auth", category: "Pengaturan", title: "Otorisasi Pengguna & Email Whitelist", subtitle: "Kelola email yang diizinkan login (Owner only)", href: "/pengaturan" },
      { id: "s-roles", category: "Pengaturan", title: "Hak Akses & Role Management", subtitle: "Izin akses per modul: Owner, FinOps, Tax, Auditor", href: "/pengaturan" },
      { id: "s-ppn", category: "Pengaturan", title: "Tarif PPN Default (11%)", subtitle: "Konfigurasi parameter PPN untuk transaksi Asia Plastik", href: "/pengaturan" },
      { id: "s-approval", category: "Pengaturan", title: "Workflow Persetujuan / Approval", subtitle: "Limit transaksi & multi-tier approval", href: "/pengaturan" },
      { id: "s-audit", category: "Pengaturan", title: "Audit Trail & Keamanan", subtitle: "Rekam jejak seluruh mutasi dan perubahan akun", href: "/pengaturan" },
      { id: "s-kurs", category: "Pengaturan", title: "Currencies Market & Kurs Realtime", subtitle: "Pantauan live kurs USD/IDR, EUR/IDR, SGD/IDR", href: "/kas-bank" },
      { id: "s-vendor-add", category: "Pengaturan", title: "Tambah Vendor Baru", subtitle: "Registrasi vendor baru dengan parameter PPN dan detail lengkap", href: "/vendor" }
    );

    // 3. Dynamic Tasks & Notes (Tugas Spesifik & Catatan Operasional)
    (tasks || []).forEach((t) => {
      if (!t) return;
      const title = String(t.title || "Catatan Tugas");
      const content = String(t.content || "");
      const keys = [
        title,
        content,
        String(t.assignee || ""),
        String(t.author || ""),
        String(t.relatedDoc || ""),
        String(t.type || ""),
        String(t.severity || ""),
        ...(Array.isArray(t.tags) ? t.tags.map(String) : []),
      ].filter((k) => k && k.trim().length > 0);

      list.push({
        id: `task-${t.id || Math.random()}`,
        category: "Tugas & Catatan",
        title: title,
        subtitle: `[${t.type || "Catatan"}] PIC: ${t.assignee || "Semua"}${t.dueDate ? ` • Tempo ${t.dueDate}` : ""}${t.relatedDoc ? ` • Dok: ${t.relatedDoc}` : ""}${content ? ` • ${content.slice(0, 75)}...` : ""}`,
        href: `/tugas?id=${t.id || ""}`,
        badge: t.severity || "Sedang",
        searchKeys: keys,
      });
    });

    // 4. Dynamic Sales Invoices (Record Penjualan & Catatan Faktur Spesifik)
    (salesDocs || []).forEach((s) => {
      if (!s) return;
      const num = String(s.number || "Faktur");
      const cust = String(s.customer || "Pelanggan");
      const total = Number(s.total) || 0;
      const itemNames = Array.isArray((s as any).items)
        ? (s as any).items.map((i: any) => String(i?.name || "")).filter(Boolean).join(" ")
        : "";
      const keys = [
        num,
        cust,
        String(s.status || ""),
        String(s.tag || ""),
        String(s.paymentNote || ""),
        itemNames,
        String(total),
      ].filter((k) => k && k.trim().length > 0);

      list.push({
        id: `sales-${s.id || num}`,
        category: "Penjualan",
        title: `${num} - ${cust}`,
        subtitle: `Faktur Penjualan senilai ${formatIDR(total)} (${s.status || "Draft"}) • Jatuh Tempo ${s.dueDate || s.date || "-"}${s.paymentNote ? ` • Catatan: "${s.paymentNote}"` : ""}`,
        href: `/dokumen?id=${encodeURIComponent(num)}`,
        badge: s.status || "Draft",
        searchKeys: keys,
      });
    });

    // 5. Dynamic Purchase Orders & Bills (Record Pembelian & Catatan Tagihan Spesifik)
    (purchaseDocs || []).forEach((p) => {
      if (!p) return;
      const num = String(p.number || "PO");
      const vnd = String(p.vendor || "Vendor");
      const total = Number(p.total) || 0;
      const itemNames = Array.isArray(p.items)
        ? p.items.map((i: any) => String(i?.name || "")).filter(Boolean).join(" ")
        : "";
      const keys = [
        num,
        vnd,
        String(p.status || ""),
        String(p.paymentNote || ""),
        itemNames,
        String(total),
      ].filter((k) => k && k.trim().length > 0);

      list.push({
        id: `purch-${p.id || num}`,
        category: "Pembelian",
        title: `${num} - ${vnd}`,
        subtitle: `PO / Tagihan senilai ${formatIDR(total)} (${p.status || "Draft"}) • Tanggal ${p.date || "-"}${p.paymentNote ? ` • Catatan: "${p.paymentNote}"` : ""}`,
        href: `/dokumen?id=${encodeURIComponent(num)}`,
        badge: p.status || "Draft",
        searchKeys: keys,
      });
    });

    // 6. Dynamic Bank Mutations (Record Mutasi Kas & Bank Spesifik)
    (bankMutations || []).forEach((m) => {
      if (!m) return;
      const idStr = String(m.id || "MUT");
      const desc = String(m.description || "Mutasi Bank");
      const amount = Number(m.amount) || 0;
      const keys = [
        idStr,
        desc,
        String(m.accountId || ""),
        String(m.direction || ""),
        String(m.status || ""),
        String(amount),
        String(m.date || ""),
      ].filter((k) => k && k.trim().length > 0);

      list.push({
        id: `mut-${idStr}`,
        category: "Kas & Bank",
        title: `${idStr} - ${desc}`,
        subtitle: `${m.accountId || "Rekening Kas/Bank"} • ${m.direction === "CR" ? "Masuk (+)" : "Keluar (-)"} ${formatIDR(amount)} (${m.status || "Pending"}) • Tanggal: ${m.date || "-"}`,
        href: m.matchedDoc
          ? `/dokumen?id=${encodeURIComponent(m.matchedDoc)}`
          : `/kas-bank?tab=mutasi&search=${encodeURIComponent(desc || idStr)}`,
        badge: m.direction === "CR" ? "Masuk" : "Keluar",
        searchKeys: keys,
      });
    });

    // 7. Dynamic Giro & Cheques (Cek & Giro Mundur Spesifik)
    (giroDocs || []).forEach((g) => {
      if (!g) return;
      const noStr = String(g.no || "BG");
      const party = String(g.party || "Pihak Terkait");
      const amount = Number(g.amount) || 0;
      const keys = [
        noStr,
        party,
        String(g.doc || ""),
        String(g.type || ""),
        String(g.status || ""),
        String(amount),
        String(g.dueDate || ""),
      ].filter((k) => k && k.trim().length > 0);

      list.push({
        id: `giro-${g.id || noStr}`,
        category: "Giro",
        title: `${noStr} - ${party}`,
        subtitle: `Bilyet Giro ${g.type || ""} senilai ${formatIDR(amount)} • Terkait: ${g.doc || "-"} • Jatuh Tempo ${g.dueDate || "-"} (${g.status || "-"})`,
        href: `/dokumen?id=${encodeURIComponent(noStr)}`,
        badge: g.status || "Pending",
        searchKeys: keys,
      });
    });

    // 8. Dynamic Work Orders (Surat Perintah Kerja Produksi Spesifik)
    (workOrders || []).forEach((wo) => {
      if (!wo) return;
      const numStr = String(wo.woNumber || "SPK");
      const prod = String(wo.product || "Produk");
      const target = Number(wo.qtyTarget) || 0;
      const keys = [
        numStr,
        prod,
        String(wo.bomLevel || ""),
        String(wo.status || ""),
        String(target),
      ].filter((k) => k && k.trim().length > 0);

      list.push({
        id: `wo-${numStr}`,
        category: "Inventori",
        title: `${numStr} - ${prod}`,
        subtitle: `SPK Target: ${target.toLocaleString("id-ID")} unit • BOM: ${wo.bomLevel || "-"} • Selesai: ${wo.qtyDone || 0} (${wo.status || "-"})`,
        href: `/dokumen?id=${encodeURIComponent(numStr)}`,
        badge: wo.status || "Proses",
        searchKeys: keys,
      });
    });

    // 8b. Dynamic Fulfillments (Surat Jalan & Delivery Order)
    (fulfillments || []).forEach((f: any) => {
      if (!f) return;
      const orderNum = String(f.orderNumber || f.id || "DO");
      const party = String(f.partyName || "Penerima");
      const total = Number(f.total) || 0;
      const keys = [
        orderNum,
        party,
        String(f.courier || ""),
        String(f.itemsDescription || ""),
        String(f.warehouse || ""),
        String(f.status || ""),
      ].filter((k) => k && k.trim().length > 0);

      list.push({
        id: `ful-${orderNum}`,
        category: "Pemenuhan",
        title: `${orderNum} - ${party}`,
        subtitle: `Surat Jalan / DO (${f.status || "Dikirim"}) • Kurir: ${f.courier || "Internal"} • ${f.itemsDescription || ""}`,
        href: `/dokumen?id=${encodeURIComponent(orderNum)}`,
        badge: f.status || "Dikirim",
        searchKeys: keys,
      });
    });

    // 9. Dynamic Vendors
    (vendors || []).forEach((v) => {
      if (!v) return;
      const name = String(v.name || "Vendor");
      const code = String(v.code || "-");
      const keys = [
        name,
        code,
        String(v.category || ""),
        String(v.phone || ""),
        String(v.email || ""),
      ].filter((k) => k && k.trim().length > 0);

      list.push({
        id: `vendor-${v.id || code}`,
        category: "Vendor",
        title: `${name} (${code})`,
        subtitle: `Kategori ${v.category || "Vendor"} • Telp: ${v.phone || v.email || "-"} • Pembayaran: ${v.paymentTerm || "Net 30"}`,
        href: `/vendor?search=${encodeURIComponent(name)}`,
        badge: v.status || "Aktif",
        searchKeys: keys,
      });
    });

    // 10. Dynamic Bank & Cash Accounts
    (bankAccounts || []).forEach((b) => {
      if (!b) return;
      const name = String(b.name || "Rekening");
      const code = String(b.code || "-");
      const balance = Number(b.balanceBank) || 0;
      const keys = [
        name,
        code,
        String(b.bankLabel || ""),
        String(b.type || ""),
        String(b.cardNumber || ""),
      ].filter((k) => k && k.trim().length > 0);

      list.push({
        id: `bank-${b.id || code}`,
        category: "Kas & Bank",
        title: `${name} (${code})`,
        subtitle: `${b.bankLabel || "Bank"} [${b.type || "Akun"}] • Saldo: ${formatIDR(balance)}${b.isFictional ? " • Sandbox/Fiktif" : ""}`,
        href: "/kas-bank",
        badge: b.currency || "IDR",
        searchKeys: keys,
      });
    });

    // 11. Dynamic Expenses
    (expenses || []).forEach((e) => {
      if (!e) return;
      const num = String(e.number || "EXP");
      const payee = String(e.payee || "Penerima");
      const amount = Number(e.amount) || 0;
      const keys = [
        num,
        payee,
        String(e.category || ""),
        String(e.tag || ""),
        String(amount),
      ].filter((k) => k && k.trim().length > 0);

      list.push({
        id: `exp-${e.id || num}`,
        category: "Biaya",
        title: `${num} - ${payee}`,
        subtitle: `${e.category || "Biaya"} • Tag: ${e.tag || "-"} • ${formatIDR(amount)} (${e.status || "Draft"})`,
        href: `/dokumen?id=${encodeURIComponent(num)}`,
        badge: e.category || "Biaya",
        searchKeys: keys,
      });
    });

    // 12. Dynamic Products / Inventory
    (products || []).forEach((prod) => {
      if (!prod) return;
      const sku = String(prod.sku || "-");
      const name = String(prod.name || "Produk");
      const totalStock = (Number(prod.stockJkt) || 0) + (Number(prod.stockSby) || 0) + (Number(prod.stockBdg) || 0);
      const price = Number(prod.price) || 0;
      const keys = [
        sku,
        name,
        String(prod.type || ""),
        String(prod.unit || ""),
      ].filter((k) => k && k.trim().length > 0);

      list.push({
        id: `prod-${sku}`,
        category: "Inventori",
        title: `${sku} - ${name}`,
        subtitle: `Total Stok: ${totalStock} ${prod.unit || "unit"} • Harga: ${formatIDR(price)} • Tipe: ${prod.type || "-"}`,
        href: `/inventori-produksi?search=${encodeURIComponent(sku)}`,
        badge: `${totalStock} ${prod.unit || "unit"}`,
        searchKeys: keys,
      });
    });

    // 13. Dynamic Chart of Accounts
    (coaAccounts || []).forEach((coa) => {
      if (!coa) return;
      const code = String(coa.code || "-");
      const name = String(coa.name || "Akun");
      const balance = Number(coa.balance) || 0;
      const keys = [
        code,
        name,
        String(coa.category || ""),
      ].filter((k) => k && k.trim().length > 0);

      list.push({
        id: `coa-${code}`,
        category: "Akuntansi",
        title: `${code} - ${name}`,
        subtitle: `Kategori: ${coa.category || "Akun"} • Saldo: ${formatIDR(balance)}`,
        href: `/akuntansi?search=${encodeURIComponent(code)}`,
        badge: coa.category || "CoA",
        searchKeys: keys,
      });
    });

    // 14. Dynamic Tax Records
    (taxRecords || []).forEach((t) => {
      if (!t) return;
      const doc = String(t.docNumber || "Pajak");
      const partner = String(t.partner || "Mitra");
      const dpp = Number(t.dpp) || 0;
      const taxAmount = Number(t.taxAmount) || 0;
      const keys = [
        doc,
        partner,
        String(t.type || ""),
        String(t.coretaxStatus || ""),
      ].filter((k) => k && k.trim().length > 0);

      list.push({
        id: `tax-${t.id || doc}`,
        category: "Pajak",
        title: `${doc} - ${partner}`,
        subtitle: `${t.type || "PPN"} • DPP: ${formatIDR(dpp)} • Pajak: ${formatIDR(taxAmount)} (${t.coretaxStatus || "Draft"})`,
        href: `/perpajakan?search=${encodeURIComponent(doc)}`,
        badge: t.type || "Pajak",
        searchKeys: keys,
      });
    });

    // 15. Dynamic Users & Profiles (Profil Staf & Otorisasi Pengguna)
    (authorizedUsers || []).forEach((u) => {
      if (!u || !u.email) return;
      const keys = [
        String(u.name || ""),
        String(u.email || ""),
        String(u.role || ""),
        String(u.department || ""),
        String(u.employeeId || ""),
      ].filter((k) => k.trim().length > 0);

      list.push({
        id: `user-${u.email}`,
        category: "Pengguna & Profil",
        title: `${u.name || u.email} (${u.role || "Staf"})`,
        subtitle: `Email: ${u.email} • ID: ${u.employeeId || "USR"} • Divisi: ${u.department || "Operasional"} • Status: ${u.active ? "Aktif" : "Nonaktif"}`,
        href: `/pengguna?email=${encodeURIComponent(u.email)}`,
        badge: u.role,
        searchKeys: keys,
      });
    });

    return list;
  }, [
    searchOpen,
    tasks,
    salesDocs,
    purchaseDocs,
    bankMutations,
    giroDocs,
    workOrders,
    fulfillments,
    vendors,
    bankAccounts,
    expenses,
    products,
    coaAccounts,
    taxRecords,
    authorizedUsers,
  ]);

  // Filtered search results based on query (Handles specific tasks, specific records & categories)
  const filteredSearchResults = useMemo(() => {
    try {
      const q = (searchQuery || "").trim().toLowerCase();
      if (!q) {
        // Suggest high-utility quick links when open with empty query, filtered by user authorization
        return (searchIndex || []).filter((item) => {
          if (!item) return false;
          if (item.href && !canAccessDocument(userRole, item.href)) return false;
          return ["s-all-notes", "p-tugas", "s-dash-hide", "s-reset", "s-vendor-add", "s-bank-mode", "p-jual", "p-beli", "p-kas", "p-lap"].includes(item.id);
        });
      }
      const baseResults = (searchIndex || [])
        .filter((item) => {
          if (!item) return false;
          // Filter out results targeting modules/documents unauthorized for this role
          if (item.href && !canAccessDocument(userRole, item.href)) return false;

          const title = String(item.title || "").toLowerCase();
          const subtitle = String(item.subtitle || "").toLowerCase();
          const category = String(item.category || "").toLowerCase();
          const badge = String(item.badge || "").toLowerCase();
          const matchTitle = title.includes(q);
          const matchSubtitle = subtitle.includes(q);
          const matchCategory = category.includes(q);
          const matchBadge = badge.includes(q);
          const matchKeys = Array.isArray(item.searchKeys) && item.searchKeys.some((k) => {
            if (k == null) return false;
            return String(k).toLowerCase().includes(q);
          });
          return matchTitle || matchSubtitle || matchCategory || matchBadge || matchKeys;
        })
        .sort((a, b) => {
          const aTitle = String(a?.title || "").toLowerCase();
          const bTitle = String(b?.title || "").toLowerCase();
          const aExact = aTitle.includes(q);
          const bExact = bTitle.includes(q);
          if (aExact && !bExact) return -1;
          if (!aExact && bExact) return 1;
          return 0;
        });

      const cleanUpper = searchQuery.trim().toUpperCase();
      const isDocumentCode =
        cleanUpper.startsWith("INV") ||
        cleanUpper.startsWith("PO") ||
        cleanUpper.startsWith("PR") ||
        cleanUpper.startsWith("SJ") ||
        cleanUpper.startsWith("DO") ||
        cleanUpper.startsWith("EXP") ||
        cleanUpper.startsWith("SPK") ||
        cleanUpper.startsWith("WO") ||
        cleanUpper.startsWith("BG") ||
        cleanUpper.startsWith("MUT") ||
        cleanUpper.includes("@");

      const hasExactDoc = baseResults.some(
        (r) =>
          r.title.toUpperCase().includes(cleanUpper) ||
          r.href.toUpperCase().includes(cleanUpper)
      );

      if ((isDocumentCode && !hasExactDoc) || (baseResults.length === 0 && cleanUpper.length >= 3)) {
        const directDocItem: SearchResultItem = {
          id: `direct-doc-action-${q}`,
          category: "Dokumen",
          title: `Dokumen "${cleanUpper}"`,
          subtitle: `Buka rincian dokumen /dokumen?id=${encodeURIComponent(cleanUpper)}`,
          href: `/dokumen?id=${encodeURIComponent(cleanUpper)}`,
          searchKeys: [q, "dokumen"],
        };
        return [directDocItem, ...baseResults].slice(0, 25);
      }

      return baseResults.slice(0, 25);
    } catch (err) {
      console.error("Error filtering search index:", err);
      return [];
    }
  }, [searchIndex, searchQuery, userRole]);

  const getCategoryBadgeClass = (category: string) => {
    switch (category) {
      case "Halaman":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "Tugas & Catatan":
        return "bg-indigo-50 text-indigo-700 border-indigo-200";
      case "Pengaturan":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "Penjualan":
        return "bg-sky-50 text-sky-700 border-sky-200";
      case "Pembelian":
        return "bg-purple-50 text-purple-700 border-purple-200";
      case "Vendor":
        return "bg-teal-50 text-teal-700 border-teal-200";
      case "Kas & Bank":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "Biaya":
        return "bg-rose-50 text-rose-700 border-rose-200";
      case "Giro":
        return "bg-cyan-50 text-cyan-700 border-cyan-200";
      case "Inventori":
        return "bg-orange-50 text-orange-700 border-orange-200";
      case "Akuntansi":
        return "bg-violet-50 text-violet-700 border-violet-200";
      case "Pajak":
        return "bg-lime-50 text-lime-700 border-lime-200";
      case "Pemenuhan":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "Dokumen":
        return "bg-blue-50 text-blue-700 border-blue-200";
      default:
        return "bg-slate-50 text-slate-700 border-slate-200";
    }
  };

  const handleSelectSearchResult = (item: SearchResultItem) => {
    if (!canAccessDocument(userRole, item.href)) {
      notify(`Akses dibatasi: Peran ${userRole} tidak memiliki izin membuka modul ini.`);
      return;
    }
    setSearchOpen(false);
    setSearchQuery("");
    notify(`Membuka: ${item.title}`);
    router.push(item.href);
  };

  // Keyboard shortcut Ctrl+K or Cmd+F to focus search input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        (e.key === "k" || e.key === "f" || e.key === "K" || e.key === "F")
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      }
      if (e.key === "Escape") {
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Click outside to close search popover
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const activeEntity =
    ENTITIES.find((e) => e.id === entityId) ?? ENTITIES[0];

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5 select-none">
      <div>
        {/* Official Asia Plastik SVG Logo */}
        <Link
          href="/"
          prefetch={true}
          onClick={() => {
            if (pathname !== "/") setIsNavigating(true);
          }}
          className="flex items-center gap-2.5 px-2 mb-6 group"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#0C4F7A] text-white shadow-md shadow-[#0C4F7A]/25 group-hover:bg-[#093D5E] transition-colors p-1.5 shrink-0">
            <AsiaPlastikMark className="h-full w-full" color="#FFFFFF" />
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-slate-900 group-hover:text-[#0C4F7A] transition-colors leading-tight">
              Asia Plastik
            </div>
            <div className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              Finance
            </div>
          </div>
        </Link>

        {/* Multi-Version / Workspace Switcher */}
        <WorkspaceSwitcher
          onNotify={notify}
          onSwitched={() => setMobileNavOpen(false)}
        />

        {/* Navigation Categories */}
        <nav className="space-y-5 overflow-y-auto max-h-[calc(100vh-275px)] pr-1">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((item) => {
              if (item.href === "/" && dashConfig?.showDashboardInSidebar === false) {
                return false;
              }
              return canAccessPath(userRole, item.href);
            });
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.label}>
                <div className="mb-2 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {group.label}
                </div>
                <div className="space-y-1">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const active =
                      item.href === "/"
                        ? pathname === "/"
                        : pathname.startsWith(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        prefetch={true}
                        onClick={() => {
                          setMobileNavOpen(false);
                          if (item.href !== pathname) {
                            setIsNavigating(true);
                          }
                        }}
                        className={`group relative flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                          active
                            ? "bg-slate-50 text-slate-900 font-bold"
                            : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                        }`}
                      >
                        {/* Active vertical blue accent bar on left edge (Image 2) */}
                        {active && (
                          <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-blue-600" />
                        )}

                        <div className="flex items-center gap-3">
                          <Icon
                            className={`h-4 w-4 transition-colors ${
                              active
                                ? "text-blue-600"
                                : "text-slate-400 group-hover:text-slate-600"
                            }`}
                          />
                          <span>{item.label}</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
      </div>

      {/* User profile card at bottom */}
      <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
        <Link
          href={`/pengguna?email=${encodeURIComponent(authorizedRecord?.email || "carlossusanto89@gmail.com")}`}
          className="flex items-center gap-2.5 min-w-0 flex-1 hover:opacity-80 transition-opacity p-1 -m-1 rounded-lg hover:bg-slate-50 group/usercard"
          title="Buka profil akun saya"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900 text-white font-bold text-xs ring-2 ring-slate-100 shadow-xs group-hover/usercard:ring-indigo-200">
            {authorizedRecord?.name ? authorizedRecord.name.charAt(0) : "C"}
          </div>
          <div className="min-w-0 text-left">
            <div className="truncate text-xs font-bold text-slate-900 group-hover/usercard:text-indigo-600 transition-colors">
              {authorizedRecord?.name ?? "Carlos Susanto"}
            </div>
            <div className="truncate text-[10px] text-slate-400 font-medium">
              {authorizedRecord?.role ?? "Owner / Administrator"}
            </div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => logout()}
          title="Keluar akun"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors ml-1 shrink-0"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </div>
  );

  return (
    <AppContext.Provider
      value={{ entityId, setEntityId, period, setPeriod, notify, previewPopup, confirmAction }}
    >
      {/* Instant route transition indicator */}
      {isNavigating && (
        <div className="fixed top-0 left-0 right-0 z-[9999] h-[3px] bg-blue-100/50 pointer-events-none overflow-hidden">
          <div className="h-full bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-400 animate-pulse w-full shadow-[0_0_12px_rgba(37,99,235,0.8)]" />
        </div>
      )}

      {/* Full screen edge-to-edge layout without outer padding or rounded window frame */}
      <div className="min-h-screen w-full bg-white flex text-slate-900 font-sans">
        <div className="w-full min-h-screen flex bg-white">
          {/* Desktop Sidebar */}
          <aside className="hidden w-60 shrink-0 border-r border-slate-100 lg:block bg-white">
            <div className="sticky top-0 h-screen">{SidebarContent}</div>
          </aside>

          {/* Mobile Sidebar */}
          {mobileNavOpen && (
            <div className="fixed inset-0 z-50 flex lg:hidden">
              <div
                className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs animate-fade-in"
                onClick={() => setMobileNavOpen(false)}
              />
              <div className="relative z-10 w-64 border-r border-slate-200 bg-white animate-slide-right">
                {SidebarContent}
              </div>
            </div>
          )}

          {/* Main workspace container */}
          <div className="flex min-w-0 flex-1 flex-col bg-white">
            {/* Top Navigation Bar matching Reference Image 2 */}
            <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-100 bg-white/95 backdrop-blur-md px-6 sm:px-8">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(true)}
                  className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden shadow-xs"
                  aria-label="Buka navigasi"
                >
                  <Menu className="h-4 w-4" />
                </button>

                {/* Pill Search bar matching Image 2: "Search transactions, accounts, reports... ⌘ F" */}
                <div ref={searchContainerRef} className="relative hidden sm:block">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onFocus={() => {
                      setSearchOpen(true);
                      setSelectedIndex(0);
                    }}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setSearchOpen(true);
                      setSelectedIndex(0);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "ArrowDown") {
                        e.preventDefault();
                        setSelectedIndex((prev) => (prev + 1) % (filteredSearchResults.length || 1));
                      } else if (e.key === "ArrowUp") {
                        e.preventDefault();
                        setSelectedIndex((prev) => (prev - 1 + filteredSearchResults.length) % (filteredSearchResults.length || 1));
                      } else if (e.key === "Enter") {
                        e.preventDefault();
                        if (filteredSearchResults.length > 0) {
                          const item = filteredSearchResults[selectedIndex] || filteredSearchResults[0];
                          handleSelectSearchResult(item);
                        } else if (searchQuery.trim()) {
                          const cleanUpper = searchQuery.trim().toUpperCase();
                          setSearchOpen(false);
                          setSearchQuery("");
                          notify(`Membuka dokumen: ${cleanUpper}`);
                          router.push(`/dokumen?id=${encodeURIComponent(cleanUpper)}`);
                        }
                      } else if (e.key === "Escape") {
                        setSearchOpen(false);
                        searchInputRef.current?.blur();
                      }
                    }}
                    placeholder="Cari transaksi, vendor, setting, rekening... (⌘F)"
                    className="w-72 sm:w-80 md:w-96 rounded-full border border-slate-200/80 bg-slate-50/70 py-2 pl-10 pr-12 text-xs font-medium text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none transition-all shadow-xs"
                  />
                  <div className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5 text-[10px] font-semibold text-slate-400">
                    <span>⌘</span>
                    <span>F</span>
                  </div>

                  {/* Universal Search Results Popover Dropdown */}
                  {searchOpen && (
                    <div className="absolute left-0 top-full mt-2 w-full min-w-[340px] sm:min-w-[440px] md:min-w-[500px] rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl z-50 animate-scale-in max-h-[460px] overflow-y-auto">
                      <div className="px-3 py-1.5 flex items-center justify-between text-[11px] font-semibold text-slate-400 border-b border-slate-100 mb-1">
                        <span>
                          {searchQuery.trim()
                            ? `Hasil Pencarian (${filteredSearchResults.length})`
                            : "Saran & Pintasan Cepat"}
                        </span>
                        <span className="text-[10px] hidden sm:inline">
                          Gunakan ↑ ↓ navigasi, ↵ enter, Esc tutup
                        </span>
                      </div>

                      {filteredSearchResults.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-500">
                          <p className="font-semibold text-slate-700">
                            Tidak ditemukan hasil untuk &ldquo;{searchQuery}&rdquo;
                          </p>
                          <p className="mt-1 text-[11px] text-slate-400">
                            Coba cari dengan nama vendor, nomor invoice/PO, akun bank, setting, atau modul.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          {filteredSearchResults.map((item, idx) => {
                            const isSelected = idx === selectedIndex;
                            return (
                              <Link
                                key={item.id}
                                href={item.href}
                                onMouseEnter={() => setSelectedIndex(idx)}
                                onClick={(e) => {
                                  if (!canAccessDocument(userRole, item.href)) {
                                    e.preventDefault();
                                    notify(`Akses dibatasi: Peran ${userRole} tidak memiliki izin membuka modul ini.`);
                                    return;
                                  }
                                  setSearchOpen(false);
                                  setSearchQuery("");
                                  notify(`Membuka: ${item.title}`);
                                }}
                                className={`w-full text-left flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors cursor-pointer ${
                                  isSelected
                                    ? "bg-blue-50/80 text-blue-900"
                                    : "hover:bg-slate-50 text-slate-900"
                                }`}
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2">
                                    <span
                                      className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${getCategoryBadgeClass(
                                        item.category
                                      )}`}
                                    >
                                      {item.category}
                                    </span>
                                    <span className="truncate text-xs font-bold text-slate-900">
                                      {item.title}
                                    </span>
                                    {item.badge && (
                                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-medium text-slate-600">
                                        {item.badge}
                                      </span>
                                    )}
                                  </div>
                                  <p className="truncate mt-0.5 text-[11px] text-slate-500">
                                    {item.subtitle}
                                  </p>
                                  <div className="mt-1 flex items-center gap-1.5 text-[10px] font-mono text-blue-600">
                                    <span className="text-slate-400 font-sans">Tautan:</span>
                                    <span className="truncate underline font-medium">{item.href}</span>
                                  </div>
                                </div>
                                <ArrowUpRight
                                  className={`h-4 w-4 shrink-0 transition-transform ${
                                    isSelected
                                      ? "text-blue-600 translate-x-0.5 -translate-y-0.5"
                                      : "text-slate-300"
                                  }`}
                                />
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Utility Icons & "+ Add Transactions" Button (Image 2) */}
              <div className="flex items-center gap-2.5">
                {activeWorkspaceId !== "default" && (
                  <div
                    className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-bold text-slate-700"
                    title={`Sedang aktif pada versi data: ${activeWorkspace.name}`}
                  >
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: activeWorkspace.color || "#059669" }}
                    />
                    <span className="max-w-[140px] truncate">{activeWorkspace.name}</span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => notify("Pesan & notifikasi email sistem dibuka.")}
                  className="hidden sm:flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition-colors shadow-2xs"
                  title="Pesan"
                >
                  <Mail className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setNotifOpen(true)}
                  className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition-colors shadow-2xs"
                  title="Notifikasi & Riwayat Aktivitas"
                >
                  <Bell className="h-4 w-4" />
                  {unifiedActivities.length > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-blue-600 px-1 text-[9px] font-bold text-white shadow-xs ring-2 ring-white animate-pulse">
                      {unifiedActivities.length > 99 ? "99+" : unifiedActivities.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleExportGlobalReport}
                  className="hidden sm:flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition-colors shadow-2xs"
                  title="Unduh / Ekspor Ringkasan Finansial CSV"
                >
                  <Download className="h-4 w-4" />
                </button>

                {/* Primary Pill Button "+ Add Transactions" */}
                {quickTransactionItems.length > 0 && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setQuickOpen((v) => !v)}
                      className="flex items-center gap-2 rounded-full bg-blue-600 px-4 sm:px-5 py-2 text-xs font-semibold text-white shadow-md shadow-blue-500/25 transition-all hover:bg-blue-700 active:scale-[0.98]"
                    >
                      <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                      <span>Add Transactions</span>
                    </button>

                    {quickOpen && (
                      <>
                        <div
                          className="fixed inset-0 z-10"
                          onClick={() => setQuickOpen(false)}
                        />
                        <div className="absolute right-0 z-20 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl animate-scale-in">
                          {quickTransactionItems.map((item) => (
                            <Link
                              key={item.href}
                              href={item.href}
                              prefetch={true}
                              onClick={() => {
                                setQuickOpen(false);
                                if (pathname !== item.path) setIsNavigating(true);
                              }}
                              className="block rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-blue-600 transition-colors"
                            >
                              {item.label}
                            </Link>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </header>

            {/* Page Canvas */}
            <main className="flex-1 p-6 sm:p-8 overflow-y-auto">
              {hasRouteAccess ? (
                <React.Fragment key={activeWorkspaceId}>{children}</React.Fragment>
              ) : (
                <div className="mx-auto mt-12 max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-500/20">
                    <ShieldAlert className="h-6 w-6" />
                  </div>
                  <h2 className="mt-4 text-base font-bold text-slate-900">
                    Akses Modul Dibatasi
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                    Peran <span className="font-semibold text-blue-600">{userRole}</span>{" "}
                    tidak memiliki izin membuka halaman ini.
                  </p>
                  <Link
                    href={fallbackHref}
                    className="mt-5 inline-block rounded-full bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition-colors"
                  >
                    Kembali ke Modul yang Diizinkan
                  </Link>
                </div>
              )}
            </main>
          </div>
        </div>

        {/* SlideDrawer: Notifikasi & Riwayat Seluruh Aktivitas */}
        <SlideDrawer
          open={notifOpen}
          onClose={() => setNotifOpen(false)}
          title="Notifikasi & Riwayat Aktivitas"
          subtitle={`Menampilkan seluruh aktivitas yang pernah tercatat (${unifiedActivities.length} peristiwa)`}
        >
          <div className="space-y-4">
            {/* Filter Pill Tabs & Export Action */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setNotifFilter("semua")}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                    notifFilter === "semua"
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  Semua ({unifiedActivities.length})
                </button>
                <button
                  type="button"
                  onClick={() => setNotifFilter("transaksi")}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                    notifFilter === "transaksi"
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  Transaksi (
                  {unifiedActivities.filter((a) => a.category === "transaksi").length}
                  )
                </button>
                <button
                  type="button"
                  onClick={() => setNotifFilter("sistem")}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                    notifFilter === "sistem"
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  Sistem (
                  {unifiedActivities.filter((a) => a.category === "sistem").length}
                  )
                </button>
              </div>

              <SecondaryButton
                className="px-2.5 py-1 text-xs"
                onClick={handleExportActivitiesCsv}
              >
                <Download className="h-3.5 w-3.5 text-blue-600" />
                <span>Unduh CSV</span>
              </SecondaryButton>
            </div>

            {/* List of activities */}
            {filteredActivities.length === 0 ? (
              <div className="py-12 text-center">
                <EmptyState
                  title="Belum Ada Riwayat Aktivitas"
                  description="Seluruh pencatatan penjualan, pembelian, mutasi kas/bank, dan perubahan otorisasi akan otomatis terekam dan muncul di sini."
                />
              </div>
            ) : (
              <div className="relative border-l-2 border-slate-100 pl-4 space-y-4 py-2 max-h-[calc(100vh-220px)] overflow-y-auto pr-1">
                {filteredActivities.map((act) => {
                  const target = act.targetUrl || "/";
                  return (
                    <div
                      key={act.id}
                      className="relative group cursor-pointer"
                      onClick={() => {
                        if (!canAccessDocument(userRole, target)) {
                          notify(`Akses dibatasi: Peran ${userRole} tidak memiliki izin membuka rekaman dokumen ini.`);
                          return;
                        }
                        setNotifOpen(false);
                        router.push(target);
                      }}
                      title="Klik untuk membuka rekaman / modul transaksi ini"
                    >
                      {/* Timeline dot */}
                      <div className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-blue-600 shadow-xs group-hover:scale-125 group-hover:bg-blue-700 transition-all" />

                      <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 hover:bg-white hover:border-blue-300 hover:shadow-md transition-all">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold border ${act.typeColor}`}
                          >
                            {act.module}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-mono text-slate-400">
                              {act.time}
                            </span>
                            <ArrowUpRight className="h-3 w-3 text-blue-500 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                          </div>
                        </div>

                        <p className="mt-1.5 text-xs font-medium text-slate-900 leading-snug group-hover:text-blue-900 transition-colors">
                          {act.action}
                        </p>

                        <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500 pt-1.5 border-t border-slate-100">
                          <span className="flex items-center gap-1.5">
                            {act.user.toLowerCase().includes("ai") || act.user.toLowerCase().includes("nala") ? (
                              <span className="inline-flex items-center gap-1 text-blue-600 font-semibold">
                                <Bot className="h-3 w-3" />
                                <span>{act.user}</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-slate-600">
                                <User className="h-3 w-3 text-slate-400" />
                                <span>{act.user}</span>
                              </span>
                            )}
                          </span>
                          <span className="inline-flex items-center gap-1 font-bold text-[10px] text-blue-600 group-hover:text-blue-700 bg-blue-50 group-hover:bg-blue-100/80 px-2 py-0.5 rounded-md transition-colors">
                            <span>Buka Rekaman</span>
                            <ArrowUpRight className="h-3 w-3" />
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </SlideDrawer>

        {/* Floating Toast Notification */}
        {toast && (
          <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-full border border-blue-200 bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-900 shadow-xl animate-fade-in">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-600" />
            <span>{toast}</span>
          </div>
        )}

        {/* Interactive Custom Page-Load Popup Modal Sequence */}
        {activePopupIndex !== null && currentPathQueue[activePopupIndex] && (() => {
          const popup = currentPathQueue[activePopupIndex];
          const isLast = activePopupIndex === currentPathQueue.length - 1;
          const totalInQueue = currentPathQueue.length;

          const toneConfig = {
            warning: {
              bg: "bg-amber-50",
              border: "border-amber-200",
              text: "text-amber-700",
              ring: "ring-amber-500/20",
              icon: AlertTriangle,
              badgeBg: "bg-amber-100 text-amber-800",
              defaultBadge: "Peringatan",
            },
            danger: {
              bg: "bg-rose-50",
              border: "border-rose-200",
              text: "text-rose-700",
              ring: "ring-rose-500/20",
              icon: AlertOctagon,
              badgeBg: "bg-rose-100 text-rose-800",
              defaultBadge: "Perhatian Khusus",
            },
            info: {
              bg: "bg-sky-50",
              border: "border-sky-200",
              text: "text-sky-700",
              ring: "ring-sky-500/20",
              icon: Info,
              badgeBg: "bg-sky-100 text-sky-800",
              defaultBadge: "Informasi Sistem",
            },
            success: {
              bg: "bg-emerald-50",
              border: "border-emerald-200",
              text: "text-emerald-700",
              ring: "ring-emerald-500/20",
              icon: CheckCircle2,
              badgeBg: "bg-emerald-100 text-emerald-800",
              defaultBadge: "Pengumuman",
            },
            announcement: {
              bg: "bg-purple-50",
              border: "border-purple-200",
              text: "text-purple-700",
              ring: "ring-purple-500/20",
              icon: Megaphone,
              badgeBg: "bg-purple-100 text-purple-800",
              defaultBadge: "Kabar Terbaru",
            },
          }[popup.iconTone || "info"] || {
            bg: "bg-sky-50",
            border: "border-sky-200",
            text: "text-sky-700",
            ring: "ring-sky-500/20",
            icon: Info,
            badgeBg: "bg-sky-100 text-sky-800",
            defaultBadge: "Informasi",
          };

          const ToneIcon = toneConfig.icon;

          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              {/* Backdrop */}
              <div
                className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity animate-fade-in"
                onClick={() => setActivePopupIndex(null)}
              />

              {/* Modal Container */}
              <div className="relative z-10 w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 sm:p-7 shadow-2xl transition-all animate-scale-in">
                {/* Header bar: badges & close */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${toneConfig.badgeBg}`}>
                      {popup.badgeText || toneConfig.defaultBadge}
                    </span>
                    {totalInQueue > 1 && (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                        Urutan {activePopupIndex + 1} dari {totalInQueue}
                      </span>
                    )}
                    <span className="text-[10px] text-slate-400">
                      {popup.targetPage === "all" ? "Semua Halaman" : `Target: ${popup.targetPage}`}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActivePopupIndex(null)}
                    className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                    title="Tutup Popup"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Content body with Icon */}
                <div className="mt-5 flex items-start gap-4">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${toneConfig.bg} ${toneConfig.text} ${toneConfig.border} ring-4 ${toneConfig.ring} shadow-xs`}
                  >
                    <ToneIcon className="h-6 w-6" />
                  </div>
                  <div className="flex-1 space-y-1.5">
                    <h3 className="text-base font-bold text-slate-900 leading-snug">
                      {popup.title}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                      {popup.message}
                    </p>
                  </div>
                </div>

                {/* Footer Controls & Next Sequence */}
                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div>
                    {totalInQueue > 1 && (
                      <button
                        type="button"
                        onClick={() => setActivePopupIndex(null)}
                        className="text-xs font-semibold text-slate-400 hover:text-slate-600 transition-colors"
                      >
                        Lewati Semua ({totalInQueue})
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {!isLast ? (
                      <button
                        type="button"
                        onClick={() => setActivePopupIndex(activePopupIndex + 1)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-700 active:scale-[0.98] transition-all"
                      >
                        <span>Lanjut ke #{activePopupIndex + 2}</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActivePopupIndex(null)}
                        className="rounded-full bg-blue-600 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-700 active:scale-[0.98] transition-all"
                      >
                        {popup.buttonText || "Saya Mengerti / Tutup"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Global Branded Confirmation Popup Modal */}
        {confirmModalState.isOpen && (
          <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-150">
            <div
              className="fixed inset-0"
              onClick={() => {
                confirmModalState.onCancel?.();
                setConfirmModalState((prev) => ({ ...prev, isOpen: false }));
              }}
            />
            <div className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-100 space-y-4 animate-in zoom-in-95 duration-150">
              <div className="flex items-start gap-3.5">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                    confirmModalState.isDanger
                      ? "bg-rose-50 text-rose-600 border border-rose-100"
                      : "bg-blue-50 text-blue-600 border border-blue-100"
                  }`}
                >
                  {confirmModalState.isDanger ? (
                    <AlertTriangle className="h-5 w-5" />
                  ) : (
                    <HelpCircle className="h-5 w-5" />
                  )}
                </div>
                <div className="flex-1 min-w-0 pt-0.5">
                  <h3 className="text-base font-bold text-slate-900 leading-snug">
                    {confirmModalState.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                    {confirmModalState.message}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    confirmModalState.onCancel?.();
                    setConfirmModalState((prev) => ({ ...prev, isOpen: false }));
                  }}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    confirmModalState.onCancel?.();
                    setConfirmModalState((prev) => ({ ...prev, isOpen: false }));
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-50 active:scale-[0.98] transition cursor-pointer"
                >
                  {confirmModalState.cancelText}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const action = confirmModalState.onConfirm;
                    setConfirmModalState((prev) => ({ ...prev, isOpen: false }));
                    action();
                  }}
                  className={`px-4 py-2.5 rounded-xl text-white font-bold text-xs shadow-sm active:scale-[0.98] transition cursor-pointer ${
                    confirmModalState.isDanger
                      ? "bg-rose-600 hover:bg-rose-700 shadow-rose-200"
                      : "bg-blue-600 hover:bg-blue-700 shadow-blue-200"
                  }`}
                >
                  {confirmModalState.confirmText}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Mandatory First-Time Terms & Regulations Gate */}
        <TermsGateModal />
      </div>
    </AppContext.Provider>
  );
}
