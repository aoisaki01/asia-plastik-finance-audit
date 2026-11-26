"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  Wallet,
  ArrowUpRight,
  Receipt,
  PiggyBank,
  TrendingUp,
  CreditCard,
  Plus,
  ArrowRight,
  Calendar,
  User,
  SlidersHorizontal,
  Download,
  CheckCircle2,
  Share2,
  Clock,
  Layers,
  ChevronDown,
  Trash2,
  Landmark,
  Check,
  AlertCircle,
  FileText,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Edit3,
  BarChart2,
  Table as TableIcon,
  Filter,
  ExternalLink,
  PieChart,
  MoveUp,
  MoveDown,
  Layout,
  Settings,
  EyeOff,
} from "lucide-react";
import {
  BANK_ACCOUNTS,
  BANK_MUTATIONS,
  PURCHASE_DOCS,
  SALES_DOCS,
  EXPENSES,
  BUDGET_ROWS,
  WORK_ORDERS,
  BankAccount,
  SalesDoc,
  PurchaseDoc,
  BankMutation,
  ExpenseItem,
  BudgetRow,
  WorkOrderItem,
  TaskSeverity,
  TaskType,
  DashboardVisibilityConfig,
  DEFAULT_DASHBOARD_VISIBILITY,
} from "@/data/mock-data";
import { formatIDR, formatUSD } from "@/lib/format";
import { useAppContext } from "@/components/AppShell";
import { useRtdbState } from "@/lib/useRtdbState";
import { Modal, PrimaryButton, SecondaryButton, DatePicker } from "@/components/ui/Primitives";
import CurrencySelector, { formatCurrencyValue } from "@/components/CurrencySelector";

export interface LookerWidget {
  id: string;
  title: string;
  variable: "cashflow" | "sales" | "expenses" | "aging_ar" | "budget" | "inventory" | "health" | "production";
  chartType: "bar" | "line" | "donut" | "kpi" | "table";
  colSpan: 12 | 6 | 4;
  colorScheme: "blue" | "emerald" | "purple" | "amber" | "rose" | "indigo";
}

interface PersonalNote {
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

interface CurrencyRateItem {
  code: string;
  name: string;
  flag: string;
  rate: number;
  change: string;
  trend: "up" | "down";
}

const DEFAULT_CURRENCIES: CurrencyRateItem[] = [
  {
    code: "USD",
    name: "Dolar AS / IDR",
    flag: "🇺🇸",
    rate: 15720,
    change: "+0.15%",
    trend: "up",
  },
  {
    code: "EUR",
    name: "Euro / IDR",
    flag: "🇪🇺",
    rate: 16850,
    change: "-0.08%",
    trend: "down",
  },
];

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

const DEFAULT_PERSONAL_NOTES: PersonalNote[] = [
  {
    id: "note-001",
    title: "Review Anggaran Pembelian Mesin Extruder Baru",
    content: "Pastikan plafon anggaran Q4 mencukupi DP 30% dan vendor memberikan garansi servis 2 tahun.",
    createdAt: "13 Nov 2026",
    author: "Carlos Susanto",
    completed: false,
  },
  {
    id: "note-002",
    title: "Rekonsiliasi PPN Masa Oktober dengan DJP Coretax",
    content: "Cek selisih faktur masukan dan keluaran sebelum tanggal pelaporan 20 November.",
    createdAt: "13 Nov 2026",
    author: "Carlos Susanto",
    completed: true,
  },
];

export default function DashboardPage() {
  const { period, notify, confirmAction } = useAppContext();
  const [currencyMode, setCurrencyMode] = useState<string>("IDR");
  const [liveRates, setLiveRates] = useState<Record<string, number>>({
    USD: 1,
    IDR: 18232,
    JPY: 159.8,
    CNY: 6.685,
    EUR: 0.906,
    SGD: 1.288,
    MYR: 4.086,
    GBP: 0.756,
    AUD: 1.475,
    HKD: 7.846,
    KRW: 1336.2,
    THB: 33.88,
  });

  // Real data from Firebase RTDB
  const [accounts, setAccounts] = useRtdbState<BankAccount[]>(
    "bank_accounts",
    BANK_ACCOUNTS
  );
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
  const [mutations, setMutations] = useRtdbState<BankMutation[]>(
    "bank_mutations",
    BANK_MUTATIONS
  );
  const [budgets] = useRtdbState<BudgetRow[]>("budget_rows", BUDGET_ROWS);
  const [workOrders] = useRtdbState<WorkOrderItem[]>("work_orders", WORK_ORDERS);
  const [personalNotes, setPersonalNotes] = useRtdbState<PersonalNote[]>(
    "personal_notes",
    DEFAULT_PERSONAL_NOTES
  );
  const [currencies, setCurrencies] = useRtdbState<CurrencyRateItem[]>(
    "currency_market",
    DEFAULT_CURRENCIES
  );

  // Modals on Dashboard
  const [showAddAccountModal, setShowAddAccountModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [showAddNoteModal, setShowAddNoteModal] = useState(false);
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);
  const [showQuickTxModal, setShowQuickTxModal] = useState(false);

  // Form states for modals
  const [newAccCode, setNewAccCode] = useState("");
  const [newAccName, setNewAccName] = useState("");
  const [newAccBank, setNewAccBank] = useState("Bank BCA");
  const [newAccBalance, setNewAccBalance] = useState<number>(0);
  const [newAccCurrency, setNewAccCurrency] = useState<"IDR" | "USD">("IDR");

  const [fromAccId, setFromAccId] = useState("");
  const [toAccId, setToAccId] = useState("");
  const [transferAmount, setTransferAmount] = useState<number>(0);
  const [transferNote, setTransferNote] = useState("");

  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [noteSeverity, setNoteSeverity] = useState<TaskSeverity>("Sedang");
  const [noteType, setNoteType] = useState<TaskType>("Catatan Internal");
  const [noteDueDate, setNoteDueDate] = useState("");
  const [noteAssignee, setNoteAssignee] = useState("");
  const [noteRelatedDoc, setNoteRelatedDoc] = useState("");

  const [usdRateInput, setUsdRateInput] = useState(
    currencies.find((c) => c.code === "USD")?.rate ?? 15720
  );
  const [eurRateInput, setEurRateInput] = useState(
    currencies.find((c) => c.code === "EUR")?.rate ?? 16850
  );

  // Custom Date Range Filter States
  const [showDateRangeModal, setShowDateRangeModal] = useState(false);
  const [datePreset, setDatePreset] = useState<
    "bulan-ini" | "7-hari" | "30-hari" | "tahun-ini" | "semua" | "custom"
  >("tahun-ini");
  const [customStartDate, setCustomStartDate] = useState("2026-01-01");
  const [customEndDate, setCustomEndDate] = useState("2026-12-31");
  const [displayDateLabel, setDisplayDateLabel] = useState("Tahun Berjalan (2026)");

  const handleSelectPreset = (preset: typeof datePreset) => {
    setDatePreset(preset);
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, "0");
    const d = String(today.getDate()).padStart(2, "0");
    const todayStr = `${y}-${m}-${d}`;

    if (preset === "bulan-ini") {
      setCustomStartDate(`${y}-${m}-01`);
      setCustomEndDate(`${y}-${m}-31`);
      setDisplayDateLabel(`Bulan Ini (${m}/${y})`);
      setShowDateRangeModal(false);
      notify(`Filter periode: Bulan Ini (${y}-${m}-01 s/d ${y}-${m}-31)`);
    } else if (preset === "7-hari") {
      const past7 = new Date(Date.now() - 7 * 86400000);
      const past7Str = past7.toISOString().split("T")[0];
      setCustomStartDate(past7Str);
      setCustomEndDate(todayStr);
      setDisplayDateLabel(`7 Hari Terakhir (${past7Str} - ${todayStr})`);
      setShowDateRangeModal(false);
      notify(`Filter periode: 7 Hari Terakhir (${past7Str} s/d ${todayStr})`);
    } else if (preset === "30-hari") {
      const past30 = new Date(Date.now() - 30 * 86400000);
      const past30Str = past30.toISOString().split("T")[0];
      setCustomStartDate(past30Str);
      setCustomEndDate(todayStr);
      setDisplayDateLabel(`30 Hari Terakhir (${past30Str} - ${todayStr})`);
      setShowDateRangeModal(false);
      notify(`Filter periode: 30 Hari Terakhir (${past30Str} s/d ${todayStr})`);
    } else if (preset === "tahun-ini") {
      setCustomStartDate(`${y}-01-01`);
      setCustomEndDate(`${y}-12-31`);
      setDisplayDateLabel(`Tahun Berjalan 1 Jan ${y} - 31 Des ${y}`);
      setShowDateRangeModal(false);
      notify(`Filter periode: Tahun Berjalan (${y}-01-01 s/d ${y}-12-31)`);
    } else if (preset === "semua") {
      setCustomStartDate("2020-01-01");
      setCustomEndDate("2030-12-31");
      setDisplayDateLabel("Semua Periode Transaksi");
      setShowDateRangeModal(false);
      notify("Filter periode: Menampilkan semua transaksi");
    }
  };

  // Dashboard Sub-Tab: "ringkasan" (default) vs "performa" vs "looker"
  const [dashConfig] = useRtdbState<DashboardVisibilityConfig>(
    "dashboard_visibility_config",
    DEFAULT_DASHBOARD_VISIBILITY
  );
  const [dashboardSubTab, setDashboardSubTab] = useState<"ringkasan" | "performa" | "looker">("ringkasan");

  // Auto-synchronize active sub-tab with user visibility settings
  useEffect(() => {
    if (!dashConfig) return;

    const ringkasanOk = dashConfig.showRingkasanTab !== false;
    const performaOk = dashConfig.showPerformaTab !== false;
    const lookerOk = dashConfig.showLookerTab !== false;

    // Check if current tab is hidden
    const isCurrentActiveVisible =
      (dashboardSubTab === "ringkasan" && ringkasanOk) ||
      (dashboardSubTab === "performa" && performaOk) ||
      (dashboardSubTab === "looker" && lookerOk);

    if (!isCurrentActiveVisible) {
      if (dashConfig.defaultTab === "ringkasan" && ringkasanOk) {
        setDashboardSubTab("ringkasan");
      } else if (dashConfig.defaultTab === "performa" && performaOk) {
        setDashboardSubTab("performa");
      } else if (dashConfig.defaultTab === "looker" && lookerOk) {
        setDashboardSubTab("looker");
      } else if (ringkasanOk) {
        setDashboardSubTab("ringkasan");
      } else if (performaOk) {
        setDashboardSubTab("performa");
      } else if (lookerOk) {
        setDashboardSubTab("looker");
      }
    }
  }, [dashConfig, dashboardSubTab]);

  const [lastUpdatedTime, setLastUpdatedTime] = useState<string>("15 Nov 2026, 00:27 (GMT+7)");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showAddDashboardModal, setShowAddDashboardModal] = useState(false);
  const [showCustomizeModal, setShowCustomizeModal] = useState(false);
  const [showAIAnalysisModal, setShowAIAnalysisModal] = useState(false);

  // Looker Studio Customizable Widgets
  const [customWidgets, setCustomWidgets] = useState<LookerWidget[]>([
    {
      id: "widget-1",
      title: "Tren Penjualan & Margin Bruto",
      variable: "sales",
      chartType: "line",
      colSpan: 6,
      colorScheme: "emerald",
    },
    {
      id: "widget-2",
      title: "Komposisi Beban Operasional Pabrik",
      variable: "expenses",
      chartType: "donut",
      colSpan: 6,
      colorScheme: "purple",
    },
    {
      id: "widget-3",
      title: "Analisis Umur Piutang Usaha (Aging AR)",
      variable: "aging_ar",
      chartType: "bar",
      colSpan: 12,
      colorScheme: "blue",
    },
    {
      id: "widget-4",
      title: "Plafon Anggaran vs Realisasi Biaya",
      variable: "budget",
      chartType: "bar",
      colSpan: 6,
      colorScheme: "amber",
    },
    {
      id: "widget-5",
      title: "Efisiensi Output Produksi & Work Order",
      variable: "production",
      chartType: "kpi",
      colSpan: 6,
      colorScheme: "indigo",
    },
  ]);

  // Form states for Looker Widget Builder
  const [builderTitle, setBuilderTitle] = useState("");
  const [builderVariable, setBuilderVariable] = useState<LookerWidget["variable"]>("sales");
  const [builderChartType, setBuilderChartType] = useState<LookerWidget["chartType"]>("bar");
  const [builderColSpan, setBuilderColSpan] = useState<LookerWidget["colSpan"]>(6);
  const [builderColorScheme, setBuilderColorScheme] = useState<LookerWidget["colorScheme"]>("blue");

  // Performa Bisnis: Arus Kas View States
  const [arusKasView, setArusKasView] = useState<"grafik" | "tabel">("grafik");
  const [arusKasFilterOpen, setArusKasFilterOpen] = useState(false);
  const [arusKasMonthsCount, setArusKasMonthsCount] = useState<6 | 12>(6);
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);

  // Performa Bisnis: Penjualan & Pembelian Filter States
  const [salesPerformaPeriod, setSalesPerformaPeriod] = useState<"bulan-ini" | "bulan-lalu" | "tahun-ini" | "semua">("bulan-ini");
  const [purchasePerformaPeriod, setPurchasePerformaPeriod] = useState<"bulan-ini" | "bulan-lalu" | "tahun-ini" | "semua">("bulan-ini");

  // Drilldown Info Modal ("Dapatkan info lebih lanjut")
  const [drilldownModal, setDrilldownModal] = useState<{
    open: boolean;
    title: string;
    subtitle: string;
    type: "sales" | "purchases";
    category: "unpaid" | "overdue" | "paid";
    items: any[];
    total: number;
  }>({
    open: false,
    title: "",
    subtitle: "",
    type: "sales",
    category: "unpaid",
    items: [],
    total: 0,
  });

  const handleManualRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      const now = new Date();
      const day = String(now.getDate()).padStart(2, "0");
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
      const mon = monthNames[now.getMonth()];
      const yr = now.getFullYear();
      const hrs = String(now.getHours()).padStart(2, "0");
      const mins = String(now.getMinutes()).padStart(2, "0");
      setLastUpdatedTime(`${day} ${mon} ${yr}, ${hrs}:${mins} (GMT+7)`);
      setIsRefreshing(false);
      notify("Dashboard berhasil diperbarui dengan data transaksi terbaru.");
    }, 600);
  };

  const handleApplyCustomDate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customStartDate || !customEndDate) return;
    if (customStartDate > customEndDate) {
      notify("Tanggal awal tidak boleh lebih besar dari tanggal akhir.");
      return;
    }
    setDatePreset("custom");
    setDisplayDateLabel(`${customStartDate} s/d ${customEndDate}`);
    setShowDateRangeModal(false);
    notify(`Rentang tanggal aktif: ${customStartDate} s/d ${customEndDate}`);
  };

  const [currencySyncing, setCurrencySyncing] = useState(false);
  const [lastCurrencySync, setLastCurrencySync] = useState<string>("Memuat...");

  const fetchLiveRates = async (showToast = false) => {
    try {
      setCurrencySyncing(true);
      const res = await fetch("https://open.er-api.com/v6/latest/USD");
      if (!res.ok) throw new Error("Gagal mengambil data kurs.");
      const data = await res.json();
      if (data && data.rates && data.rates.IDR) {
        setLiveRates(data.rates);
        const idrRate = Math.round(data.rates.IDR);
        const eurRate = Math.round(data.rates.IDR / (data.rates.EUR || 0.9));
        const jpyRate = Math.round(data.rates.IDR / (data.rates.JPY || 159));
        const cnyRate = Math.round(data.rates.IDR / (data.rates.CNY || 6.68));
        const sgdRate = Math.round(data.rates.IDR / (data.rates.SGD || 1.28));

        const updated: CurrencyRateItem[] = [
          {
            code: "USD",
            name: "Dolar AS / IDR",
            flag: "🇺🇸",
            rate: idrRate,
            change: "+0.12%",
            trend: "up",
          },
          {
            code: "JPY",
            name: "Yen Jepang / IDR",
            flag: "🇯🇵",
            rate: jpyRate,
            change: "+0.04%",
            trend: "up",
          },
          {
            code: "CNY",
            name: "Yuan Tiongkok / IDR",
            flag: "🇨🇳",
            rate: cnyRate,
            change: "-0.02%",
            trend: "down",
          },
          {
            code: "EUR",
            name: "Euro / IDR",
            flag: "🇪🇺",
            rate: eurRate,
            change: "-0.05%",
            trend: "down",
          },
          {
            code: "SGD",
            name: "Dolar Singapura / IDR",
            flag: "🇸🇬",
            rate: sgdRate,
            change: "+0.08%",
            trend: "up",
          },
        ];

        setCurrencies(updated);
        setUsdRateInput(idrRate);
        setEurRateInput(eurRate);
        const now = new Date();
        const timeStr = `${now.getHours().toString().padStart(2, "0")}:${now
          .getMinutes()
          .toString()
          .padStart(2, "0")} WIB`;
        setLastCurrencySync(timeStr);
        if (showToast) {
          notify(
            `Kurs realtime berhasil diperbarui (USD: Rp ${idrRate.toLocaleString(
              "id-ID"
            )}).`
          );
        }
      }
    } catch (err) {
      console.error("Live currency fetch error:", err);
      setLastCurrencySync("Offline (Cache)");
      if (showToast) {
        notify("Gagal memperbarui kurs dari API online, menggunakan cache lokal.");
      }
    } finally {
      setCurrencySyncing(false);
    }
  };

  useEffect(() => {
    fetchLiveRates(false);
  }, []);

  const safeAccounts = Array.isArray(accounts) ? accounts : [];
  const safeSales = Array.isArray(salesDocs) ? salesDocs : [];
  const safePurchases = Array.isArray(purchaseDocs) ? purchaseDocs : [];
  const safeExpenses = Array.isArray(expenses) ? expenses : [];
  const safeMutations = Array.isArray(mutations) ? mutations : [];
  const safeNotes = Array.isArray(personalNotes) ? personalNotes : [];

  const usdRate = currencies.find((c) => c.code === "USD")?.rate || 15720;

  // Dynamic calculations from real Firebase RTDB with date range filter
  const isDateInRange = (dateStr?: string) => {
    if (!dateStr) return true;
    if (datePreset === "semua") return true;
    return dateStr >= customStartDate && dateStr <= customEndDate;
  };

  const filteredSales = useMemo(() => {
    return safeSales.filter((d) => isDateInRange(d.date));
  }, [safeSales, customStartDate, customEndDate, datePreset]);

  const filteredPurchases = useMemo(() => {
    return safePurchases.filter((d) => isDateInRange(d.date));
  }, [safePurchases, customStartDate, customEndDate, datePreset]);

  const filteredExpenses = useMemo(() => {
    return safeExpenses.filter((e) => isDateInRange(e.date));
  }, [safeExpenses, customStartDate, customEndDate, datePreset]);

  const filteredMutations = useMemo(() => {
    return safeMutations.filter((m) => isDateInRange(m.date));
  }, [safeMutations, customStartDate, customEndDate, datePreset]);

  const cashBalanceIDR = safeAccounts.reduce(
    (sum, a) =>
      sum + (a.currency === "IDR" ? (a.balanceBank || 0) : (a.balanceBank || 0) * usdRate),
    0
  );
  const cashBalanceUSD = cashBalanceIDR > 0 ? cashBalanceIDR / usdRate : 0;

  const formatMoney = (amountIDR: number, compact = false) => {
    if (currencyMode === "IDR") {
      return formatIDR(amountIDR, compact);
    }
    const idrRate = liveRates["IDR"] || usdRate || 18232;
    const targetRate = liveRates[currencyMode] || (currencyMode === "USD" ? 1 : 1);
    const converted = (amountIDR / idrRate) * targetRate;
    return formatCurrencyValue(converted, currencyMode);
  };

  const totalSalesGross = filteredSales.reduce((sum, d) => sum + (d.total || 0), 0);
  const incomePaid = filteredSales.reduce((sum, d) => sum + (d.paid || 0), 0);
  const incomeUnpaid = filteredSales.reduce(
    (sum, d) => sum + Math.max(0, (d.total || 0) - (d.paid || 0)),
    0
  );
  const totalSalesRevenue = totalSalesGross;

  const paidSalesCount = filteredSales.filter(
    (d) => d.status === "Lunas" || (d.paid >= d.total && d.total > 0)
  ).length;
  const unpaidSalesCount = filteredSales.filter(
    (d) => d.status !== "Lunas" && (d.total - d.paid > 0)
  ).length;

  const incomePaidPct =
    totalSalesGross > 0 ? Math.round((incomePaid / totalSalesGross) * 100) : 0;
  const incomeUnpaidPct = totalSalesGross > 0 ? 100 - incomePaidPct : 0;

  const totalPurchaseCost = filteredPurchases.reduce((sum, d) => sum + (d.paid || d.total || 0), 0);
  const totalExpenseCost = filteredExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  const totalOutflow = totalPurchaseCost + totalExpenseCost;
  const netProfit = incomePaid - totalOutflow;

  const profitMarginPct =
    incomePaid > 0
      ? ((netProfit / incomePaid) * 100).toFixed(1)
      : totalSalesGross > 0
      ? (((totalSalesGross - totalOutflow) / totalSalesGross) * 100).toFixed(1)
      : "0.0";

  const unreconciledMutations = safeMutations.filter(
    (m) => m.status !== "Terekonsiliasi"
  );

  const pendingApprovals = useMemo(() => {
    return [
      ...safeSales
        .filter((d) => d.status === "Butuh Persetujuan")
        .map((d) => ({
          id: d.id,
          doc: d.number,
          module: "Penjualan",
          party: d.customer,
          amount: d.total,
          href: "/penjualan",
        })),
      ...safePurchases
        .filter((d) => d.status === "Menunggu Approval")
        .map((d) => ({
          id: d.id,
          doc: d.number,
          module: "Pembelian",
          party: d.vendor,
          amount: d.total,
          href: "/pembelian",
        })),
      ...safeExpenses
        .filter((e) => e.status === "Butuh Persetujuan")
        .map((e) => ({
          id: e.id,
          doc: e.number,
          module: "Biaya & Operasional",
          party: e.payee,
          amount: e.amount,
          href: "/biaya-anggaran",
        })),
    ];
  }, [safeSales, safePurchases, safeExpenses]);

  const totalPendingItems =
    pendingApprovals.length +
    unreconciledMutations.length +
    safeNotes.filter((n) => !n.completed).length;

  // Dynamic Top Spending Categories
  const spendingCategories = useMemo(() => {
    const map: Record<string, number> = {};
    safeExpenses.forEach((e) => {
      const cat = e.category || "Operasional Umum";
      map[cat] = (map[cat] || 0) + Number(e.amount || 0);
    });
    safePurchases.forEach((p) => {
      const cat = "Bahan Baku & Pemasok";
      map[cat] = (map[cat] || 0) + Number(p.total || 0);
    });
    const total = Object.values(map).reduce((s, v) => s + v, 0);
    return Object.entries(map)
      .map(([name, amount]) => ({
        name,
        amount,
        pct: total > 0 ? Math.round((amount / total) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [safeExpenses, safePurchases]);

  // Monthly stats calculated dynamically from transaction dates
  const monthlyStats = useMemo(() => {
    const months = [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ];

    const getMonthNum = (dStr?: string): number => {
      if (!dStr) return -1;
      const parts = dStr.split(/[-/]/);
      if (parts.length >= 3) {
        if (parts[0].length === 4) return parseInt(parts[1], 10);
        if (parts[2].length === 4) return parseInt(parts[1], 10);
      }
      return -1;
    };

    return months.map((m, idx) => {
      const targetMonth = idx + 1;
      const monthSales = safeSales.filter((s) => getMonthNum(s.date) === targetMonth);
      const incomePaid = monthSales.reduce((sum, s) => sum + (s.paid || 0), 0);
      const incomeUnpaid = monthSales.reduce(
        (sum, s) => sum + Math.max(0, (s.total || 0) - (s.paid || 0)),
        0
      );
      const incomeGross = incomePaid + incomeUnpaid;
      const income = incomePaid > 0 ? incomePaid : incomeGross;

      const monthExpenses = safeExpenses.filter((e) => getMonthNum(e.date) === targetMonth);
      const monthPurchases = safePurchases.filter((p) => getMonthNum(p.date) === targetMonth);
      const outflow =
        monthExpenses.reduce((sum, e) => sum + (e.amount || 0), 0) +
        monthPurchases.reduce((sum, p) => sum + (p.paid || p.total || 0), 0);

      return {
        month: m,
        income,
        incomePaid,
        incomeUnpaid,
        incomeGross,
        outflow,
        net: income - outflow,
      };
    });
  }, [safeSales, safePurchases, safeExpenses]);

  // Interactive Scrubber & Timeline Range States (Jan = 0, Dec = 11)
  const [startMonthIdx, setStartMonthIdx] = useState<number>(0);
  const [endMonthIdx, setEndMonthIdx] = useState<number>(11);

  const activeMonthlyStats = useMemo(() => {
    return monthlyStats.slice(startMonthIdx, endMonthIdx + 1);
  }, [monthlyStats, startMonthIdx, endMonthIdx]);

  // Calculate raw maximum between income and outflow for the chart based on active slice
  const rawMaxVal = useMemo(() => {
    return Math.max(
      ...activeMonthlyStats.map((m) => Math.max(m.income || 0, m.outflow || 0)),
      1000000
    );
  }, [activeMonthlyStats]);

  // Round up to clean, legible intervals (e.g. 1M, 2M, 5M, 10M, 20M, 50M, 100M, 1B, 2B, etc.)
  const chartMaxVal = useMemo(() => {
    if (rawMaxVal <= 1000000) return 1000000;
    const magnitude = Math.pow(10, Math.floor(Math.log10(rawMaxVal)));
    const ratio = rawMaxVal / magnitude;
    let factor = 1;
    if (ratio <= 1) factor = 1;
    else if (ratio <= 1.25) factor = 1.25;
    else if (ratio <= 1.5) factor = 1.5;
    else if (ratio <= 2) factor = 2;
    else if (ratio <= 2.5) factor = 2.5;
    else if (ratio <= 5) factor = 5;
    else if (ratio <= 7.5) factor = 7.5;
    else factor = 10;
    return factor * magnitude;
  }, [rawMaxVal]);

  const peakMonthObj = useMemo(() => {
    if (activeMonthlyStats.length === 0) return null;
    const highest = activeMonthlyStats.reduce(
      (max, cur) => (cur.income > max.income ? cur : max),
      activeMonthlyStats[0]
    );
    return highest && highest.income > 0 ? highest : null;
  }, [activeMonthlyStats]);

  // Dynamic Calculations specifically powering Google Looker Studio Widgets
  const agingARData = useMemo(() => {
    const today = new Date("2026-11-15");
    const unpaidSales = safeSales.filter(
      (s) => s.status !== "Lunas" && (s.total - (s.paid || 0)) > 0
    );

    let bucket0to30 = 0;
    let bucket31to60 = 0;
    let bucket61to90 = 0;
    let bucketOver90 = 0;

    unpaidSales.forEach((s) => {
      const remaining = s.total - (s.paid || 0);
      const due = s.dueDate ? new Date(s.dueDate) : new Date(s.date);
      const diffDays = Math.floor((today.getTime() - due.getTime()) / (1000 * 3600 * 24));

      if (diffDays <= 30) {
        bucket0to30 += remaining;
      } else if (diffDays <= 60) {
        bucket31to60 += remaining;
      } else if (diffDays <= 90) {
        bucket61to90 += remaining;
      } else {
        bucketOver90 += remaining;
      }
    });

    const totalUnpaid = bucket0to30 + bucket31to60 + bucket61to90 + bucketOver90;
    const baseTotal = totalUnpaid > 0 ? totalUnpaid : 1;

    return {
      total: totalUnpaid,
      count: unpaidSales.length,
      unpaidList: unpaidSales,
      buckets: [
        {
          label: "0 - 30 Hari (Lancar)",
          amount: bucket0to30,
          pct: totalUnpaid > 0 ? Math.round((bucket0to30 / baseTotal) * 100) : 100,
          color: "bg-blue-600",
        },
        {
          label: "31 - 60 Hari (Perhatian)",
          amount: bucket31to60,
          pct: totalUnpaid > 0 ? Math.round((bucket31to60 / baseTotal) * 100) : 0,
          color: "bg-amber-500",
        },
        {
          label: "61 - 90 Hari (Peringatan)",
          amount: bucket61to90,
          pct: totalUnpaid > 0 ? Math.round((bucket61to90 / baseTotal) * 100) : 0,
          color: "bg-orange-500",
        },
        {
          label: "> 90 Hari (Kritis)",
          amount: bucketOver90,
          pct: totalUnpaid > 0 ? Math.round((bucketOver90 / baseTotal) * 100) : 0,
          color: "bg-rose-600",
        },
      ],
    };
  }, [safeSales]);

  const budgetVsActualData = useMemo(() => {
    const safeBudgetsList = Array.isArray(budgets) && budgets.length > 0 ? budgets : BUDGET_ROWS;
    const totalTarget = safeBudgetsList.reduce((acc, b) => acc + (b.budget || 0), 0);
    const totalActual = safeExpenses.reduce((acc, e) => acc + (e.amount || 0), 0);
    const remainingBudget = Math.max(0, totalTarget - totalActual);
    const overallPct = totalTarget > 0 ? Math.round((totalActual / totalTarget) * 100) : 0;

    const items = safeBudgetsList.map((b) => {
      const matchExpenses = safeExpenses
        .filter(
          (e) =>
            e.category.toLowerCase().includes(b.account.toLowerCase().slice(0, 8)) ||
            b.account.toLowerCase().includes(e.category.toLowerCase().slice(0, 8))
        )
        .reduce((sum, e) => sum + e.amount, 0);
      const actual = matchExpenses > 0 ? matchExpenses : b.actual || 0;
      const pct = b.budget > 0 ? Math.min(100, Math.round((actual / b.budget) * 100)) : 0;
      return {
        label: b.account,
        budget: b.budget,
        actual: actual,
        pct: pct,
        color: pct > 90 ? "bg-rose-500" : pct > 70 ? "bg-amber-500" : "bg-emerald-500",
      };
    });

    return {
      totalTarget,
      totalActual,
      remainingBudget,
      overallPct,
      items: items.slice(0, 4),
    };
  }, [budgets, safeExpenses]);

  const expenseCompositionData = useMemo(() => {
    const catMap: Record<string, number> = {};
    safeExpenses.forEach((e) => {
      const cat = e.category || "Operasional Umum";
      catMap[cat] = (catMap[cat] || 0) + (e.amount || 0);
    });

    const entries = Object.entries(catMap).sort((a, b) => b[1] - a[1]);
    const total = entries.reduce((s, [, amt]) => s + amt, 0);
    const baseTotal = total > 0 ? total : 1;

    const colors = ["#3B82F6", "#10B981", "#F59E0B", "#8B5CF6", "#EC4899", "#64748B"];
    const bgColors = ["bg-blue-500", "bg-emerald-500", "bg-amber-500", "bg-purple-500", "bg-pink-500", "bg-slate-500"];

    const slices = entries.slice(0, 4).map(([cat, amt], idx) => ({
      name: cat,
      amount: amt,
      pct: Math.round((amt / baseTotal) * 100),
      hex: colors[idx % colors.length],
      bg: bgColors[idx % bgColors.length],
    }));

    const remainingAmt = entries.slice(4).reduce((s, [, amt]) => s + amt, 0);
    if (remainingAmt > 0) {
      slices.push({
        name: "Beban Operasional Lainnya",
        amount: remainingAmt,
        pct: Math.max(1, Math.round((remainingAmt / baseTotal) * 100)),
        hex: colors[4],
        bg: bgColors[4],
      });
    }

    return {
      total,
      slices,
    };
  }, [safeExpenses]);

  const productionData = useMemo(() => {
    const list = Array.isArray(workOrders) && workOrders.length > 0 ? workOrders : WORK_ORDERS;
    const totalTarget = list.reduce((s, w) => s + (w.qtyTarget || 0), 0);
    const totalDone = list.reduce((s, w) => s + (w.qtyDone || 0), 0);
    const activeCount = list.filter((w) => w.status === "In Progress" || w.status === "Scheduled" || w.status === "Dalam Proses").length;
    const doneCount = list.filter((w) => w.status === "Done" || w.status === "Selesai").length;
    const onTimePct = totalTarget > 0 ? Math.round((totalDone / totalTarget) * 100) : 96.5;

    return {
      totalTarget,
      totalDone,
      activeCount,
      doneCount,
      onTimePct,
      workOrdersList: list,
    };
  }, [workOrders]);

  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);

  const handleSetMonthRange = (start: number, end: number) => {
    const s = Math.min(start, end);
    const e = Math.max(start, end);
    setStartMonthIdx(s);
    setEndMonthIdx(e);

    const year = 2026;
    const startM = String(s + 1).padStart(2, "0");
    const endM = String(e + 1).padStart(2, "0");
    const lastDay = new Date(year, e + 1, 0).getDate();

    const newStart = `${year}-${startM}-01`;
    const newEnd = `${year}-${endM}-${String(lastDay).padStart(2, "0")}`;

    setCustomStartDate(newStart);
    setCustomEndDate(newEnd);
    setDatePreset("custom");
    setDisplayDateLabel(`${MONTH_NAMES[s]} ${year} – ${MONTH_NAMES[e]} ${year}`);
  };

  const handleSpecificStartDate = (dateStr: string) => {
    setCustomStartDate(dateStr);
    setDatePreset("custom");
    setDisplayDateLabel(`${dateStr} s/d ${customEndDate}`);
    if (dateStr) {
      const parts = dateStr.split(/[-/]/);
      const m = parseInt(parts[1], 10) - 1;
      if (!isNaN(m) && m >= 0 && m <= 11) {
        setStartMonthIdx(Math.min(m, endMonthIdx));
      }
    }
  };

  const handleSpecificEndDate = (dateStr: string) => {
    setCustomEndDate(dateStr);
    setDatePreset("custom");
    setDisplayDateLabel(`${customStartDate} s/d ${dateStr}`);
    if (dateStr) {
      const parts = dateStr.split(/[-/]/);
      const m = parseInt(parts[1], 10) - 1;
      if (!isNaN(m) && m >= 0 && m <= 11) {
        setEndMonthIdx(Math.max(m, startMonthIdx));
      }
    }
  };

  // Performa Bisnis: Sales stats calculated dynamically from safeSales
  const salesStatsPerforma = useMemo(() => {
    const today = new Date();
    const curYear = today.getFullYear();
    const curMonth = today.getMonth() + 1;
    const prevMonth = curMonth === 1 ? 12 : curMonth - 1;
    const prevYear = curMonth === 1 ? curYear - 1 : curYear;
    const todayIso = today.toISOString().split("T")[0];

    const getMonthNum = (dStr?: string): { y: number; m: number } => {
      if (!dStr) return { y: 0, m: 0 };
      const parts = dStr.split(/[-/]/);
      if (parts.length >= 3) {
        if (parts[0].length === 4) return { y: parseInt(parts[0], 10), m: parseInt(parts[1], 10) };
        if (parts[2].length === 4) return { y: parseInt(parts[2], 10), m: parseInt(parts[1], 10) };
      }
      return { y: 0, m: 0 };
    };

    const targetList = safeSales.filter((s) => {
      if (salesPerformaPeriod === "semua") return true;
      const { y, m } = getMonthNum(s.date);
      if (salesPerformaPeriod === "bulan-ini") return y === curYear && m === curMonth;
      if (salesPerformaPeriod === "bulan-lalu") return y === prevYear && m === prevMonth;
      if (salesPerformaPeriod === "tahun-ini") return y === curYear;
      return true;
    });

    const activeList = targetList.length > 0 ? targetList : safeSales;

    const unpaidDocs = activeList.filter(
      (s) => s.status !== "Lunas" && (s.total || 0) - (s.paid || 0) > 0
    );
    const unpaidTotal = unpaidDocs.reduce(
      (sum, s) => sum + Math.max(0, (s.total || 0) - (s.paid || 0)),
      0
    );

    const overdueDocs = activeList.filter((s) => {
      const unpaid = (s.total || 0) - (s.paid || 0);
      if (unpaid <= 0) return false;
      if (s.status === "Jatuh Tempo") return true;
      if (s.dueDate && s.dueDate < todayIso) return true;
      return false;
    });
    const overdueTotal = overdueDocs.reduce(
      (sum, s) => sum + Math.max(0, (s.total || 0) - (s.paid || 0)),
      0
    );

    const paidDocs = activeList.filter(
      (s) => s.status === "Lunas" || (s.paid && s.paid >= s.total)
    );
    const paidTotal = paidDocs.reduce((sum, s) => sum + (s.paid || s.total || 0), 0);

    return {
      unpaidDocs,
      unpaidTotal,
      unpaidCount: unpaidDocs.length,
      overdueDocs,
      overdueTotal,
      overdueCount: overdueDocs.length,
      paidDocs,
      paidTotal,
      paidCount: paidDocs.length,
    };
  }, [safeSales, salesPerformaPeriod]);

  // Performa Bisnis: Purchase stats calculated dynamically from safePurchases
  const purchaseStatsPerforma = useMemo(() => {
    const today = new Date();
    const curYear = today.getFullYear();
    const curMonth = today.getMonth() + 1;
    const prevMonth = curMonth === 1 ? 12 : curMonth - 1;
    const prevYear = curMonth === 1 ? curYear - 1 : curYear;
    const todayIso = today.toISOString().split("T")[0];

    const getMonthNum = (dStr?: string): { y: number; m: number } => {
      if (!dStr) return { y: 0, m: 0 };
      const parts = dStr.split(/[-/]/);
      if (parts.length >= 3) {
        if (parts[0].length === 4) return { y: parseInt(parts[0], 10), m: parseInt(parts[1], 10) };
        if (parts[2].length === 4) return { y: parseInt(parts[2], 10), m: parseInt(parts[1], 10) };
      }
      return { y: 0, m: 0 };
    };

    const targetList = safePurchases.filter((p) => {
      if (purchasePerformaPeriod === "semua") return true;
      const { y, m } = getMonthNum(p.date);
      if (purchasePerformaPeriod === "bulan-ini") return y === curYear && m === curMonth;
      if (purchasePerformaPeriod === "bulan-lalu") return y === prevYear && m === prevMonth;
      if (purchasePerformaPeriod === "tahun-ini") return y === curYear;
      return true;
    });

    const activeList = targetList.length > 0 ? targetList : safePurchases;

    const unpaidDocs = activeList.filter(
      (p) => p.status !== "Lunas" && (p.total || 0) - (p.paid || 0) > 0
    );
    const unpaidTotal = unpaidDocs.reduce(
      (sum, p) => sum + Math.max(0, (p.total || 0) - (p.paid || 0)),
      0
    );

    const overdueDocs = activeList.filter((p) => {
      const unpaid = (p.total || 0) - (p.paid || 0);
      if (unpaid <= 0) return false;
      if (p.status === "Jatuh Tempo") return true;
      if (p.dueDate && p.dueDate < todayIso) return true;
      return false;
    });
    const overdueTotal = overdueDocs.reduce(
      (sum, p) => sum + Math.max(0, (p.total || 0) - (p.paid || 0)),
      0
    );

    const paidDocs = activeList.filter(
      (p) => p.status === "Lunas" || (p.paid && p.paid >= p.total)
    );
    const paidTotal = paidDocs.reduce((sum, p) => sum + (p.paid || p.total || 0), 0);

    return {
      unpaidDocs,
      unpaidTotal,
      unpaidCount: unpaidDocs.length,
      overdueDocs,
      overdueTotal,
      overdueCount: overdueDocs.length,
      paidDocs,
      paidTotal,
      paidCount: paidDocs.length,
    };
  }, [safePurchases, purchasePerformaPeriod]);

  // Performa Bisnis: Clustered Triple-Bar Cash Flow Data
  const cashFlowClustered = useMemo(() => {
    const sliceCount = arusKasMonthsCount;
    const end = 12;
    const start = Math.max(0, end - sliceCount);
    const rawSlice = monthlyStats.slice(start, end);

    const enriched = rawSlice.map((item) => {
      const kasMasuk = item.income || 0;
      const kasKeluar = item.outflow || 0;
      const netMovement = kasMasuk - kasKeluar;
      return {
        ...item,
        kasMasuk,
        kasKeluar,
        netMovement,
        netPositive: Math.max(0, netMovement),
      };
    });

    const maxVal = Math.max(
      ...enriched.map((e) => Math.max(e.kasMasuk, e.kasKeluar, Math.abs(e.netMovement))),
      1000000
    );

    const magnitude = Math.pow(10, Math.floor(Math.log10(maxVal)));
    const ratio = maxVal / magnitude;
    let factor = 1;
    if (ratio <= 1) factor = 1;
    else if (ratio <= 2) factor = 2;
    else if (ratio <= 5) factor = 5;
    else factor = 10;
    const chartMax = factor * magnitude;

    return {
      items: enriched,
      chartMax,
    };
  }, [monthlyStats, arusKasMonthsCount]);

  const handleExportCashflowTable = () => {
    let csv = "data:text/csv;charset=utf-8,";
    csv += "LAPORAN ARUS KAS (CASH FLOW) ASIA PLASTIK\r\n";
    csv += `Tanggal Unduh: ${new Date().toLocaleString("id-ID")}\r\n\r\n`;
    csv += "Bulan,Total Kas Masuk (IDR),Total Kas Keluar (IDR),Perpindahan Kas Bersih (IDR),Status\r\n";
    cashFlowClustered.items.forEach((c) => {
      const status = c.netMovement >= 0 ? "Surplus" : "Defisit";
      csv += `"${c.month}",${c.kasMasuk},${c.kasKeluar},${c.netMovement},"${status}"\r\n`;
    });
    const encoded = encodeURI(csv);
    const link = document.createElement("a");
    link.setAttribute("href", encoded);
    link.setAttribute("download", `Arus_Kas_Mekari_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    notify("Laporan arus kas berhasil diekspor ke format CSV.");
  };

  const formatYLabel = (val: number) => {
    if (val <= 0) return formatMoney(0);
    if (currencyMode === "IDR") {
      if (val >= 1_000_000_000) {
        const b = val / 1_000_000_000;
        return `Rp ${Number.isInteger(b) ? b : b.toFixed(1)} M`;
      }
      if (val >= 1_000_000) {
        const m = val / 1_000_000;
        return `Rp ${Number.isInteger(m) ? m : m.toFixed(0)} Jt`;
      }
      if (val >= 1_000) {
        const k = val / 1_000;
        return `Rp ${Number.isInteger(k) ? k : k.toFixed(0)} Rb`;
      }
      return `Rp ${val}`;
    } else {
      const idrRate = liveRates["IDR"] || usdRate || 18232;
      const targetRate = liveRates[currencyMode] || (currencyMode === "USD" ? 1 : 1);
      const converted = (val / idrRate) * targetRate;
      if (converted >= 1_000_000) {
        const m = converted / 1_000_000;
        return `${currencyMode} ${Number.isInteger(m) ? m : m.toFixed(1)}M`;
      }
      if (converted >= 1_000) {
        const k = converted / 1_000;
        return `${currencyMode} ${Number.isInteger(k) ? k : k.toFixed(0)}K`;
      }
      return formatCurrencyValue(converted, currencyMode);
    }
  };

  // Handle Add Bank Account
  const handleSaveAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccName.trim()) return;

    const newAcc: BankAccount = {
      id: `acc-${Date.now()}`,
      code: newAccCode.trim() || `1-${1000 + safeAccounts.length + 1}`,
      name: newAccName.trim(),
      type: "Bank",
      currency: newAccCurrency,
      cashlink: false,
      bankLabel: newAccBank,
      balanceBank: Number(newAccBalance) || 0,
      balanceBook: Number(newAccBalance) || 0,
      unreconciledCount: 0,
      lastSync: new Date().toISOString(),
    };

    setAccounts([...safeAccounts, newAcc]);
    setShowAddAccountModal(false);
    setNewAccName("");
    setNewAccCode("");
    setNewAccBalance(0);
    notify(`Rekening ${newAcc.name} berhasil ditambahkan ke sistem.`);
  };

  // Handle Transfer Funds
  const handleTransferFunds = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromAccId || !toAccId || transferAmount <= 0) {
      notify("Pilih rekening sumber, tujuan, dan nominal transfer.");
      return;
    }
    if (fromAccId === toAccId) {
      notify("Rekening sumber dan tujuan tidak boleh sama.");
      return;
    }

    const fromAcc = safeAccounts.find((a) => a.id === fromAccId);
    const toAcc = safeAccounts.find((a) => a.id === toAccId);
    if (!fromAcc || !toAcc) return;

    if (fromAcc.balanceBank < transferAmount) {
      notify(`Saldo ${fromAcc.name} tidak mencukupi untuk transfer.`);
      return;
    }

    const updated = safeAccounts.map((a) => {
      if (a.id === fromAccId) {
        return {
          ...a,
          balanceBank: a.balanceBank - transferAmount,
          balanceBook: a.balanceBook - transferAmount,
        };
      }
      if (a.id === toAccId) {
        return {
          ...a,
          balanceBank: a.balanceBank + transferAmount,
          balanceBook: a.balanceBook + transferAmount,
        };
      }
      return a;
    });

    const now = new Date().toISOString().split("T")[0];
    const newMutOut: BankMutation = {
      id: `mut-${Date.now()}-1`,
      date: now,
      description: `Transfer ke ${toAcc.name}: ${transferNote || "Internal"}`,
      amount: transferAmount,
      direction: "DB",
      status: "Terekonsiliasi",
    };
    const newMutIn: BankMutation = {
      id: `mut-${Date.now()}-2`,
      date: now,
      description: `Transfer dari ${fromAcc.name}: ${transferNote || "Internal"}`,
      amount: transferAmount,
      direction: "CR",
      status: "Terekonsiliasi",
    };

    setAccounts(updated);
    setMutations([newMutIn, newMutOut, ...safeMutations]);
    setShowTransferModal(false);
    setTransferAmount(0);
    setTransferNote("");
    notify(`Transfer ${formatIDR(transferAmount)} dari ${fromAcc.name} ke ${toAcc.name} berhasil.`);
  };

  // Handle Add Personal Task Note (same fields as /tugas)
  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim()) return;

    const newNote: PersonalNote = {
      id: `task-${Date.now().toString(36)}`,
      title: noteTitle.trim(),
      content: noteContent.trim() || "Catatan pengingat keuangan internal.",
      severity: noteSeverity,
      type: noteType,
      dueDate: noteDueDate || undefined,
      assignee: noteAssignee.trim() || undefined,
      relatedDoc: noteRelatedDoc.trim() || undefined,
      createdAt: `${new Date().getDate()} Nov 2026`,
      author: "Carlos Susanto",
      completed: false,
    };

    setPersonalNotes([newNote, ...safeNotes]);
    setShowAddNoteModal(false);
    setNoteTitle("");
    setNoteContent("");
    setNoteSeverity("Sedang");
    setNoteType("Catatan Internal");
    setNoteDueDate("");
    setNoteAssignee("");
    setNoteRelatedDoc("");
    notify(`Tugas '${newNote.title}' berhasil disimpan ke sistem.`);
  };

  // Handle Toggle Note Completed
  const handleToggleNote = (id: string) => {
    const updated = safeNotes.map((n) =>
      n.id === id ? { ...n, completed: !n.completed } : n
    );
    setPersonalNotes(updated);
    notify("Status catatan diperbarui.");
  };

  // Handle Delete Note
  const handleDeleteNote = (id: string) => {
    setPersonalNotes(safeNotes.filter((n) => n.id !== id));
    notify("Catatan dihapus.");
  };


  // Handle Update Currencies
  const handleSaveCurrencies = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = currencies.map((c) => {
      if (c.code === "USD") return { ...c, rate: Number(usdRateInput) || 15720 };
      if (c.code === "EUR") return { ...c, rate: Number(eurRateInput) || 16850 };
      return c;
    });
    setCurrencies(updated);
    setShowCurrencyModal(false);
    notify("Kurs valuta asing berhasil diperbarui di sistem.");
  };

  // Export Comprehensive Financial Overview
  const handleExportFinancialOverview = () => {
    let csv = "data:text/csv;charset=utf-8,";
    csv += "RINGKASAN EKSEKUTIF FINANSIAL ASIA PLASTIK\r\n";
    csv += `Periode Analisis: ${displayDateLabel}\r\n`;
    csv += `Tanggal Ekspor: ${new Date().toLocaleDateString("id-ID")}\r\n\r\n`;
    csv += "1. SALDO KAS & BANK TERKINI\r\n";
    csv += "Kode Akun,Nama Akun,Bank,Tipe,Mata Uang,Saldo Bank,Saldo Buku\r\n";
    safeAccounts.forEach((a) => {
      csv += `"${a.code}","${a.name}","${a.bankLabel}","${a.type}","${a.currency}",${a.balanceBank},${a.balanceBook}\r\n`;
    });
    csv += `Total Saldo Kas & Bank (IDR): ${cashBalanceIDR}\r\n\r\n`;
    csv += "2. PEMASUKAN & FAKTUR PENJUALAN (PERIODE INI)\r\n";
    csv += "Nomor Faktur,Tanggal,Pelanggan,Status,Total,Sudah Dibayar (Lunas),Sisa Piutang (Belum Lunas)\r\n";
    filteredSales.forEach((s) => {
      csv += `"${s.number}","${s.date}","${s.customer}","${s.status}",${s.total},${s.paid || 0},${Math.max(0, (s.total || 0) - (s.paid || 0))}\r\n`;
    });
    csv += `Total Omset Penjualan: ${totalSalesGross}\r\n`;
    csv += `Total Income Sudah Lunas: ${incomePaid}\r\n`;
    csv += `Total Income Belum Lunas (Piutang): ${incomeUnpaid}\r\n\r\n`;
    csv += "3. PENGELUARAN & PEMBELIAN VENDOR (PERIODE INI)\r\n";
    csv += "Nomor PO,Tanggal,Vendor,Status,Total\r\n";
    filteredPurchases.forEach((p) => {
      csv += `"${p.number}","${p.date}","${p.vendor}","${p.status}",${p.total}\r\n`;
    });
    csv += `Total Pembelian: ${totalPurchaseCost}\r\n\r\n`;
    csv += "4. BEBAN OPERASIONAL PABRIK (PERIODE INI)\r\n";
    csv += "Nomor Beban,Tanggal,Kategori,Penerima,Nominal\r\n";
    filteredExpenses.forEach((e) => {
      csv += `"${e.number}","${e.date}","${e.category}","${e.payee}",${e.amount}\r\n`;
    });
    csv += `Total Beban Operasional: ${totalExpenseCost}\r\n\r\n`;
    csv += `LABA BERSIH OPERASIONAL (NET PROFIT): ${netProfit}\r\n`;
    csv += `PROFIT MARGIN: ${profitMarginPct}%\r\n`;
    const encoded = encodeURI(csv);
    const link = document.createElement("a");
    link.setAttribute("href", encoded);
    link.setAttribute(
      "download",
      `Ringkasan_Overview_Asia_Plastik_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    notify("Laporan ringkasan finansial Asia Plastik berhasil diekspor ke CSV.");
  };

  const handleExportChartData = handleExportFinancialOverview;

  const getDefaultLookerTitle = (v: LookerWidget["variable"]): string => {
    switch (v) {
      case "sales": return "Tren Penjualan & Margin Bruto";
      case "expenses": return "Komposisi Beban Operasional Pabrik";
      case "cashflow": return "Arus Kas Masuk vs Keluar";
      case "aging_ar": return "Analisis Umur Piutang Usaha (Aging AR)";
      case "budget": return "Plafon Anggaran vs Realisasi Biaya";
      case "inventory": return "Valuasi Persediaan & Nilai Gudang";
      case "health": return "Rasio Likuiditas & Health Score";
      case "production": return "Performa Produksi & Output Pabrik";
    }
  };

  const handleAddLookerWidget = (e: React.FormEvent) => {
    e.preventDefault();
    const title = builderTitle.trim() || getDefaultLookerTitle(builderVariable);
    const newWidget: LookerWidget = {
      id: `widget-${Date.now()}`,
      title,
      variable: builderVariable,
      chartType: builderChartType,
      colSpan: builderColSpan,
      colorScheme: builderColorScheme,
    };
    setCustomWidgets((prev) => [...prev, newWidget]);
    setBuilderTitle("");
    notify(`Widget kustom "${title}" berhasil ditambahkan ke dashboard!`);
  };

  const handleDeleteLookerWidget = (id: string) => {
    setCustomWidgets((prev) => prev.filter((w) => w.id !== id));
    notify("Widget berhasil dihapus dari dashboard.");
  };

  const handleMoveLookerWidget = (index: number, direction: "up" | "down") => {
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= customWidgets.length) return;
    const copy = [...customWidgets];
    const temp = copy[index];
    copy[index] = copy[targetIdx];
    copy[targetIdx] = temp;
    setCustomWidgets(copy);
  };

  const handleResetLookerWidgets = () => {
    confirmAction({
      title: "Reset Tata Letak Widget",
      message: "Kembalikan tata letak widget kustom ke pengaturan awal?",
      confirmText: "Reset Pengaturan",
      cancelText: "Batal",
      isDanger: false,
      onConfirm: () => {
        setCustomWidgets([
        {
          id: "widget-1",
          title: "Tren Penjualan & Margin Bruto",
          variable: "sales",
          chartType: "line",
          colSpan: 6,
          colorScheme: "emerald",
        },
        {
          id: "widget-2",
          title: "Komposisi Beban Operasional Pabrik",
          variable: "expenses",
          chartType: "donut",
          colSpan: 6,
          colorScheme: "purple",
        },
        {
          id: "widget-3",
          title: "Analisis Umur Piutang Usaha (Aging AR)",
          variable: "aging_ar",
          chartType: "bar",
          colSpan: 12,
          colorScheme: "blue",
        },
        {
          id: "widget-4",
          title: "Plafon Anggaran vs Realisasi Biaya",
          variable: "budget",
          chartType: "bar",
          colSpan: 6,
          colorScheme: "amber",
        },
        {
          id: "widget-5",
          title: "Efisiensi Output Produksi & Work Order",
          variable: "production",
          chartType: "kpi",
          colSpan: 6,
          colorScheme: "indigo",
        },
      ]);
      notify("Widget kustom berhasil direset ke default.");
    },
  });
};

  const renderLookerWidgetCard = (w: LookerWidget, idx: number) => {
    const colClass =
      w.colSpan === 12
        ? "col-span-12"
        : w.colSpan === 6
        ? "col-span-12 lg:col-span-6"
        : "col-span-12 sm:col-span-6 lg:col-span-4";

    const colorBorder = {
      blue: "border-blue-100 hover:border-blue-200",
      emerald: "border-emerald-100 hover:border-emerald-200",
      purple: "border-purple-100 hover:border-purple-200",
      amber: "border-amber-100 hover:border-amber-200",
      rose: "border-rose-100 hover:border-rose-200",
      indigo: "border-indigo-100 hover:border-indigo-200",
    }[w.colorScheme] || "border-slate-100";

    const colorBadge = {
      blue: "bg-blue-50 text-blue-700 border-blue-200",
      emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
      purple: "bg-purple-50 text-purple-700 border-purple-200",
      amber: "bg-amber-50 text-amber-700 border-amber-200",
      rose: "bg-rose-50 text-rose-700 border-rose-200",
      indigo: "bg-indigo-50 text-indigo-700 border-indigo-200",
    }[w.colorScheme] || "bg-slate-50 text-slate-700 border-slate-200";

    const variableLabel: Record<LookerWidget["variable"], string> = {
      sales: "Penjualan",
      expenses: "Beban Operasional",
      cashflow: "Arus Kas",
      aging_ar: "Umur Piutang",
      budget: "Anggaran",
      inventory: "Persediaan",
      health: "Rasio Keuangan",
      production: "Produksi",
    };

    const chartTypeLabel: Record<LookerWidget["chartType"], string> = {
      bar: "Batang (Bar)",
      line: "Kurva (Line)",
      donut: "Proporsi (Donut)",
      kpi: "Kartu KPI",
      table: "Tabel Data",
    };

    return (
      <div
        key={w.id}
        className={`${colClass} rounded-3xl border bg-white p-5 shadow-xs transition-all hover:shadow-sm flex flex-col justify-between ${colorBorder}`}
      >
        <div>
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 mb-4">
            <div>
              <div className="flex items-center gap-1.5 flex-wrap mb-1">
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${colorBadge}`}>
                  {variableLabel[w.variable]}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                  {chartTypeLabel[w.chartType]}
                </span>
                <span className="text-[10px] text-slate-400 font-mono">
                  {w.colSpan} Col
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 tracking-tight leading-snug">
                {w.title}
              </h3>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleMoveLookerWidget(idx, "up")}
                disabled={idx === 0}
                className="h-7 w-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-700 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-50 transition-colors"
                title="Pindahkan ke atas / geser kiri"
              >
                <MoveUp className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => handleMoveLookerWidget(idx, "down")}
                disabled={idx === customWidgets.length - 1}
                className="h-7 w-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-700 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-50 transition-colors"
                title="Pindahkan ke bawah / geser kanan"
              >
                <MoveDown className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => handleDeleteLookerWidget(w.id)}
                className="h-7 w-7 rounded-lg border border-rose-200 bg-rose-50/40 hover:bg-rose-100 flex items-center justify-center text-rose-500 hover:text-rose-700 transition-colors ml-1"
                title="Hapus widget dari dashboard"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          </div>

          {/* Chart Content Body */}
          <div className="py-1">
            {/* Visual Type 1: KPI SCORECARD */}
            {w.chartType === "kpi" && (
              <div className="space-y-3">
                {w.variable === "sales" && (
                  <div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-black text-slate-900 num">{formatIDR(totalSalesGross)}</span>
                      <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        {incomePaidPct}% Terbayar
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{safeSales.length} faktur penjualan diterbitkan di sistem</p>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-100">
                      <div><span className="text-slate-400">Rata-rata Faktur:</span> <span className="font-bold text-slate-800">{formatIDR(safeSales.length > 0 ? Math.round(totalSalesGross / safeSales.length) : 0)}</span></div>
                      <div><span className="text-slate-400">Total Tertagih:</span> <span className="font-bold text-emerald-600">{formatIDR(incomePaid)}</span></div>
                    </div>
                  </div>
                )}

                {w.variable === "expenses" && (
                  <div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-black text-slate-900 num">{formatIDR(totalExpenseCost)}</span>
                      <span className="text-xs font-bold text-slate-600 bg-slate-50 px-2 py-0.5 rounded-full border border-slate-200">
                        {safeExpenses.length} Beban Tercatat
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">Total pengeluaran operasional pabrik dan logistik riil</p>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-100">
                      <div><span className="text-slate-400">Kategori Terbesar:</span> <span className="font-bold text-slate-800">{expenseCompositionData.slices[0]?.name || "Bahan Baku"} ({expenseCompositionData.slices[0]?.pct || 0}%)</span></div>
                      <div><span className="text-slate-400">Nominal:</span> <span className="font-bold text-slate-800">{formatIDR(expenseCompositionData.slices[0]?.amount || 0)}</span></div>
                    </div>
                  </div>
                )}

                {w.variable === "cashflow" && (
                  <div>
                    <div className="flex items-baseline justify-between">
                      <span className={`text-2xl font-black num ${netProfit >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                        {netProfit >= 0 ? "+" : ""}{formatIDR(netProfit)}
                      </span>
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${netProfit >= 0 ? "text-emerald-700 bg-emerald-50 border-emerald-200" : "text-rose-700 bg-rose-50 border-rose-200"}`}>
                        {netProfit >= 0 ? "Surplus Kas" : "Defisit Kas"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">Kas Masuk: {formatIDR(incomePaid)} · Kas Keluar: {formatIDR(totalOutflow)}</p>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-100">
                      <div><span className="text-slate-400">Total Saldo Bank:</span> <span className="font-bold text-blue-700">{formatIDR(cashBalanceIDR)}</span></div>
                      <div><span className="text-slate-400">Rasio Arus Kas:</span> <span className="font-bold text-emerald-600">{totalOutflow > 0 ? (incomePaid / totalOutflow).toFixed(2) + "x" : "Maksimal"}</span></div>
                    </div>
                  </div>
                )}

                {w.variable === "aging_ar" && (
                  <div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-black text-slate-900 num">{formatIDR(agingARData.total)}</span>
                      <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        {agingARData.buckets[0]?.pct || 0}% Lancar
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{agingARData.count} invoice penjualan menunggu pelunasan</p>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-100">
                      <div><span className="text-slate-400">Jatuh Tempo &lt;30hr:</span> <span className="font-bold text-amber-600">{formatIDR(agingARData.buckets[1]?.amount || 0)}</span></div>
                      <div><span className="text-slate-400">Kritis (&gt;60hr):</span> <span className="font-bold text-rose-600">{formatIDR((agingARData.buckets[2]?.amount || 0) + (agingARData.buckets[3]?.amount || 0))}</span></div>
                    </div>
                  </div>
                )}

                {w.variable === "budget" && (
                  <div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-black text-amber-700 num">{formatIDR(budgetVsActualData.remainingBudget)}</span>
                      <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                        {budgetVsActualData.overallPct}% Terpakai
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">Plafon Target: {formatIDR(budgetVsActualData.totalTarget)} · Realisasi: {formatIDR(budgetVsActualData.totalActual)}</p>
                    <div className="mt-3 w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div className="bg-amber-500 h-full rounded-full transition-all duration-300" style={{ width: `${Math.min(100, budgetVsActualData.overallPct)}%` }} />
                    </div>
                  </div>
                )}

                {w.variable === "inventory" && (
                  <div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-black text-slate-900 num">Rp 440.000.000</span>
                      <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">Turnover 4.8x</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">Valuasi stok biji plastik HDPE, PP, dan botol kemasan jadi</p>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-100">
                      <div><span className="text-slate-400">Bahan Baku:</span> <span className="font-bold text-slate-800">Rp 320.000.000</span></div>
                      <div><span className="text-slate-400">Produk Jadi:</span> <span className="font-bold text-slate-800">Rp 120.000.000</span></div>
                    </div>
                  </div>
                )}

                {w.variable === "health" && (
                  <div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-black text-emerald-700 num">94 / 100</span>
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">Kondisi Prima (AAA)</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">Current Ratio: 2.8x · Debt to Equity: 0.35x · Quick Ratio: 1.9x</p>
                    <div className="mt-3 w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div className="bg-emerald-500 h-full rounded-full" style={{ width: "94%" }} />
                    </div>
                  </div>
                )}

                {w.variable === "production" && (
                  <div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-black text-indigo-700 num">{productionData.totalDone.toLocaleString("id-ID")} Unit</span>
                      <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200">
                        Target {productionData.onTimePct}%
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">Total output produksi dari {productionData.workOrdersList.length} Work Order aktif</p>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-100">
                      <div><span className="text-slate-400">Total Target:</span> <span className="font-bold text-slate-800">{productionData.totalTarget.toLocaleString("id-ID")} Unit</span></div>
                      <div><span className="text-slate-400">Work Orders:</span> <span className="font-bold text-slate-800">{productionData.activeCount} Aktif / {productionData.doneCount} Selesai</span></div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Visual Type 2: LINE CHART */}
            {w.chartType === "line" && (() => {
              const displayStats = activeMonthlyStats.slice(-6);
              const maxVal = Math.max(...displayStats.map((m) => Math.max(m.income, m.outflow || 0)), 1000000);
              const width = 500;
              const paddingX = 40;
              const usableWidth = width - (paddingX * 2);
              const count = Math.max(displayStats.length, 1);

              const points = displayStats.map((m, i) => {
                const val = w.variable === "expenses" ? (m.outflow || 0) : m.income;
                const x = count > 1 ? paddingX + (i / (count - 1)) * usableWidth : width / 2;
                const y = 130 - (val / maxVal) * 105;
                return { x, y, label: m.month, val };
              });

              const pathD = points.length > 0
                ? points.reduce((acc, pt, i) => {
                    if (i === 0) return `M ${pt.x} ${pt.y}`;
                    const prev = points[i - 1];
                    const cx1 = prev.x + (pt.x - prev.x) / 2;
                    const cy1 = prev.y;
                    const cx2 = prev.x + (pt.x - prev.x) / 2;
                    const cy2 = pt.y;
                    return `${acc} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${pt.x} ${pt.y}`;
                  }, "")
                : "M 40 120 L 460 120";

              const areaD = points.length > 0
                ? `${pathD} L ${points[points.length - 1].x} 140 L ${points[0].x} 140 Z`
                : "M 40 120 L 460 120 Z";

              const firstPt = points[0];
              const peakPt = points.reduce((max, cur) => cur.val > max.val ? cur : max, points[0] || { val: 0, label: "-" });

              return (
                <div className="space-y-2">
                  <div className="h-44 w-full">
                    <svg viewBox="0 0 500 160" className="w-full h-full overflow-visible select-none">
                      <defs>
                        <linearGradient id={`grad-${w.id}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.35" />
                          <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>
                      {/* Gridlines */}
                      {[25, 60, 95, 130].map((y) => (
                        <line key={y} x1="20" y1={y} x2="480" y2={y} stroke="#F1F5F9" strokeWidth="1" strokeDasharray="3 3" />
                      ))}
                      {/* Area fill */}
                      <path d={areaD} fill={`url(#grad-${w.id})`} />
                      {/* Smooth Line */}
                      <path d={pathD} fill="none" stroke="#2563EB" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                      {/* Data points */}
                      {points.map((pt, i) => (
                        <g key={i}>
                          <circle cx={pt.x} cy={pt.y} r="4" fill="#FFFFFF" stroke="#2563EB" strokeWidth="2.5" />
                          <text x={pt.x} y="153" textAnchor="middle" fontSize="10" fill="#94A3B8" fontWeight="600">
                            {pt.label}
                          </text>
                        </g>
                      ))}
                    </svg>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
                    <span>{firstPt?.label ? `${firstPt.label}: ${formatIDR(firstPt.val)}` : "Mulai: Rp 0"}</span>
                    <span className="font-bold text-blue-600">
                      Puncak: {formatIDR(peakPt?.val || 0)} ({peakPt?.label || "-"})
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* Visual Type 3: DONUT CHART */}
            {w.chartType === "donut" && (() => {
              let donutItems: { name: string; amount: number; pct: number; colorHex: string; colorBg: string }[] = [];

              if (w.variable === "expenses") {
                donutItems = expenseCompositionData.slices.map((s) => ({
                  name: s.name,
                  amount: s.amount,
                  pct: s.pct,
                  colorHex: s.hex,
                  colorBg: s.bg,
                }));
              } else if (w.variable === "aging_ar") {
                donutItems = agingARData.buckets.map((b) => ({
                  name: b.label.split(" (")[0],
                  amount: b.amount,
                  pct: b.pct,
                  colorHex: b.color.includes("blue") ? "#2563EB" : b.color.includes("amber") ? "#F59E0B" : b.color.includes("orange") ? "#EA580C" : "#E11D48",
                  colorBg: b.color,
                }));
              } else if (w.variable === "budget") {
                donutItems = [
                  { name: "Realisasi Biaya", amount: budgetVsActualData.totalActual, pct: Math.min(100, budgetVsActualData.overallPct), colorHex: "#F59E0B", colorBg: "bg-amber-500" },
                  { name: "Sisa Kuota Anggaran", amount: budgetVsActualData.remainingBudget, pct: Math.max(0, 100 - budgetVsActualData.overallPct), colorHex: "#10B981", colorBg: "bg-emerald-500" },
                ];
              } else {
                donutItems = [
                  { name: "Faktur Lunas", amount: incomePaid, pct: incomePaidPct, colorHex: "#10B981", colorBg: "bg-emerald-500" },
                  { name: "Belum Lunas", amount: Math.max(0, totalSalesGross - incomePaid), pct: Math.max(0, 100 - incomePaidPct), colorHex: "#3B82F6", colorBg: "bg-blue-500" },
                ];
              }

              const C = 238.76;
              let accumulatedOffset = 0;

              return (
                <div className="flex flex-col sm:flex-row items-center justify-around gap-4 py-2">
                  <div className="relative h-36 w-36 flex items-center justify-center shrink-0">
                    <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                      <circle cx="50" cy="50" r="38" fill="none" stroke="#F1F5F9" strokeWidth="14" />
                      {donutItems.map((item, idx) => {
                        const dashLength = (item.pct / 100) * C;
                        const dashOffset = -accumulatedOffset;
                        accumulatedOffset += dashLength;
                        return (
                          <circle
                            key={idx}
                            cx="50"
                            cy="50"
                            r="38"
                            fill="none"
                            stroke={item.colorHex}
                            strokeWidth="14"
                            strokeDasharray={`${dashLength} ${C}`}
                            strokeDashoffset={dashOffset}
                            className="transition-all duration-500"
                          />
                        );
                      })}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-[10px] text-slate-400 font-bold uppercase">Total</span>
                      <span className="text-xs font-black text-slate-900 num">100%</span>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs w-full sm:w-auto">
                    {donutItems.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className={`h-2.5 w-2.5 rounded-full ${item.colorBg} shrink-0`} />
                        <span className="text-slate-600 truncate max-w-[140px]" title={item.name}>{item.name}</span>
                        <span className="font-bold text-slate-900 ml-auto pl-2">{item.pct}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* Visual Type 4: BAR CHART */}
            {w.chartType === "bar" && (() => {
              let barItems: { label: string; value: string; pct: number; color: string }[] = [];

              if (w.variable === "budget") {
                barItems = budgetVsActualData.items.map((b) => ({
                  label: b.label,
                  value: `${formatIDR(b.actual)} / ${formatIDR(b.budget)}`,
                  pct: b.pct,
                  color: b.color,
                }));
              } else if (w.variable === "aging_ar") {
                barItems = agingARData.buckets.map((b) => ({
                  label: b.label,
                  value: formatIDR(b.amount),
                  pct: b.pct,
                  color: b.color,
                }));
              } else if (w.variable === "expenses") {
                barItems = expenseCompositionData.slices.map((s) => ({
                  label: s.name,
                  value: formatIDR(s.amount),
                  pct: s.pct,
                  color: s.bg,
                }));
              } else if (w.variable === "production") {
                barItems = productionData.workOrdersList.slice(0, 4).map((wo) => {
                  const pct = wo.qtyTarget > 0 ? Math.min(100, Math.round((wo.qtyDone / wo.qtyTarget) * 100)) : 100;
                  return {
                    label: `${wo.product} (${wo.woNumber})`,
                    value: `${wo.qtyDone.toLocaleString("id-ID")} / ${wo.qtyTarget.toLocaleString("id-ID")} Unit`,
                    pct: pct,
                    color: pct >= 100 ? "bg-emerald-600" : "bg-indigo-600",
                  };
                });
              } else {
                const customerMap: Record<string, number> = {};
                safeSales.forEach((s) => {
                  customerMap[s.customer] = (customerMap[s.customer] || 0) + s.total;
                });
                const sorted = Object.entries(customerMap).sort((a, b) => b[1] - a[1]).slice(0, 4);
                const maxCust = sorted[0]?.[1] || 1;
                barItems = sorted.map(([name, amt]) => ({
                  label: name,
                  value: formatIDR(amt),
                  pct: Math.round((amt / maxCust) * 100),
                  color: "bg-blue-600",
                }));
              }

              return (
                <div className="space-y-2.5">
                  {barItems.map((b, i) => (
                    <div key={i} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-slate-700 truncate max-w-[220px]" title={b.label}>{b.label}</span>
                        <span className="font-bold text-slate-900 num">{b.value} ({b.pct}%)</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                        <div className={`${b.color} h-full rounded-full transition-all duration-300`} style={{ width: `${Math.min(100, b.pct)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}

            {/* Visual Type 5: TABLE */}
            {w.chartType === "table" && (() => {
              let rows: { title: string; subtitle?: string; val: string; badge: string; badgeColor: string }[] = [];

              if (w.variable === "budget" || w.variable === "expenses") {
                rows = safeExpenses.slice(0, 4).map((e) => ({
                  title: e.payee || e.category,
                  subtitle: e.category,
                  val: formatIDR(e.amount),
                  badge: e.status || "Tercatat",
                  badgeColor: e.status === "Lunas" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700",
                }));
              } else if (w.variable === "aging_ar") {
                rows = agingARData.unpaidList.slice(0, 4).map((s) => ({
                  title: s.customer,
                  subtitle: s.id,
                  val: formatIDR(s.total - (s.paid || 0)),
                  badge: s.dueDate ? `JT: ${s.dueDate}` : s.status,
                  badgeColor: "bg-rose-50 text-rose-700",
                }));
              } else if (w.variable === "production") {
                rows = productionData.workOrdersList.slice(0, 4).map((wo) => ({
                  title: wo.product,
                  subtitle: `SPK: ${wo.woNumber}`,
                  val: `${wo.qtyDone}/${wo.qtyTarget} Unit`,
                  badge: wo.status,
                  badgeColor: wo.status === "Done" || wo.status === "Selesai" ? "bg-emerald-50 text-emerald-700" : "bg-blue-50 text-blue-700",
                }));
              } else {
                rows = safeSales.slice(0, 4).map((s) => ({
                  title: s.customer,
                  subtitle: s.id,
                  val: formatIDR(s.total),
                  badge: s.status,
                  badgeColor: s.status === "Lunas" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700",
                }));
              }

              return (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-400 font-semibold text-[11px]">
                        <th className="pb-2">Keterangan / Entitas</th>
                        <th className="pb-2 text-right">Nominal / Nilai</th>
                        <th className="pb-2 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {rows.map((r, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="py-2">
                            <div className="font-medium text-slate-800">{r.title}</div>
                            {r.subtitle && <div className="text-[10px] text-slate-400">{r.subtitle}</div>}
                          </td>
                          <td className="py-2 text-right font-bold text-slate-900 num">{r.val}</td>
                          <td className="py-2 text-right">
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${r.badgeColor}`}>
                              {r.badge}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })()}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
          <span>Tersimpan</span>
          <span className="font-semibold text-slate-600">Diperbarui: Hari Ini</span>
        </div>
      </div>
    );
  };

  const latestNote = safeNotes[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Page Title & Context Bar matching Mekari Jurnal */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Dashboard
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-400 font-medium">
            Ringkasan performa bisnis dan operasional finansial terkini Asia Plastik.
          </p>
        </div>

        {/* Right context pills: Analisis AI + User + Date Range */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* AI Sales Performance Button matching Mekari Jurnal reference */}
          <button
            type="button"
            onClick={() => setShowAIAnalysisModal(true)}
            className="flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50/80 hover:bg-blue-100 text-blue-700 px-3.5 py-1.5 text-xs font-bold shadow-2xs transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
            title="Tanya Nala AI soal penjualan & piutang"
          >
            <span>Analisis performa penjualan</span>
            <span className="flex items-center gap-1 rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-2xs">
              <Sparkles className="h-2.5 w-2.5" />
              <span>AI</span>
            </span>
          </button>

          <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs">
            <User className="h-3.5 w-3.5 text-slate-500" />
            <span>Asia Plastic Finance</span>
          </div>

          <button
            type="button"
            onClick={() => setShowDateRangeModal(true)}
            className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:border-slate-300 transition-all cursor-pointer group"
            title="Klik untuk memilih rentang tanggal analisis"
          >
            <Calendar className="h-3.5 w-3.5 text-blue-600 group-hover:scale-110 transition-transform" />
            <span>{displayDateLabel}</span>
            <ChevronDown className="h-3 w-3 text-slate-400 group-hover:text-slate-600 transition-colors" />
          </button>
        </div>
      </div>

      {/* Subtle indicator if Dashboard is hidden from sidebar */}
      {dashConfig?.showDashboardInSidebar === false && (
        <div className="rounded-2xl border border-blue-200/80 bg-blue-50/70 px-4 py-2.5 flex items-center justify-between text-xs text-blue-900 shadow-2xs">
          <div className="flex items-center gap-2">
            <EyeOff className="h-4 w-4 text-blue-600 shrink-0" />
            <span>
              <strong>Mode Tersembunyi:</strong> Menu Dashboard sedang disembunyikan dari sidebar navigasi. Anda dapat mengaktifkannya kembali di Pengaturan.
            </span>
          </div>
          <Link
            href="/pengaturan#sec-dashboard-config"
            className="font-bold underline hover:text-blue-700 ml-2 shrink-0 inline-flex items-center gap-1"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Pengaturan</span>
          </Link>
        </div>
      )}

      {/* Sub-tab Navigation matching Mekari Jurnal: Ringkasan | Performa bisnis | + Tambah dashboard */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-1">
        <div className="flex items-center gap-6 text-xs sm:text-sm font-semibold">
          {dashConfig?.showRingkasanTab !== false && (
            <button
              type="button"
              onClick={() => setDashboardSubTab("ringkasan")}
              className={`pb-2.5 transition-colors relative cursor-pointer ${
                dashboardSubTab === "ringkasan"
                  ? "text-blue-600 font-bold"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <span>Ringkasan</span>
              {dashboardSubTab === "ringkasan" && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-full" />
              )}
            </button>
          )}

          {dashConfig?.showPerformaTab !== false && (
            <button
              type="button"
              onClick={() => setDashboardSubTab("performa")}
              className={`pb-2.5 transition-colors relative cursor-pointer ${
                dashboardSubTab === "performa"
                  ? "text-blue-600 font-bold"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <span>Performa bisnis</span>
              {dashboardSubTab === "performa" && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-full" />
              )}
            </button>
          )}

          {dashConfig?.showLookerTab !== false && (
            <button
              type="button"
              onClick={() => setDashboardSubTab("looker")}
              className={`pb-2.5 transition-colors relative cursor-pointer ${
                dashboardSubTab === "looker"
                  ? "text-blue-600 font-bold"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <span className="flex items-center gap-1.5">
                <span>Kustom Analisis (Looker)</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-blue-100 text-blue-700 font-bold">
                  {customWidgets.length}
                </span>
              </span>
              {dashboardSubTab === "looker" && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-full" />
              )}
            </button>
          )}

          {dashConfig?.showAddDashboardBtn !== false && (
            <button
              type="button"
              onClick={() => setShowAddDashboardModal(true)}
              className="pb-2.5 text-blue-600 hover:text-blue-700 transition-colors flex items-center gap-1 cursor-pointer font-medium"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah dashboard</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5 text-xs text-slate-500 pb-2">
          <span className="text-[11px] sm:text-xs">Terakhir diperbarui: {lastUpdatedTime}</span>
          <button
            type="button"
            onClick={handleManualRefresh}
            className="flex items-center gap-1 font-semibold text-blue-600 hover:text-blue-700 px-2.5 py-1 rounded-lg hover:bg-blue-50 transition-colors cursor-pointer border border-blue-200/60"
            title="Muat ulang data terkini"
          >
            <RotateCcw className={`h-3 w-3 ${isRefreshing ? "animate-spin text-blue-600" : ""}`} />
            <span>Perbarui</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCustomizeModal(true)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer border border-slate-200"
            title="Kustomisasi tampilan dashboard"
          >
            <Edit3 className="h-3.5 w-3.5" />
          </button>
          <Link
            href="/pengaturan#sec-dashboard-config"
            className="flex items-center gap-1 font-semibold text-slate-500 hover:text-blue-600 px-2.5 py-1 rounded-lg hover:bg-slate-100 transition-colors border border-slate-200 cursor-pointer"
            title="Pengaturan Visibilitas Dashboard"
          >
            <Settings className="h-3 w-3 text-slate-400 group-hover:text-blue-600" />
            <span className="hidden sm:inline">Pengaturan</span>
          </Link>
        </div>
      </div>

      {/* Notice if all sub-tabs are hidden */}
      {dashConfig?.showRingkasanTab === false &&
        dashConfig?.showPerformaTab === false &&
        dashConfig?.showLookerTab === false && (
          <div className="rounded-3xl border border-amber-200 bg-amber-50/70 p-8 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
              <EyeOff className="h-6 w-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">
              Semua Tab Dashboard Sedang Disembunyikan
            </h3>
            <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
              Anda telah menyembunyikan tab Ringkasan, Performa Bisnis, dan Kustom Analisis (Looker) melalui konfigurasi visibilitas sistem.
            </p>
            <div className="pt-2">
              <Link
                href="/pengaturan#sec-dashboard-config"
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 shadow-xs transition-all"
              >
                <Settings className="h-4 w-4" />
                <span>Buka Pengaturan Visibilitas Dashboard</span>
              </Link>
            </div>
          </div>
        )}

      {/* TAB 1: PERFORMA BISNIS (Mekari Jurnal Reference) */}
      {dashboardSubTab === "performa" && (
        <div className="space-y-6">
          {/* Card 1: Arus Kas (Cash Flow) */}
          <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs">
            {/* Card Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 mb-4">
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-900">Arus kas</h2>
                <span className="text-xs text-slate-400 font-medium hidden sm:inline">
                  · Mutasi & operasional
                </span>
              </div>

              <div className="flex items-center gap-2">
                {/* Segmented Toggle: Tampilan grafik | Tampilan tabel */}
                <div className="flex items-center rounded-xl bg-slate-100 p-1 text-xs font-semibold text-slate-600">
                  <button
                    type="button"
                    onClick={() => setArusKasView("grafik")}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                      arusKasView === "grafik"
                        ? "bg-white text-slate-900 shadow-xs font-bold"
                        : "hover:text-slate-900"
                    }`}
                  >
                    <BarChart2 className="h-3.5 w-3.5" />
                    <span>Tampilan grafik</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setArusKasView("tabel")}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                      arusKasView === "tabel"
                        ? "bg-white text-slate-900 shadow-xs font-bold"
                        : "hover:text-slate-900"
                    }`}
                  >
                    <TableIcon className="h-3.5 w-3.5" />
                    <span>Tampilan tabel</span>
                  </button>
                </div>

                {/* Funnel Filter */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setArusKasFilterOpen((v) => !v)}
                    className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                    title="Filter rentang bulan arus kas"
                  >
                    <Filter className="h-4 w-4" />
                  </button>
                  {arusKasFilterOpen && (
                    <div className="absolute right-0 top-full mt-1.5 z-40 w-48 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl text-xs space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          setArusKasMonthsCount(6);
                          setArusKasFilterOpen(false);
                        }}
                        className={`w-full text-left px-3 py-1.5 rounded-xl font-medium transition-colors ${
                          arusKasMonthsCount === 6
                            ? "bg-blue-50 text-blue-700 font-bold"
                            : "hover:bg-slate-50 text-slate-700"
                        }`}
                      >
                        6 Bulan Terakhir
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setArusKasMonthsCount(12);
                          setArusKasFilterOpen(false);
                        }}
                        className={`w-full text-left px-3 py-1.5 rounded-xl font-medium transition-colors ${
                          arusKasMonthsCount === 12
                            ? "bg-blue-50 text-blue-700 font-bold"
                            : "hover:bg-slate-50 text-slate-700"
                        }`}
                      >
                        12 Bulan Penuh (1 Tahun)
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Chart or Table */}
            {arusKasView === "grafik" ? (
              <div>
                {/* Clustered Bar SVG Chart (Well-proportioned height) */}
                <div className="relative w-full overflow-x-auto">
                  <div className="min-w-[650px] max-w-5xl mx-auto h-60 sm:h-64 flex items-center justify-center relative">
                    <svg viewBox="0 0 860 260" className="w-full h-full max-h-60 sm:max-h-64 overflow-visible select-none">
                      {/* Grid lines & Y-axis labels */}
                      {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
                        const y = 210 - ratio * 180;
                        const val = ratio * cashFlowClustered.chartMax;
                        const label =
                          val >= 1_000_000_000
                            ? `${(val / 1_000_000_000).toFixed(1)}M`
                            : val >= 1_000_000
                            ? `${Math.round(val / 1_000_000)}jt`
                            : val > 0
                            ? `${Math.round(val / 1_000)}rb`
                            : "0";
                        return (
                          <g key={i}>
                            <line
                              x1="60"
                              y1={y}
                              x2="840"
                              y2={y}
                              stroke="#E2E8F0"
                              strokeWidth="1"
                              strokeDasharray={ratio > 0 ? "3 3" : undefined}
                            />
                            <text
                              x="50"
                              y={y + 4}
                              textAnchor="end"
                              fontSize="11"
                              fill="#94A3B8"
                              fontWeight="500"
                            >
                              {label}
                            </text>
                          </g>
                        );
                      })}

                      {/* Bars per month group */}
                      {cashFlowClustered.items.map((item, idx) => {
                        const count = cashFlowClustered.items.length;
                        const groupWidth = 780 / count;
                        const groupX = 60 + idx * groupWidth;
                        const centerX = groupX + groupWidth / 2;

                        const barW = Math.min(22, (groupWidth - 24) / 3);
                        const barSpacing = 4;
                        const totalBarsW = barW * 3 + barSpacing * 2;
                        const startX = centerX - totalBarsW / 2;

                        const maxVal = cashFlowClustered.chartMax || 1;
                        const hInflow = Math.max(3, (item.kasMasuk / maxVal) * 180);
                        const hOutflow = Math.max(3, (item.kasKeluar / maxVal) * 180);
                        const hNet = Math.max(3, (Math.max(0, item.netMovement) / maxVal) * 180);

                        const yInflow = 210 - hInflow;
                        const yOutflow = 210 - hOutflow;
                        const yNet = 210 - hNet;

                        const isHovered = hoveredBarIdx === idx;

                        return (
                          <g
                            key={item.month}
                            onMouseEnter={() => setHoveredBarIdx(idx)}
                            onMouseLeave={() => setHoveredBarIdx(null)}
                            className="cursor-pointer"
                          >
                            {/* Hover Background Pill */}
                            {isHovered && (
                              <rect
                                x={groupX + 4}
                                y="20"
                                width={groupWidth - 8}
                                height="200"
                                rx="8"
                                fill="#F1F5F9"
                                opacity="0.6"
                              />
                            )}

                            {/* Bar 1: Kas Masuk (Blue) */}
                            <rect
                              x={startX}
                              y={yInflow}
                              width={barW}
                              height={hInflow}
                              rx="4"
                              fill="#3B82F6"
                              className="transition-all duration-200"
                              opacity={isHovered ? 1 : 0.9}
                            />

                            {/* Bar 2: Kas Keluar (Teal) */}
                            <rect
                              x={startX + barW + barSpacing}
                              y={yOutflow}
                              width={barW}
                              height={hOutflow}
                              rx="4"
                              fill="#0D9488"
                              className="transition-all duration-200"
                              opacity={isHovered ? 1 : 0.9}
                            />

                            {/* Bar 3: Perpindahan Kas Bersih (Purple) */}
                            <rect
                              x={startX + (barW + barSpacing) * 2}
                              y={yNet}
                              width={barW}
                              height={hNet}
                              rx="4"
                              fill="#8B5CF6"
                              className="transition-all duration-200"
                              opacity={isHovered ? 1 : 0.9}
                            />

                            {/* X-axis Month Label */}
                            <text
                              x={centerX}
                              y="232"
                              textAnchor="middle"
                              fontSize="12"
                              fontWeight={isHovered ? "700" : "500"}
                              fill={isHovered ? "#0F172A" : "#64748B"}
                            >
                              {item.month} 26
                            </text>
                          </g>
                        );
                      })}
                    </svg>

                    {/* HTML Hover Tooltip overlay matching Mekari Jurnal */}
                    {hoveredBarIdx !== null && cashFlowClustered.items[hoveredBarIdx] && (
                      <div
                        className="absolute z-20 pointer-events-none rounded-xl border border-slate-200 bg-white p-3 shadow-xl text-xs space-y-1.5 transition-all -translate-x-1/2"
                        style={{
                          left: `${
                            60 +
                            (hoveredBarIdx + 0.5) *
                              (780 / cashFlowClustered.items.length)
                          }px`,
                          top: "10px",
                          minWidth: "200px",
                        }}
                      >
                        <div className="font-bold text-slate-900 border-b border-slate-100 pb-1">
                          {cashFlowClustered.items[hoveredBarIdx].month} 2026
                        </div>
                        <div className="flex items-center justify-between gap-3 text-slate-700">
                          <span className="flex items-center gap-1.5 font-medium">
                            <span className="h-2 w-2 rounded-xs bg-[#3B82F6] inline-block" />
                            <span>Total kas masuk:</span>
                          </span>
                          <span className="num font-bold text-blue-600">
                            {formatIDR(cashFlowClustered.items[hoveredBarIdx].kasMasuk)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-3 text-slate-700">
                          <span className="flex items-center gap-1.5 font-medium">
                            <span className="h-2 w-2 rounded-xs bg-[#0D9488] inline-block" />
                            <span>Total kas keluar:</span>
                          </span>
                          <span className="num font-bold text-teal-700">
                            {formatIDR(cashFlowClustered.items[hoveredBarIdx].kasKeluar)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-3 text-slate-700 pt-1 border-t border-slate-100">
                          <span className="flex items-center gap-1.5 font-medium">
                            <span className="h-2 w-2 rounded-xs bg-[#8B5CF6] inline-block" />
                            <span>Perpindahan bersih:</span>
                          </span>
                          <span
                            className={`num font-bold ${
                              cashFlowClustered.items[hoveredBarIdx].netMovement >= 0
                                ? "text-purple-600"
                                : "text-rose-600"
                            }`}
                          >
                            {formatIDR(cashFlowClustered.items[hoveredBarIdx].netMovement)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Legend matching Mekari Jurnal exactly */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-6 text-xs text-slate-600 justify-start px-2">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-xs bg-[#3B82F6] inline-block" />
                    <span className="font-semibold text-slate-700">Total kas masuk</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-xs bg-[#0D9488] inline-block" />
                    <span className="font-semibold text-slate-700">Total kas keluar</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-xs bg-[#8B5CF6] inline-block" />
                    <span className="font-semibold text-slate-700">Perpindahan kas bersih</span>
                  </div>
                </div>
              </div>
            ) : (
              /* Table View */
              <div className="space-y-3">
                <div className="overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-3">Bulan</th>
                        <th className="px-4 py-3 text-right">Total Kas Masuk (IDR)</th>
                        <th className="px-4 py-3 text-right">Total Kas Keluar (IDR)</th>
                        <th className="px-4 py-3 text-right">Perpindahan Bersih (IDR)</th>
                        <th className="px-4 py-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-800">
                      {cashFlowClustered.items.map((row) => (
                        <tr key={row.month} className="hover:bg-slate-50/60 transition-colors">
                          <td className="px-4 py-2.5 font-bold text-slate-900">{row.month} 2026</td>
                          <td className="px-4 py-2.5 text-right num font-semibold text-blue-600">
                            {formatIDR(row.kasMasuk)}
                          </td>
                          <td className="px-4 py-2.5 text-right num font-semibold text-teal-700">
                            {formatIDR(row.kasKeluar)}
                          </td>
                          <td
                            className={`px-4 py-2.5 text-right num font-bold ${
                              row.netMovement >= 0 ? "text-purple-600" : "text-rose-600"
                            }`}
                          >
                            {formatIDR(row.netMovement)}
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                row.netMovement >= 0
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-rose-50 text-rose-700"
                              }`}
                            >
                              {row.netMovement >= 0 ? "Surplus" : "Defisit"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleExportCashflowTable}
                    className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-800 px-3 py-1.5 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 transition-colors cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Ekspor Tabel Arus Kas (CSV)</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Cards 2 & 3: Penjualan & Pembelian (2 Columns Grid) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Card Penjualan */}
            <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs flex flex-col justify-between">
              <div>
                {/* Header */}
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3.5 mb-4">
                  <h3 className="text-base font-bold text-slate-900">Penjualan</h3>
                  <div className="flex items-center gap-2">
                    <select
                      value={salesPerformaPeriod}
                      onChange={(e) => setSalesPerformaPeriod(e.target.value as any)}
                      className="rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-500 cursor-pointer"
                    >
                      <option value="bulan-ini">Bulan ini (Nov 2026)</option>
                      <option value="bulan-lalu">Bulan lalu (Okt 2026)</option>
                      <option value="tahun-ini">Tahun ini (2026)</option>
                      <option value="semua">Semua Periode</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        setSalesPerformaPeriod((p) =>
                          p === "bulan-ini" ? "semua" : "bulan-ini"
                        )
                      }
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-slate-800 transition-colors"
                      title="Toggle filter periode"
                    >
                      <Filter className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* 3 Status Cards Layout matching Mekari Jurnal */}
                <div className="space-y-3">
                  {/* Top Row: Belum dibayar & Telat dibayar */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Belum dibayar (Amber Box) */}
                    <div className="rounded-2xl border border-amber-200/80 bg-[#FFFDF0] p-4 flex flex-col justify-between transition-all hover:border-amber-300">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-xs font-bold text-slate-800">
                            Belum dibayar
                          </span>
                          <span className="rounded-full bg-amber-500 text-white px-2 py-0.5 text-[10px] font-bold num">
                            {salesStatsPerforma.unpaidCount}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 font-medium">Total</div>
                        <div className="num text-base sm:text-lg font-bold text-slate-900 mt-0.5 truncate">
                          {formatIDR(salesStatsPerforma.unpaidTotal)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setDrilldownModal({
                            open: true,
                            title: "Faktur Penjualan Belum Dibayar",
                            subtitle: `${salesStatsPerforma.unpaidCount} dokumen invoice piutang aktif`,
                            type: "sales",
                            category: "unpaid",
                            items: salesStatsPerforma.unpaidDocs,
                            total: salesStatsPerforma.unpaidTotal,
                          })
                        }
                        className="mt-3 text-left text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors cursor-pointer hover:underline flex items-center gap-1"
                      >
                        <span>Dapatkan info lebih lanjut</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>

                    {/* Telat dibayar (Rose Box) */}
                    <div className="rounded-2xl border border-rose-200/80 bg-[#FFF5F5] p-4 flex flex-col justify-between transition-all hover:border-rose-300">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-xs font-bold text-slate-800">
                            Telat dibayar
                          </span>
                          <span className="rounded-full bg-rose-600 text-white px-2 py-0.5 text-[10px] font-bold num">
                            {salesStatsPerforma.overdueCount}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 font-medium">Total</div>
                        <div className="num text-base sm:text-lg font-bold text-slate-900 mt-0.5 truncate">
                          {formatIDR(salesStatsPerforma.overdueTotal)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setDrilldownModal({
                            open: true,
                            title: "Faktur Penjualan Telat Dibayar (Jatuh Tempo)",
                            subtitle: `${salesStatsPerforma.overdueCount} dokumen invoice melewati batas jatuh tempo`,
                            type: "sales",
                            category: "overdue",
                            items: salesStatsPerforma.overdueDocs,
                            total: salesStatsPerforma.overdueTotal,
                          })
                        }
                        className="mt-3 text-left text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors cursor-pointer hover:underline flex items-center gap-1"
                      >
                        <span>Dapatkan info lebih lanjut</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  {/* Bottom Row: Lunas (Emerald Box) */}
                  <div className="rounded-2xl border border-emerald-200/80 bg-[#F2FCF5] p-4 flex flex-col justify-between transition-all hover:border-emerald-300">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-xs font-bold text-slate-800">Lunas</span>
                        <span className="rounded-full bg-emerald-600 text-white px-2.5 py-0.5 text-[10px] font-bold num">
                          {salesStatsPerforma.paidCount}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 font-medium">Total</div>
                      <div className="num text-base sm:text-lg font-bold text-slate-900 mt-0.5 truncate">
                        {formatIDR(salesStatsPerforma.paidTotal)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDrilldownModal({
                          open: true,
                          title: "Faktur Penjualan Lunas",
                          subtitle: `${salesStatsPerforma.paidCount} dokumen invoice telah lunas terbayar`,
                          type: "sales",
                          category: "paid",
                          items: salesStatsPerforma.paidDocs,
                          total: salesStatsPerforma.paidTotal,
                        })
                      }
                      className="mt-3 text-left text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors cursor-pointer hover:underline flex items-center gap-1"
                    >
                      <span>Dapatkan info lebih lanjut</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Card Pembelian */}
            <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs flex flex-col justify-between">
              <div>
                {/* Header */}
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3.5 mb-4">
                  <h3 className="text-base font-bold text-slate-900">Pembelian</h3>
                  <div className="flex items-center gap-2">
                    <select
                      value={purchasePerformaPeriod}
                      onChange={(e) => setPurchasePerformaPeriod(e.target.value as any)}
                      className="rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-500 cursor-pointer"
                    >
                      <option value="bulan-ini">Bulan ini (Nov 2026)</option>
                      <option value="bulan-lalu">Bulan lalu (Okt 2026)</option>
                      <option value="tahun-ini">Tahun ini (2026)</option>
                      <option value="semua">Semua Periode</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        setPurchasePerformaPeriod((p) =>
                          p === "bulan-ini" ? "semua" : "bulan-ini"
                        )
                      }
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-slate-800 transition-colors"
                      title="Toggle filter periode"
                    >
                      <Filter className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* 3 Status Cards Layout matching Mekari Jurnal */}
                <div className="space-y-3">
                  {/* Top Row: Belum dibayar & Telat dibayar */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Belum dibayar (Amber Box) */}
                    <div className="rounded-2xl border border-amber-200/80 bg-[#FFFDF0] p-4 flex flex-col justify-between transition-all hover:border-amber-300">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-xs font-bold text-slate-800">
                            Belum dibayar
                          </span>
                          <span className="rounded-full bg-amber-500 text-white px-2 py-0.5 text-[10px] font-bold num">
                            {purchaseStatsPerforma.unpaidCount}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 font-medium">Total</div>
                        <div className="num text-base sm:text-lg font-bold text-slate-900 mt-0.5 truncate">
                          {formatIDR(purchaseStatsPerforma.unpaidTotal)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setDrilldownModal({
                            open: true,
                            title: "Pesanan Pembelian Belum Dibayar",
                            subtitle: `${purchaseStatsPerforma.unpaidCount} tagihan utang vendor belum dilunasi`,
                            type: "purchases",
                            category: "unpaid",
                            items: purchaseStatsPerforma.unpaidDocs,
                            total: purchaseStatsPerforma.unpaidTotal,
                          })
                        }
                        className="mt-3 text-left text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors cursor-pointer hover:underline flex items-center gap-1"
                      >
                        <span>Dapatkan info lebih lanjut</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>

                    {/* Telat dibayar (Rose Box) */}
                    <div className="rounded-2xl border border-rose-200/80 bg-[#FFF5F5] p-4 flex flex-col justify-between transition-all hover:border-rose-300">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-xs font-bold text-slate-800">
                            Telat dibayar
                          </span>
                          <span className="rounded-full bg-rose-600 text-white px-2 py-0.5 text-[10px] font-bold num">
                            {purchaseStatsPerforma.overdueCount}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 font-medium">Total</div>
                        <div className="num text-base sm:text-lg font-bold text-slate-900 mt-0.5 truncate">
                          {formatIDR(purchaseStatsPerforma.overdueTotal)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setDrilldownModal({
                            open: true,
                            title: "Tagihan Pembelian Telat Dibayar (Jatuh Tempo)",
                            subtitle: `${purchaseStatsPerforma.overdueCount} tagihan vendor melewati batas jatuh tempo`,
                            type: "purchases",
                            category: "overdue",
                            items: purchaseStatsPerforma.overdueDocs,
                            total: purchaseStatsPerforma.overdueTotal,
                          })
                        }
                        className="mt-3 text-left text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors cursor-pointer hover:underline flex items-center gap-1"
                      >
                        <span>Dapatkan info lebih lanjut</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  {/* Bottom Row: Lunas (Emerald Box) */}
                  <div className="rounded-2xl border border-emerald-200/80 bg-[#F2FCF5] p-4 flex flex-col justify-between transition-all hover:border-emerald-300">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-xs font-bold text-slate-800">Lunas</span>
                        <span className="rounded-full bg-emerald-600 text-white px-2.5 py-0.5 text-[10px] font-bold num">
                          {purchaseStatsPerforma.paidCount}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 font-medium">Total</div>
                      <div className="num text-base sm:text-lg font-bold text-slate-900 mt-0.5 truncate">
                        {formatIDR(purchaseStatsPerforma.paidTotal)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDrilldownModal({
                          open: true,
                          title: "Tagihan Pembelian Lunas",
                          subtitle: `${purchaseStatsPerforma.paidCount} tagihan vendor telah lunas terbayar`,
                          type: "purchases",
                          category: "paid",
                          items: purchaseStatsPerforma.paidDocs,
                          total: purchaseStatsPerforma.paidTotal,
                        })
                      }
                      className="mt-3 text-left text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors cursor-pointer hover:underline flex items-center gap-1"
                    >
                      <span>Dapatkan info lebih lanjut</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: RINGKASAN OVERVIEW LENGKAP */}
      {dashboardSubTab === "ringkasan" && (
        <div className="space-y-6">
      {/* Top Grid: Total Balance Card + 2x2 Metric Grid + Personal Notes (Image 2) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        {/* Total Balance Card (Top Left - Image 2) */}
        <div className="md:col-span-12 lg:col-span-4 rounded-3xl border border-slate-100 bg-[#FAFAFA] p-5 sm:p-6 flex flex-col justify-between shadow-xs">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-slate-200 text-slate-700">
                  <Wallet className="h-3.5 w-3.5" />
                </div>
                <span>Total Balance</span>
              </div>

              {/* Currency Dropdown with Search (Any world currency: USD, JPY, CNY, EUR, etc.) */}
              <CurrencySelector
                selectedCurrency={currencyMode}
                onSelectCurrency={(code) => {
                  setCurrencyMode(code);
                  notify(`Mata uang tampilan diubah ke ${code}.`);
                }}
                rates={liveRates}
              />
            </div>

            {/* Dynamic Balance Number */}
            <div className="mt-4 flex items-baseline gap-2.5 flex-wrap">
              <span className="num text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                {formatMoney(cashBalanceIDR)}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold border ${
                  netProfit >= 0
                    ? "bg-blue-50 text-blue-700 border-blue-200/60"
                    : "bg-slate-50 text-slate-700 border-slate-200/60"
                }`}
              >
                {netProfit !== 0
                  ? `${netProfit > 0 ? "+" : ""}${formatMoney(netProfit)} net flow`
                  : `${safeAccounts.length} Rekening Aktif`}
              </span>
            </div>
          </div>

          {/* Bottom Card Section: Create Transfer + Real Accounts Stack (Image 2) */}
          <div className="mt-8 pt-5 border-t border-slate-200/70">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-800">
                Create Transfer
              </span>
              <button
                type="button"
                onClick={() => {
                  if (safeAccounts.length < 2) {
                    notify("Tambahkan minimal 2 rekening untuk melakukan transfer.");
                    setShowAddAccountModal(true);
                  } else {
                    setShowTransferModal(true);
                  }
                }}
                className="text-slate-400 hover:text-blue-600 transition-colors"
                title="Transfer Antar Rekening"
              >
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
            <div className="text-[11px] text-slate-400 font-medium mb-3">
              Recents Accounts ({safeAccounts.length})
            </div>
            <div className="flex items-center justify-between">
              {/* Dynamic Real Account Avatar Stack */}
              {safeAccounts.length > 0 ? (
                <div className="flex items-center -space-x-2">
                  {safeAccounts.slice(0, 3).map((acc, idx) => {
                    const initials =
                      acc.name
                        .split(" ")
                        .map((w) => w[0])
                        .join("")
                        .slice(0, 3)
                        .toUpperCase() || "BNK";
                    const bgColors = [
                      "bg-blue-600",
                      "bg-blue-500",
                      "bg-slate-700",
                      "bg-blue-400",
                    ];
                    return (
                      <div
                        key={acc.id}
                        title={`${acc.name} (${acc.bankLabel}): ${formatIDR(acc.balanceBank)}`}
                        className={`h-8 w-8 rounded-full ${
                          bgColors[idx % bgColors.length]
                        } text-white flex items-center justify-center text-xs font-bold ring-2 ring-white cursor-pointer hover:scale-105 transition-transform`}
                      >
                        {initials}
                      </div>
                    );
                  })}
                  {safeAccounts.length > 3 && (
                    <div className="h-8 w-8 rounded-full bg-slate-700 text-white flex items-center justify-center text-[10px] font-bold ring-2 ring-white">
                      +{safeAccounts.length - 3}
                    </div>
                  )}
                </div>
              ) : (
                <span className="text-[11px] text-slate-400 italic">
                  Belum ada rekening
                </span>
              )}

              {/* Add New Bank Account Button */}
              <button
                type="button"
                onClick={() => setShowAddAccountModal(true)}
                className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add New</span>
              </button>
            </div>
          </div>
        </div>

        {/* 2x2 High-Impact Metric Cards (Top Middle - Image 2) */}
        <div className="md:col-span-12 lg:col-span-5 grid grid-cols-2 gap-3.5">
          {/* Card 1: Blue Income Sudah Lunas Card */}
          <div className="rounded-3xl bg-blue-600 text-white p-5 flex flex-col justify-between shadow-lg shadow-blue-500/20 relative overflow-hidden group">
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-3">
                <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-white/20 text-white">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
                <span className="text-[10px] font-semibold text-white/90 bg-white/15 px-2 py-0.5 rounded-full">
                  Lunas
                </span>
              </div>
              <div className="text-xs font-semibold text-white/90">Income (Sudah Lunas)</div>
              <div className="num mt-2 text-xl sm:text-2xl font-bold tracking-tight text-white">
                {formatMoney(incomePaid)}
              </div>
            </div>
            <div className="mt-2 text-[10.5px] font-medium text-white/80 flex items-center justify-between">
              <span>{paidSalesCount} Transaksi Lunas</span>
              <span className="text-[10px] text-white/70">Realisasi Kas</span>
            </div>
          </div>

          {/* Card 2: Income Belum Lunas (Piutang) */}
          <div className="rounded-3xl border border-sky-100 bg-white p-5 flex flex-col justify-between shadow-xs hover:border-blue-200 transition-colors">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Clock className="h-4 w-4" />
                </div>
                <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100">
                  Piutang
                </span>
              </div>
              <div className="text-xs font-semibold text-slate-500">Income (Belum Lunas)</div>
              <div className="num mt-2 text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                {formatMoney(incomeUnpaid)}
              </div>
            </div>
            <div className="mt-2 text-[10.5px] font-medium text-slate-400 flex items-center justify-between">
              <span>{unpaidSalesCount} Faktur Berjalan</span>
              <Link
                href="/penjualan"
                className="text-blue-600 hover:underline font-semibold text-[10px]"
              >
                Kelola →
              </Link>
            </div>
          </div>

          {/* Card 3: White Expenses Card (Image 2) */}
          <div className="rounded-3xl border border-slate-100 bg-white p-5 flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-slate-100 text-slate-700 mb-3">
                <Receipt className="h-4 w-4" />
              </div>
              <div className="text-xs font-semibold text-slate-500">Expenses</div>
              <div className="num mt-2 text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                {formatMoney(totalOutflow)}
              </div>
            </div>
            <div className="mt-2 text-[10.5px] font-medium text-slate-400">
              {safeExpenses.length + safePurchases.length > 0
                ? `${safeExpenses.length + safePurchases.length} Beban & PO`
                : "0 Pengeluaran"}
            </div>
          </div>

          {/* Card 4: Net Card (Image 2) */}
          <div className="rounded-3xl border border-slate-100 bg-white p-5 flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-slate-100 text-slate-700 mb-3">
                <TrendingUp className="h-4 w-4" />
              </div>
              <div className="text-xs font-semibold text-slate-500">Net Flow</div>
              <div
                className={`num mt-2 text-xl sm:text-2xl font-bold tracking-tight ${
                  netProfit >= 0 ? "text-slate-900" : "text-rose-600"
                }`}
              >
                {netProfit >= 0 ? `+${formatMoney(netProfit)}` : formatMoney(netProfit)}
              </div>
            </div>
            <div className="mt-2 text-[10.5px] font-medium text-slate-400">
              {incomePaid > 0
                ? `Margin kas ${profitMarginPct}%`
                : "Net cash flow"}
            </div>
          </div>
        </div>

        {/* Personal Notes (Top Right - Image 2) */}
        <div className="md:col-span-12 lg:col-span-3 rounded-3xl border border-slate-100 bg-white p-5 sm:p-6 flex flex-col justify-between shadow-xs">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-bold text-slate-900">
                Personal Notes
              </span>
              <div className="flex items-center gap-1.5">
                <Link
                  href="/tugas"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                  title="Buka Manajemen Tugas & Catatan di Tab Baru"
                >
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => setShowAddNoteModal(true)}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors"
                  title="Tambah Catatan Pribadi"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Personal Note Card */}
            {latestNote ? (
              <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4 transition-all">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {latestNote.severity && (
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        latestNote.severity === "Kritis"
                          ? "bg-rose-100 text-rose-700"
                          : latestNote.severity === "Tinggi"
                          ? "bg-amber-100 text-amber-700"
                          : latestNote.severity === "Sedang"
                          ? "bg-blue-100 text-blue-700"
                          : "bg-slate-100 text-slate-700"
                      }`}>
                        {latestNote.severity}
                      </span>
                    )}
                    {latestNote.type && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600">
                        {latestNote.type}
                      </span>
                    )}
                    <span className="flex items-center gap-1 text-[11px] font-medium text-slate-400">
                      <Clock className="h-3 w-3 text-slate-400" />
                      <span>{latestNote.createdAt}</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleToggleNote(latestNote.id)}
                      className={`h-6 w-6 rounded-full flex items-center justify-center shadow-2xs transition-colors ${
                        latestNote.completed
                          ? "bg-blue-600 text-white"
                          : "bg-white text-slate-600 hover:text-blue-600"
                      }`}
                      title={latestNote.completed ? "Selesai" : "Tandai Selesai"}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteNote(latestNote.id)}
                      className="h-6 w-6 rounded-full bg-white flex items-center justify-center text-slate-400 hover:text-slate-700 shadow-2xs"
                      title="Hapus Catatan"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-3">
                  <div className={`text-xs font-bold ${latestNote.completed ? "line-through text-slate-400" : "text-slate-900"}`}>
                    {latestNote.title}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500 leading-relaxed max-h-24 overflow-y-auto pr-1">
                    {latestNote.content}
                  </p>

                  {latestNote.relatedDoc && (
                    <div className="mt-2.5">
                      <Link
                        href={`/dokumen?id=${encodeURIComponent(latestNote.relatedDoc!)}`}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-blue-50 border border-blue-200/80 text-[10px] font-bold text-blue-700 hover:bg-blue-600 hover:text-white transition-colors cursor-pointer group"
                        title="Buka halaman dokumen & cetak"
                      >
                        <FileText className="h-3 w-3" />
                        <span>{latestNote.relatedDoc}</span>
                        <ExternalLink className="h-2.5 w-2.5 opacity-60 group-hover:opacity-100" />
                      </Link>
                    </div>
                  )}
                </div>

                <div className="mt-3 pt-3 border-t border-slate-200/60 flex items-center justify-between">
                  <div className="flex items-center -space-x-1.5">
                    <div className="h-6 w-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] font-bold ring-2 ring-white">
                      C
                    </div>
                    <div className="h-6 w-6 rounded-full bg-slate-800 text-white flex items-center justify-center text-[10px] font-bold ring-2 ring-white">
                      R
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(`${latestNote.title}: ${latestNote.content}`);
                      notify("Catatan disalin ke clipboard.");
                    }}
                    className="text-slate-400 hover:text-slate-600"
                    title="Salin Catatan"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ) : pendingApprovals.length > 0 ? (
              <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                    <Clock className="h-3 w-3 text-slate-400" />
                    <span>Perlu Tindakan</span>
                  </span>
                  <Link
                    href={pendingApprovals[0].href}
                    className="h-6 w-6 rounded-full bg-white flex items-center justify-center text-slate-600 hover:text-blue-600 shadow-2xs"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <div className="mt-3">
                  <div className="text-xs font-bold text-slate-900">
                    {pendingApprovals[0].doc}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400 leading-relaxed">
                    Persetujuan transaksi {pendingApprovals[0].party} senilai {formatIDR(pendingApprovals[0].amount)}.
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 p-4 text-center">
                <p className="text-xs text-slate-400 font-medium">
                  Belum ada catatan keuangan.
                </p>
                <div className="mt-2 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddNoteModal(true)}
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    + Tambah Catatan
                  </button>
                  <span className="text-slate-300">•</span>
                  <Link
                    href="/tugas"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-slate-600 hover:text-blue-600 inline-flex items-center gap-1"
                  >
                    <span>Buka Tugas</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>Tugas Tertunda</span>
            <div className="flex items-center gap-2">
              <span className="num text-blue-600 font-bold">
                {totalPendingItems} Items
              </span>
              <Link
                href="/tugas"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-blue-50 text-blue-600 hover:bg-blue-100 hover:text-blue-700 font-bold text-[11px] transition-colors shadow-2xs"
                title="Buka Halaman Tugas & Catatan di Tab Baru"
              >
                <span>Buka Tugas</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Income Status Separation Banner: Lunas vs Belum Lunas */}
      <div className="rounded-3xl border border-slate-100 bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-bold text-slate-900">
                  Pemisahan Status Income & Penjualan
                </span>
                <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full">
                  Total Omset: {formatMoney(totalSalesGross)}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Pemisahan antara realisasi kas yang telah lunas vs piutang invoice aktif pelanggan periode ini.
              </p>
            </div>
          </div>

          <Link
            href="/penjualan"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors self-start md:self-auto"
          >
            <span>Buka Modul Penjualan</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Visual Progress Bar Ratio */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs font-semibold mb-2">
            <div className="flex items-center gap-2 text-blue-700">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-600 inline-block" />
              <span>Sudah Lunas ({incomePaidPct}%)</span>
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-200 inline-block" />
              <span>Belum Lunas / Piutang ({incomeUnpaidPct}%)</span>
            </div>
          </div>
          <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden flex shadow-2xs">
            <div
              style={{ width: `${incomePaidPct}%` }}
              className="h-full bg-blue-600 rounded-l-full transition-all duration-500"
              title={`Sudah Lunas: ${incomePaidPct}%`}
            />
            <div
              style={{ width: `${incomeUnpaidPct}%` }}
              className="h-full bg-blue-200 rounded-r-full transition-all duration-500"
              title={`Belum Lunas: ${incomeUnpaidPct}%`}
            />
          </div>
        </div>

        {/* 2 Breakdown Columns */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
          <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-blue-900">
                <CheckCircle2 className="h-4 w-4 text-blue-600" />
                <span>Realisasi Kas (Sudah Lunas)</span>
              </div>
              <span className="text-[11px] font-semibold text-blue-700 bg-white px-2 py-0.5 rounded-full border border-blue-200/60">
                {paidSalesCount} Faktur Lunas
              </span>
            </div>
            <div className="num mt-2 text-xl font-bold text-blue-700">
              {formatMoney(incomePaid)}
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              Dana telah diterima penuh dan tercatat di mutasi kas/bank operasional.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                <Clock className="h-4 w-4 text-slate-500" />
                <span>Piutang Dagang (Belum Lunas)</span>
              </div>
              <span className="text-[11px] font-semibold text-slate-600 bg-white px-2 py-0.5 rounded-full border border-slate-200">
                {unpaidSalesCount} Faktur Berjalan
              </span>
            </div>
            <div className="num mt-2 text-xl font-bold text-slate-900">
              {formatMoney(incomeUnpaid)}
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              Tagihan terbit yang masih menunggu pelunasan atau baru terbayar sebagian.
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Grid: Currencies Market & Top Spending + Balance Overview Chart (Image 2) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        {/* Currencies Market & Top Spending (Bottom Left - Image 2) */}
        <div className="md:col-span-12 lg:col-span-4 space-y-5">
          {/* Currencies Market Card - Real-Time API */}
          <div className="rounded-3xl border border-slate-100 bg-white p-5 sm:p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <span className="text-sm font-bold text-slate-900 block">
                  Currencies Market
                </span>
                <span className="block text-[10px] text-slate-400 mt-0.5">
                  Update: {lastCurrencySync} · open.er-api.com
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => fetchLiveRates(true)}
                  disabled={currencySyncing}
                  className={`text-slate-400 hover:text-blue-600 transition-colors p-1.5 rounded-lg hover:bg-slate-50 ${
                    currencySyncing ? "animate-spin text-blue-600" : ""
                  }`}
                  title="Perbarui Kurs"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowCurrencyModal(true)}
                  className="text-slate-400 hover:text-blue-600 transition-colors p-1.5 rounded-lg hover:bg-slate-50"
                  title="Atur Manual Kurs Acuan"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-3.5 text-xs">
              {currencies.map((c) => (
                <div key={c.code} className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-50 text-base">
                      {c.flag}
                    </div>
                    <div>
                      <div className="font-bold text-slate-900">{c.code}</div>
                      <div className="text-[10px] text-slate-400">{c.name}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div
                      className={`font-bold ${
                        c.trend === "up" ? "text-emerald-600" : "text-rose-500"
                      }`}
                    >
                      {c.trend === "up" ? "↑" : "↓"} {c.change}
                    </div>
                    <div className="num text-[11px] text-slate-700 font-semibold">
                      Rp {c.rate.toLocaleString("id-ID")}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Top Spending Real Dynamic Visualizer (Image 2) */}
          <div className="rounded-3xl border border-slate-100 bg-white p-5 sm:p-6 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold text-slate-900">
                Top Spending
              </span>
              <Link
                href="/biaya-anggaran"
                className="text-slate-400 hover:text-blue-600 transition-colors"
                title="Buka Biaya & Anggaran"
              >
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>

            {spendingCategories.length > 0 ? (
              <div className="space-y-3">
                <div className="flex items-center gap-4">
                  {/* Dynamic Equalizer Wave Bars based on actual spend proportions - strictly clamped */}
                  <div className="flex items-end gap-1.5 h-6 shrink-0 overflow-hidden">
                    <span
                      style={{ height: `${Math.min(24, Math.max(8, ((spendingCategories[0]?.pct || 10) / 100) * 24))}px` }}
                      className="w-1.5 bg-blue-600 rounded-full transition-all"
                    />
                    <span
                      style={{ height: `${Math.min(20, Math.max(6, ((spendingCategories[1]?.pct || 20) / 100) * 20))}px` }}
                      className="w-1.5 bg-blue-400 rounded-full transition-all"
                    />
                    <span
                      style={{ height: `${Math.min(16, Math.max(6, ((spendingCategories[2]?.pct || 15) / 100) * 16))}px` }}
                      className="w-1.5 bg-slate-300 rounded-full transition-all"
                    />
                    <span
                      style={{ height: `${Math.min(22, Math.max(8, ((spendingCategories[0]?.pct || 25) / 100) * 22))}px` }}
                      className="w-1.5 bg-blue-500 rounded-full transition-all"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                    <span className="flex items-center gap-1.5 text-slate-800">
                      <span className="h-2 w-2 rounded-full bg-blue-600" />
                      {spendingCategories[0]?.name || "Beban Utama"} ({spendingCategories[0]?.pct}%)
                    </span>
                    {spendingCategories[1] && (
                      <span className="flex items-center gap-1.5 text-slate-500">
                        <span className="h-2 w-2 rounded-full bg-slate-300" />
                        {spendingCategories[1].name} ({spendingCategories[1].pct}%)
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-2 text-xs text-slate-400">
                <span>Belum ada transaksi beban yang dicatat.</span>
                <Link
                  href="/biaya-anggaran"
                  className="block mt-1 font-semibold text-blue-600 hover:underline"
                >
                  + Catat Pengeluaran
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Balance Overview Curved Multi-Line Chart (Bottom Right - Image 2) - 100% Dynamic */}
        <div className="md:col-span-12 lg:col-span-8 rounded-3xl border border-slate-100 bg-white p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                <Wallet className="h-4 w-4" />
              </div>
              <div>
                <span className="text-sm font-bold text-slate-900">
                  Balance Overview
                </span>
                <span className="block text-[10px] text-slate-400">
                  Arus Kas Berjalan Tahun {new Date().getFullYear()} (Data Riil)
                </span>
              </div>
            </div>

            {/* Legend & Specific Date Inputs & Utilities */}
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-3 text-xs font-semibold">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-blue-600 inline-block" />
                  <span className="text-slate-700">Pemasukan (Lunas)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-blue-300 inline-block" />
                  <span className="text-slate-500">Pengeluaran</span>
                </div>
              </div>

              <div className="h-3.5 w-[1px] bg-slate-200 hidden sm:block" />

              {/* Atur Tanggal Spesifik */}
              <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-2 py-1 text-xs">
                <Calendar className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => handleSpecificStartDate(e.target.value)}
                  className="bg-transparent text-[11px] font-semibold text-slate-800 focus:outline-none cursor-pointer w-24 sm:w-auto"
                  title="Tanggal Awal Spesifik"
                />
                <span className="text-slate-400 font-bold px-0.5">–</span>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => handleSpecificEndDate(e.target.value)}
                  className="bg-transparent text-[11px] font-semibold text-slate-800 focus:outline-none cursor-pointer w-24 sm:w-auto"
                  title="Tanggal Akhir Spesifik"
                />
              </div>

              <div className="flex items-center gap-1.5 text-slate-400">
                <button
                  type="button"
                  onClick={() => setShowDateRangeModal(true)}
                  className="p-1.5 rounded-lg hover:bg-slate-50 hover:text-slate-700 transition-colors cursor-pointer"
                  title="Buka Preset Rentang Tanggal"
                >
                  <Calendar className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleExportFinancialOverview}
                  className="p-1.5 rounded-lg hover:bg-slate-50 hover:text-slate-700 transition-colors cursor-pointer"
                  title="Unduh Data Ringkasan Finansial CSV"
                >
                  <Download className="h-4 w-4" />
                </button>
                <Link
                  href="/laporan"
                  className="p-1.5 rounded-lg hover:bg-slate-50 hover:text-slate-700 transition-colors"
                  title="Buka Laporan Penuh"
                >
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* Smooth Dynamic Bezier Curves with Y-Axis and Legend */}
          <div className="relative mt-5 pt-1 pb-1">
            {/* HTML Floating Peak Badge - Solves squished/gepeng text */}
            {peakMonthObj && hoveredMonthIdx === null && (() => {
              const peakIdx = activeMonthlyStats.findIndex((m) => m.month === peakMonthObj.month);
              if (peakIdx === -1) return null;
              const L = activeMonthlyStats.length;
              const peakX = L > 1 ? 80 + (peakIdx / (L - 1)) * 700 : 430;
              const clampedVal = Math.max(0, Math.min(peakMonthObj.income || 0, chartMaxVal));
              const peakY = 175 - (clampedVal / chartMaxVal) * 140;
              const labelText = formatMoney(peakMonthObj.income);

              const pctX = (peakX / 800) * 100;
              const pctY = (peakY / 195) * 100;

              return (
                <div
                  className="absolute pointer-events-none transition-all duration-300 z-10"
                  style={{
                    left: `${pctX}%`,
                    top: `${pctY}%`,
                    transform: "translate(-50%, -125%)",
                  }}
                >
                  <div className="bg-blue-600 text-white font-bold text-xs px-3.5 py-1.5 rounded-full shadow-lg shadow-blue-500/25 whitespace-nowrap flex items-center gap-1.5 ring-2 ring-white">
                    <span>{labelText}</span>
                  </div>
                </div>
              );
            })()}

            {/* HTML Floating Hover Tooltip - Dynamic auto-width, NEVER clipped or kepotong! */}
            {hoveredMonthIdx !== null && (() => {
              const m = activeMonthlyStats[hoveredMonthIdx];
              if (!m) return null;
              const L = activeMonthlyStats.length;
              const hx = L > 1 ? 80 + (hoveredMonthIdx / (L - 1)) * 700 : 430;
              const pctX = (hx / 800) * 100;

              const incPaidText = formatMoney(m.incomePaid, true);
              const incUnpaidText = formatMoney(m.incomeUnpaid, true);
              const outText = formatMoney(m.outflow, true);

              // Smart translation to prevent edge clipping
              const translateX = pctX < 20 ? "-8%" : pctX > 80 ? "-92%" : "-50%";

              return (
                <div
                  className="absolute pointer-events-none transition-all duration-150 z-20"
                  style={{
                    left: `${pctX}%`,
                    top: "4px",
                    transform: `translateX(${translateX})`,
                  }}
                >
                  <div className="bg-slate-900/95 text-white backdrop-blur-md px-4 py-1.5 rounded-full shadow-xl text-xs font-medium whitespace-nowrap flex items-center gap-2 border border-slate-700/60 ring-1 ring-black/10">
                    <span className="font-bold text-white">{m.month}:</span>
                    <span className="text-blue-400 font-semibold">Lunas {incPaidText}</span>
                    {m.incomeUnpaid > 0 && (
                      <>
                        <span className="text-slate-500">•</span>
                        <span className="text-amber-300 font-semibold">Piutang {incUnpaidText}</span>
                      </>
                    )}
                    <span className="text-slate-500">•</span>
                    <span className="text-sky-300 font-semibold">Pengeluaran {outText}</span>
                  </div>
                </div>
              );
            })()}

            {/* SVG Dynamic Curves with Pure Vector Graphics */}
            <svg
              viewBox="0 0 800 195"
              className="w-full h-48 overflow-visible select-none"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="chartGlow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563EB" stopOpacity="0.12" />
                  <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Horizontal Guidelines & Y-Axis Labels */}
              {[
                { ratio: 1, y: 35 },
                { ratio: 0.75, y: 70 },
                { ratio: 0.5, y: 105 },
                { ratio: 0.25, y: 140 },
                { ratio: 0, y: 175 },
              ].map((tick) => (
                <g key={tick.y}>
                  <text
                    x="64"
                    y={tick.y + 3.5}
                    textAnchor="end"
                    fontSize="9.5"
                    fill="#94A3B8"
                    className="select-none font-medium"
                  >
                    {formatYLabel(chartMaxVal * tick.ratio)}
                  </text>
                  <line
                    x1="72"
                    y1={tick.y}
                    x2="788"
                    y2={tick.y}
                    stroke={tick.y === 175 ? "#CBD5E1" : "#F1F5F9"}
                    strokeWidth={tick.y === 175 ? "1.2" : "1"}
                    strokeDasharray={tick.y === 175 ? undefined : "3 3"}
                  />
                </g>
              ))}

              {/* Y-Axis vertical divider line */}
              <line x1="72" y1="30" x2="72" y2="175" stroke="#E2E8F0" strokeWidth="1" />

              {/* Dynamic Path 1: Outflow (Light Blue Curve) */}
              <path
                d={activeMonthlyStats.reduce((acc, m, idx) => {
                  const L = activeMonthlyStats.length;
                  const x = L > 1 ? 80 + (idx / (L - 1)) * 700 : 430;
                  const clampedVal = Math.max(0, Math.min(m.outflow || 0, chartMaxVal));
                  const y = 175 - (clampedVal / chartMaxVal) * 140;
                  if (idx === 0) return `M ${x} ${y}`;
                  const prevX = L > 1 ? 80 + ((idx - 1) / (L - 1)) * 700 : 430;
                  const prevClamped = Math.max(0, Math.min(activeMonthlyStats[idx - 1].outflow || 0, chartMaxVal));
                  const prevY = 175 - (prevClamped / chartMaxVal) * 140;
                  const cp1x = prevX + (x - prevX) / 2;
                  const cp2x = prevX + (x - prevX) / 2;
                  return `${acc} C ${cp1x} ${prevY}, ${cp2x} ${y}, ${x} ${y}`;
                }, "")}
                fill="none"
                stroke="#93C5FD"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {/* Dynamic Path 2: Income (Royal Blue Curve) */}
              <path
                d={activeMonthlyStats.reduce((acc, m, idx) => {
                  const L = activeMonthlyStats.length;
                  const x = L > 1 ? 80 + (idx / (L - 1)) * 700 : 430;
                  const clampedVal = Math.max(0, Math.min(m.income || 0, chartMaxVal));
                  const y = 175 - (clampedVal / chartMaxVal) * 140;
                  if (idx === 0) return `M ${x} ${y}`;
                  const prevX = L > 1 ? 80 + ((idx - 1) / (L - 1)) * 700 : 430;
                  const prevClamped = Math.max(0, Math.min(activeMonthlyStats[idx - 1].income || 0, chartMaxVal));
                  const prevY = 175 - (prevClamped / chartMaxVal) * 140;
                  const cp1x = prevX + (x - prevX) / 2;
                  const cp2x = prevX + (x - prevX) / 2;
                  return `${acc} C ${cp1x} ${prevY}, ${cp2x} ${y}, ${x} ${y}`;
                }, "")}
                fill="none"
                stroke="#2563EB"
                strokeWidth="3.2"
                strokeLinecap="round"
              />

              {/* Peak Indicator Dots on Vector Layer */}
              {peakMonthObj && !hoveredMonthIdx && (() => {
                const peakIdx = activeMonthlyStats.findIndex((m) => m.month === peakMonthObj.month);
                if (peakIdx === -1) return null;
                const L = activeMonthlyStats.length;
                const peakX = L > 1 ? 80 + (peakIdx / (L - 1)) * 700 : 430;
                const clampedVal = Math.max(0, Math.min(peakMonthObj.income || 0, chartMaxVal));
                const peakY = 175 - (clampedVal / chartMaxVal) * 140;

                return (
                  <g key="peak-indicator">
                    {/* Single Pulse Halo at Peak */}
                    <circle
                      cx={peakX}
                      cy={peakY}
                      r="7"
                      fill="#BFDBFE"
                      opacity="0.8"
                    />
                    {/* Single Main Dot on Curve */}
                    <circle
                      cx={peakX}
                      cy={peakY}
                      r="4"
                      fill="#2563EB"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                  </g>
                );
              })()}

              {/* Hover Indicator if active */}
              {hoveredMonthIdx !== null && (() => {
                const m = activeMonthlyStats[hoveredMonthIdx];
                if (!m) return null;
                const L = activeMonthlyStats.length;
                const hx = L > 1 ? 80 + (hoveredMonthIdx / (L - 1)) * 700 : 430;
                const yInc = 175 - (Math.max(0, Math.min(m.income || 0, chartMaxVal)) / chartMaxVal) * 140;
                const yOut = 175 - (Math.max(0, Math.min(m.outflow || 0, chartMaxVal)) / chartMaxVal) * 140;

                return (
                  <g key="hover-guide">
                    {/* Vertical dashed guide line */}
                    <line
                      x1={hx}
                      y1={30}
                      x2={hx}
                      y2={175}
                      stroke="#3B82F6"
                      strokeWidth="1.5"
                      strokeDasharray="2 2"
                    />
                    {/* Income Point Dot */}
                    <circle cx={hx} cy={yInc} r="4.5" fill="#2563EB" stroke="#FFFFFF" strokeWidth="2" />
                    {/* Outflow Point Dot */}
                    <circle cx={hx} cy={yOut} r="4.5" fill="#93C5FD" stroke="#FFFFFF" strokeWidth="2" />
                  </g>
                );
              })()}

              {/* Interactive Hover Columns */}
              {activeMonthlyStats.map((m, idx) => {
                const L = activeMonthlyStats.length;
                const x = L > 1 ? 80 + (idx / (L - 1)) * 700 : 430;
                const colW = L > 1 ? 700 / (L - 1) : 120;
                return (
                  <rect
                    key={`hit-${m.month}`}
                    x={x - colW / 2}
                    y={25}
                    width={colW}
                    height={160}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredMonthIdx(idx)}
                    onMouseLeave={() => setHoveredMonthIdx(null)}
                  />
                );
              })}
            </svg>

            {/* Crisp HTML Month Labels Below Chart (Never Distorted/Squished!) */}
            <div className="relative h-6 mt-1 select-none">
              {activeMonthlyStats.map((m, idx) => {
                const L = activeMonthlyStats.length;
                const pctX = ((L > 1 ? 80 + (idx / (L - 1)) * 700 : 430) / 800) * 100;
                const isPeak = peakMonthObj && peakMonthObj.month === m.month;
                const isHovered = hoveredMonthIdx === idx;
                return (
                  <button
                    key={m.month}
                    type="button"
                    onMouseEnter={() => setHoveredMonthIdx(idx)}
                    onMouseLeave={() => setHoveredMonthIdx(null)}
                    className={`absolute -translate-x-1/2 text-[11px] transition-colors cursor-pointer select-none ${
                      isHovered || isPeak
                        ? "text-blue-600 font-bold"
                        : "text-slate-400 font-medium hover:text-slate-700"
                    }`}
                    style={{ left: `${pctX}%` }}
                  >
                    {m.month}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Timeline Scrubber Bar (Kayak line bisa digeser-geser) */}
          <div className="mt-4 pt-3 border-t border-slate-100">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1 mr-1">
                  <SlidersHorizontal className="h-3 w-3 text-blue-600" />
                  <span>Akses Cepat Geser:</span>
                </span>
                {[
                  { label: "1B", start: 10, end: 10, title: "1 Bulan (Nov)" },
                  { label: "3B", start: 8, end: 10, title: "3 Bulan (Sep - Nov)" },
                  { label: "6B", start: 5, end: 10, title: "6 Bulan (Jun - Nov)" },
                  { label: "YTD", start: 0, end: 10, title: "Awal Tahun s/d Nov" },
                  { label: "1T (Semua)", start: 0, end: 11, title: "1 Tahun Penuh (Jan - Des)" },
                ].map((p) => {
                  const isActive = startMonthIdx === p.start && endMonthIdx === p.end;
                  return (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => handleSetMonthRange(p.start, p.end)}
                      className={`px-2 py-0.5 rounded-lg text-[10.5px] font-bold transition-all cursor-pointer ${
                        isActive
                          ? "bg-blue-600 text-white shadow-2xs"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                      title={p.title}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>

              <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-blue-600" />
                <span>
                  Rentang: {MONTH_NAMES[startMonthIdx]} 2026 – {MONTH_NAMES[endMonthIdx]} 2026
                </span>
                <span className="text-slate-400 text-[10px]">
                  ({endMonthIdx - startMonthIdx + 1} Bulan)
                </span>
              </div>
            </div>

            {/* Draggable Scrubber Track & Dual Slider Line */}
            <div className="relative pt-3 pb-2 px-1 select-none">
              {/* Background Track Line */}
              <div className="relative h-2.5 rounded-full bg-slate-100 w-full overflow-hidden">
                {/* Active Colored Slider Segment (Garis aktif yang digeser) */}
                <div
                  className="absolute top-0 bottom-0 bg-blue-600 rounded-full transition-all duration-75 shadow-xs"
                  style={{
                    left: `${(startMonthIdx / 11) * 100}%`,
                    width: `${Math.max(3, ((endMonthIdx - startMonthIdx) / 11) * 100)}%`,
                  }}
                />
              </div>

              {/* Dual Range Sliders for effortless dragging */}
              <div className="relative -mt-3.5 h-6">
                <input
                  type="range"
                  min={0}
                  max={11}
                  step={1}
                  value={startMonthIdx}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (val <= endMonthIdx) {
                      handleSetMonthRange(val, endMonthIdx);
                    }
                  }}
                  className="range-slider-thumb absolute w-full top-0 h-6 appearance-none bg-transparent cursor-grab active:cursor-grabbing z-20"
                  title={`Geser Bulan Awal: ${MONTH_NAMES[startMonthIdx]}`}
                />
                <input
                  type="range"
                  min={0}
                  max={11}
                  step={1}
                  value={endMonthIdx}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (val >= startMonthIdx) {
                      handleSetMonthRange(startMonthIdx, val);
                    }
                  }}
                  className="range-slider-thumb absolute w-full top-0 h-6 appearance-none bg-transparent cursor-grab active:cursor-grabbing z-20"
                  title={`Geser Bulan Akhir: ${MONTH_NAMES[endMonthIdx]}`}
                />
              </div>

              {/* Month Labels along the Scrubber */}
              <div className="flex justify-between text-[10px] font-semibold text-slate-400 mt-0.5 px-0.5">
                {MONTH_NAMES.map((m, idx) => {
                  const inRange = idx >= startMonthIdx && idx <= endMonthIdx;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        if (idx < startMonthIdx) handleSetMonthRange(idx, endMonthIdx);
                        else if (idx > endMonthIdx) handleSetMonthRange(startMonthIdx, idx);
                        else handleSetMonthRange(idx, idx);
                      }}
                      className={`cursor-pointer transition-colors ${
                        inRange ? "text-blue-600 font-bold" : "hover:text-slate-700"
                      }`}
                    >
                      {m}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

        {/* Custom Looker Studio Cards inside Ringkasan */}
        <div className="mt-8 space-y-4 pt-6 border-t border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Layout className="h-4 w-4 text-blue-600" />
                <h3 className="text-base font-bold text-slate-900">
                  Kartu Analisis Kustom (Google Looker Style)
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-bold">
                  {customWidgets.length} Widget Aktif
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Kustomisasi variabel metrik, jenis grafik, judul, dan lebar kolom sesuai kebutuhan Anda.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAddDashboardModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-xs font-bold text-blue-700 hover:bg-blue-100 transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah / Atur Widget</span>
              </button>
              <button
                type="button"
                onClick={handleResetLookerWidgets}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
              >
                <RotateCcw className="h-3 w-3 text-slate-400" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-5">
            {customWidgets.map((w, idx) => renderLookerWidgetCard(w, idx))}
          </div>
        </div>
      </div>
      )}

      {/* TAB 3: DEDICATED GOOGLE LOOKER FINANCIAL CANVAS */}
      {dashboardSubTab === "looker" && (
        <div className="space-y-6">
          <div className="rounded-3xl border border-blue-200/80 bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-white p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-blue-700 uppercase tracking-wider">
                <Layout className="h-4 w-4" />
                <span>Google Looker Studio - Canvas Analisis Kustom</span>
              </div>
              <h2 className="mt-1 text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Kanvas Kustomisasi Metrik Finansial
              </h2>
              <p className="mt-1 text-xs text-slate-500 max-w-2xl leading-relaxed">
                Rancang tata letak dashboard bisnis Anda sendiri layaknya Google Looker. Tambahkan indikator arus kas, laba penjualan, beban operasional, umur piutang, hingga efisiensi lini produksi.
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setShowAddDashboardModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-blue-600 text-white font-semibold text-xs shadow-xs hover:bg-blue-700 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Tambah / Desain Kartu Baru</span>
              </button>
              <button
                type="button"
                onClick={handleResetLookerWidgets}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-white text-slate-600 font-semibold text-xs hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5 text-slate-400" />
                <span>Pengaturan Awal</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-5">
            {customWidgets.map((w, idx) => renderLookerWidgetCard(w, idx))}
          </div>
        </div>
      )}

      {/* Modal 1: Tambah Rekening Kas/Bank */}
      <Modal
        open={showAddAccountModal}
        onClose={() => setShowAddAccountModal(false)}
        title="Tambah Rekening Kas / Bank"
        subtitle="Simpan data rekening baru ke database sistem"
      >
        <form onSubmit={handleSaveAccount} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Rekening / Akun
            </label>
            <input
              type="text"
              required
              value={newAccName}
              onChange={(e) => setNewAccName(e.target.value)}
              placeholder="Contoh: BCA Operasional PT Asia Plastic"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Bank / Lembaga
              </label>
              <select
                value={newAccBank}
                onChange={(e) => setNewAccBank(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
              >
                <option value="Bank BCA">Bank BCA</option>
                <option value="Bank Mandiri">Bank Mandiri</option>
                <option value="Bank BNI">Bank BNI</option>
                <option value="Bank BRI">Bank BRI</option>
                <option value="Kas Tunai">Kas Tunai (Petty Cash)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mata Uang
              </label>
              <select
                value={newAccCurrency}
                onChange={(e) => setNewAccCurrency(e.target.value as "IDR" | "USD")}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
              >
                <option value="IDR">IDR (Rupiah)</option>
                <option value="USD">USD (Dollar)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kode Akun (Buku Besar)
              </label>
              <input
                type="text"
                value={newAccCode}
                onChange={(e) => setNewAccCode(e.target.value)}
                placeholder="1-10001"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Saldo Awal
              </label>
              <input
                type="number"
                value={newAccBalance || ""}
                onChange={(e) => setNewAccBalance(Number(e.target.value))}
                placeholder="0"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton onClick={() => setShowAddAccountModal(false)}>
              Batal
            </SecondaryButton>
            <PrimaryButton type="submit">
              Simpan Rekening
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Modal 2: Transfer Dana Antar Rekening */}
      <Modal
        open={showTransferModal}
        onClose={() => setShowTransferModal(false)}
        title="Transfer Dana Antar Rekening"
        subtitle="Memindahkan saldo secara riil antar rekening kas & bank"
      >
        <form onSubmit={handleTransferFunds} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Dari Rekening Sumber
              </label>
              <select
                required
                value={fromAccId}
                onChange={(e) => setFromAccId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
              >
                <option value="">Pilih Sumber</option>
                {safeAccounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({formatIDR(a.balanceBank)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ke Rekening Tujuan
              </label>
              <select
                required
                value={toAccId}
                onChange={(e) => setToAccId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
              >
                <option value="">Pilih Tujuan</option>
                {safeAccounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({formatIDR(a.balanceBank)})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nominal Transfer (IDR)
            </label>
            <input
              type="number"
              required
              min={1}
              value={transferAmount || ""}
              onChange={(e) => setTransferAmount(Number(e.target.value))}
              placeholder="0"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Catatan / Referensi
            </label>
            <input
              type="text"
              value={transferNote}
              onChange={(e) => setTransferNote(e.target.value)}
              placeholder="Contoh: Pemindahan dana operasional harian"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton onClick={() => setShowTransferModal(false)}>
              Batal
            </SecondaryButton>
            <PrimaryButton type="submit">
              Kirim Transfer
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Modal 3: Tambah Tugas & Catatan (Sama persis seperti di tab /tugas) */}
      <Modal
        open={showAddNoteModal}
        onClose={() => setShowAddNoteModal(false)}
        title="Buat Tugas / Catatan Finansial Baru"
        subtitle="Tugas & catatan akan tersimpan di sistem dan tampil pada dashboard & tab tugas"
      >
        <form onSubmit={handleSaveNote} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Judul Tugas / Catatan <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Contoh: Persetujuan PO Bahan Baku HDPE 10 Ton"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Tingkat Severity (Prioritas) <span className="text-rose-500">*</span>
              </label>
              <select
                value={noteSeverity}
                onChange={(e) => setNoteSeverity(e.target.value as TaskSeverity)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
              >
                <option value="Kritis">Kritis</option>
                <option value="Tinggi">Tinggi</option>
                <option value="Sedang">Sedang</option>
                <option value="Rendah">Rendah</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Tipe Tugas <span className="text-rose-500">*</span>
              </label>
              <select
                value={noteType}
                onChange={(e) => setNoteType(e.target.value as TaskType)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
              >
                <option value="Persetujuan">Persetujuan</option>
                <option value="Perpajakan">Perpajakan</option>
                <option value="Pembayaran">Pembayaran</option>
                <option value="Rekonsiliasi">Rekonsiliasi</option>
                <option value="Operasional Pabrik">Operasional Pabrik</option>
                <option value="Catatan Internal">Catatan Internal</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Deskripsi & Instruksi Kerja Detail
            </label>
            <textarea
              rows={3}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Tuliskan detail pekerjaan, syarat dokumen, atau instruksi persetujuan..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-blue-500 leading-relaxed"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Jatuh Tempo (Due Date)
              </label>
              <DatePicker
                value={noteDueDate}
                onChange={(val) => setNoteDueDate(val)}
                placeholder="Pilih tanggal jatuh tempo..."
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Penanggung Jawab (Assignee)
              </label>
              <input
                type="text"
                value={noteAssignee}
                onChange={(e) => setNoteAssignee(e.target.value)}
                placeholder="Contoh: Finance Team"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Dokumen Terkait (Opsional)
              </label>
              <input
                type="text"
                value={noteRelatedDoc}
                onChange={(e) => setNoteRelatedDoc(e.target.value)}
                placeholder="Contoh: PO-2026-004"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <SecondaryButton onClick={() => setShowAddNoteModal(false)}>
              Batal
            </SecondaryButton>
            <PrimaryButton type="submit">
              Simpan Tugas
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Modal 4: Perbarui Kurs Valuta Asing */}
      <Modal
        open={showCurrencyModal}
        onClose={() => setShowCurrencyModal(false)}
        title="Perbarui Kurs Valuta Asing"
        subtitle="Sinkronkan dengan live API atau atur nilai tukar USD dan EUR secara manual"
      >
        <div className="mb-4 rounded-xl border border-blue-100 bg-blue-50/50 p-3 flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-blue-900">Data Tersimpan</div>
            <div className="text-[11px] text-blue-700">Sumber: open.er-api.com · Update: {lastCurrencySync}</div>
          </div>
          <button
            type="button"
            onClick={() => {
              fetchLiveRates(true);
              setShowCurrencyModal(false);
            }}
            className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-blue-700"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${currencySyncing ? "animate-spin" : ""}`} />
            <span>Sync Live API</span>
          </button>
        </div>

        <form onSubmit={handleSaveCurrencies} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Kurs USD / IDR Manual (Rupiah per 1 USD)
            </label>
            <input
              type="number"
              required
              value={usdRateInput}
              onChange={(e) => setUsdRateInput(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Kurs EUR / IDR Manual (Rupiah per 1 EUR)
            </label>
            <input
              type="number"
              required
              value={eurRateInput}
              onChange={(e) => setEurRateInput(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <SecondaryButton onClick={() => setShowCurrencyModal(false)}>
              Batal
            </SecondaryButton>
            <PrimaryButton type="submit">
              Simpan Penyesuaian
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Modal 5: Rentang Tanggal & Periode Finansial Kustom */}
      <Modal
        open={showDateRangeModal}
        onClose={() => setShowDateRangeModal(false)}
        title="Atur Periode & Rentang Tanggal"
        subtitle="Pilih preset tanggal cepat atau tentukan rentang tanggal kustom untuk analisis finansial"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Pilihan Cepat (Quick Presets)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { id: "bulan-ini", label: "Bulan Ini" },
                { id: "7-hari", label: "7 Hari Terakhir" },
                { id: "30-hari", label: "30 Hari Terakhir" },
                { id: "tahun-ini", label: "Tahun Berjalan 2026" },
                { id: "semua", label: "Semua Waktu" },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPreset(p.id as any)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold text-center transition-all ${
                    datePreset === p.id
                      ? "border-blue-600 bg-blue-50 text-blue-700 shadow-2xs"
                      : "border-slate-200 hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <h4 className="text-xs font-semibold text-slate-700 mb-2">
              Atau Tentukan Rentang Tanggal Manual:
            </h4>
            <form onSubmit={handleApplyCustomDate} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Dari Tanggal (Mulai)
                  </label>
                  <DatePicker
                    value={customStartDate}
                    onChange={(val) => setCustomStartDate(val)}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Sampai Tanggal (Selesai)
                  </label>
                  <DatePicker
                    value={customEndDate}
                    onChange={(val) => setCustomEndDate(val)}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <SecondaryButton onClick={() => setShowDateRangeModal(false)}>
                  Batal
                </SecondaryButton>
                <PrimaryButton type="submit">
                  Terapkan Rentang Tanggal
                </PrimaryButton>
              </div>
            </form>
          </div>
        </div>
      </Modal>

      {/* Modal 6: Drilldown Info Performa Bisnis ("Dapatkan info lebih lanjut") */}
      <Modal
        open={drilldownModal.open}
        onClose={() => setDrilldownModal((prev) => ({ ...prev, open: false }))}
        title={drilldownModal.title}
        subtitle={drilldownModal.subtitle}
        maxWidth="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-2xl bg-slate-50 p-4 border border-slate-200">
            <div>
              <div className="text-xs text-slate-500 font-medium">Akumulasi Nilai</div>
              <div className="text-xl font-bold text-slate-900 num">
                {formatIDR(drilldownModal.total)}
              </div>
            </div>
            <Link
              href={drilldownModal.type === "sales" ? "/penjualan" : "/pembelian"}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors"
            >
              <span>Buka Menu {drilldownModal.type === "sales" ? "Penjualan" : "Pembelian"}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="max-h-72 overflow-y-auto rounded-2xl border border-slate-200 divide-y divide-slate-100">
            {drilldownModal.items.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                Tidak ada dokumen transaksi pada kategori periode ini.
              </div>
            ) : (
              drilldownModal.items.map((item: any) => {
                const unpaid = Math.max(0, (item.total || 0) - (item.paid || 0));
                return (
                  <div
                    key={item.id || item.number}
                    className="p-3.5 hover:bg-slate-50 transition-colors flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-blue-600 num">{item.number}</span>
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                          {item.date}
                        </span>
                        {item.dueDate && (
                          <span className="text-[10px] text-slate-400">
                            Tempo: {item.dueDate}
                          </span>
                        )}
                      </div>
                      <div className="text-slate-800 font-medium mt-0.5">
                        {item.customer || item.vendor || item.payee}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-slate-900 num">
                        {formatIDR(item.total)}
                      </div>
                      {unpaid > 0 && item.status !== "Lunas" && (
                        <div className="text-[10px] font-semibold text-rose-600 num">
                          Sisa: {formatIDR(unpaid)}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="flex justify-end pt-2">
            <SecondaryButton onClick={() => setDrilldownModal((prev) => ({ ...prev, open: false }))}>
              Tutup
            </SecondaryButton>
          </div>
        </div>
      </Modal>

      {/* Modal 7: Tambah / Kustomisasi Dashboard (Google Looker Studio Style) */}
      <Modal
        open={showAddDashboardModal || showCustomizeModal}
        onClose={() => {
          setShowAddDashboardModal(false);
          setShowCustomizeModal(false);
        }}
        title="Kustomisasi & Desain Dashboard (Google Looker Style)"
        subtitle="Atur tata letak, variabel metrik, jenis grafik, dan kartu visualisasi finansial Anda"
        maxWidth="max-w-3xl"
      >
        <div className="space-y-6 max-h-[75vh] overflow-y-auto pr-1">
          {/* Section 1: Pilih Tampilan Utama */}
          <div>
            <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block mb-2">
              1. Pilih Tampilan Utama Dashboard
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => {
                  setDashboardSubTab("ringkasan");
                  notify("Beralih ke Ringkasan.");
                }}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  dashboardSubTab === "ringkasan"
                    ? "border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20 shadow-xs"
                    : "border-slate-200 hover:border-slate-300 bg-white"
                }`}
              >
                <div className="font-bold text-xs text-slate-900 flex items-center justify-between">
                  <span>Ringkasan</span>
                  <Layers className="h-4 w-4 text-blue-600" />
                </div>
                <div className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  Saldo kas & bank, health score, balance curve, dan kartu kustom.
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDashboardSubTab("performa");
                  notify("Tampilan aktif beralih ke Performa Bisnis (Mekari).");
                }}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  dashboardSubTab === "performa"
                    ? "border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20 shadow-xs"
                    : "border-slate-200 hover:border-slate-300 bg-white"
                }`}
              >
                <div className="font-bold text-xs text-slate-900 flex items-center justify-between">
                  <span>Performa Bisnis</span>
                  <BarChart2 className="h-4 w-4 text-blue-600" />
                </div>
                <div className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  Arus kas bar chart, performa status penjualan & pembelian (Mekari).
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDashboardSubTab("looker");
                  notify("Tampilan aktif beralih ke Kanvas Kustom (Looker Studio).");
                }}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  dashboardSubTab === "looker"
                    ? "border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20 shadow-xs"
                    : "border-slate-200 hover:border-slate-300 bg-white"
                }`}
              >
                <div className="font-bold text-xs text-slate-900 flex items-center justify-between">
                  <span>Kanvas Looker</span>
                  <Layout className="h-4 w-4 text-blue-600" />
                </div>
                <div className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  Kanvas khusus kartu analitik kustom penuh tanpa batas.
                </div>
              </button>
            </div>

            <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
              <span className="flex items-center gap-1.5">
                <Settings className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                <span>Ingin menyembunyikan tab tertentu atau menyembunyikan dashboard dari menu navigasi sidebar?</span>
              </span>
              <Link
                href="/pengaturan#sec-dashboard-config"
                onClick={() => {
                  setShowAddDashboardModal(false);
                  setShowCustomizeModal(false);
                }}
                className="font-bold text-blue-600 hover:text-blue-700 hover:underline shrink-0"
              >
                Buka Pengaturan Visibilitas &rarr;
              </Link>
            </div>
          </div>

          {/* Section 2: Looker Widget Builder Form */}
          <div className="rounded-3xl border border-blue-200/80 bg-blue-50/30 p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-blue-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                  <span>2. Desain Kartu Analisis Baru (Looker Builder)</span>
                </h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Tentukan metrik, judul kustom, jenis visualisasi, dan lebar kolom layout.
                </p>
              </div>
            </div>

            <form onSubmit={handleAddLookerWidget} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Judul Kartu Analisis (Custom Title)
                  </label>
                  <input
                    type="text"
                    value={builderTitle}
                    onChange={(e) => setBuilderTitle(e.target.value)}
                    placeholder="Contoh: Pertumbuhan Penjualan Q4"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Variabel Data / Sumber Metrik
                  </label>
                  <select
                    value={builderVariable}
                    onChange={(e) => setBuilderVariable(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="sales">Penjualan (Sales, Invoice & Tagihan)</option>
                    <option value="expenses">Beban Operasional Pabrik & Distribusi</option>
                    <option value="cashflow">Arus Kas (Kas Masuk vs Kas Keluar)</option>
                    <option value="aging_ar">Analisis Umur Piutang (Aging AR)</option>
                    <option value="budget">Plafon Anggaran vs Realisasi Biaya</option>
                    <option value="inventory">Valuasi Persediaan & Nilai Gudang</option>
                    <option value="health">Rasio Likuiditas & Health Score Finansial</option>
                    <option value="production">Output Produksi & Work Order Pabrik</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Tipe Grafik / Visualisasi
                  </label>
                  <select
                    value={builderChartType}
                    onChange={(e) => setBuilderChartType(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="bar">Diagram Batang (Bar Chart)</option>
                    <option value="line">Kurva Tren Garis (Line Chart)</option>
                    <option value="donut">Diagram Proporsi (Donut Chart)</option>
                    <option value="kpi">Kartu Angka Fokus (Scorecard / KPI)</option>
                    <option value="table">Tabel Data Ringkasan</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Tata Letak / Lebar Kolom
                  </label>
                  <select
                    value={builderColSpan}
                    onChange={(e) => setBuilderColSpan(Number(e.target.value) as any)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  >
                    <option value={12}>12 Kolom (Lebar Penuh / Full Width)</option>
                    <option value={6}>6 Kolom (Setengah / 2 Kartu Per Baris)</option>
                    <option value={4}>4 Kolom (Sepertiga / 3 Kartu Per Baris)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Warna Aksen Visual
                  </label>
                  <select
                    value={builderColorScheme}
                    onChange={(e) => setBuilderColorScheme(e.target.value as any)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="blue">Biru Korporat</option>
                    <option value="emerald">Hijau Zamrud</option>
                    <option value="purple">Ungu Elegan</option>
                    <option value="amber">Oranye Amber</option>
                    <option value="rose">Merah Mawar</option>
                    <option value="indigo">Nila Modern</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-all flex items-center gap-1.5"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambahkan Kartu ke Dashboard</span>
                </button>
              </div>
            </form>
          </div>

          {/* Section 3: Daftar Kartu Terpasang */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                3. Daftar Kartu Terpasang ({customWidgets.length} Widget)
              </label>
              <button
                type="button"
                onClick={handleResetLookerWidgets}
                className="text-[11px] text-slate-500 hover:text-slate-800 font-medium flex items-center gap-1"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset ke Default</span>
              </button>
            </div>

            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white overflow-hidden">
              {customWidgets.map((w, idx) => (
                <div key={w.id} className="p-3 flex items-center justify-between text-xs hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <span className="h-6 w-6 rounded-lg bg-slate-100 font-bold text-[11px] text-slate-500 flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <div>
                      <div className="font-bold text-slate-900">{w.title}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-2">
                        <span className="capitalize">{w.variable.replace("_", " ")}</span>
                        <span>·</span>
                        <span className="capitalize">{w.chartType}</span>
                        <span>·</span>
                        <span>{w.colSpan} Kolom</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleMoveLookerWidget(idx, "up")}
                      disabled={idx === 0}
                      className="p-1 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-800 disabled:opacity-30 disabled:cursor-not-allowed"
                      title="Geser ke Atas"
                    >
                      <MoveUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveLookerWidget(idx, "down")}
                      disabled={idx === customWidgets.length - 1}
                      className="p-1 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-800 disabled:opacity-30 disabled:cursor-not-allowed"
                      title="Geser ke Bawah"
                    >
                      <MoveDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteLookerWidget(w.id)}
                      className="p-1 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100"
                      title="Hapus Kartu"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 4: Modal Footer */}
          <div className="flex justify-end pt-3 border-t border-slate-100">
            <PrimaryButton
              onClick={() => {
                setShowAddDashboardModal(false);
                setShowCustomizeModal(false);
              }}
            >
              Simpan & Terapkan Konfigurasi
            </PrimaryButton>
          </div>
        </div>
      </Modal>

      {/* Modal 8: Analisis Performa Penjualan AI */}
      <Modal
        open={showAIAnalysisModal}
        onClose={() => setShowAIAnalysisModal(false)}
        title="Analisis Performa Penjualan & Arus Kas"
        subtitle="Dianalisis secara otomatis oleh Nala AI berdasarkan transaksi terkini"
        maxWidth="max-w-xl"
      >
        <div className="space-y-4">
          <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-xs space-y-2.5">
            <div className="flex items-center gap-2 font-bold text-blue-950 text-sm">
              <Sparkles className="h-4 w-4 text-blue-600" />
              <span>Insight Eksekutif Nala AI</span>
            </div>
            <p className="text-slate-700 leading-relaxed">
              Total omzet penjualan tercatat sebesar{" "}
              <strong className="text-slate-900 num">
                {formatIDR(salesStatsPerforma.paidTotal + salesStatsPerforma.unpaidTotal)}
              </strong>
              . Tingkat pelunasan piutang pelanggan saat ini mencapai{" "}
              <strong className="text-blue-700">
                {salesStatsPerforma.paidTotal + salesStatsPerforma.unpaidTotal > 0
                  ? Math.round(
                      (salesStatsPerforma.paidTotal /
                        (salesStatsPerforma.paidTotal + salesStatsPerforma.unpaidTotal)) *
                        100
                    )
                  : 0}
                %
              </strong>
              . Terdapat <strong>{salesStatsPerforma.overdueCount} faktur jatuh tempo</strong> senilai{" "}
              <strong className="text-rose-600 num">{formatIDR(salesStatsPerforma.overdueTotal)}</strong>{" "}
              yang membutuhkan penagihan segera.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="p-3 rounded-2xl border border-slate-200 bg-slate-50">
              <div className="text-[10px] font-bold text-slate-500 uppercase">Piutang Lancar</div>
              <div className="text-xs sm:text-sm font-bold text-amber-700 mt-1 num">
                {formatIDR(Math.max(0, salesStatsPerforma.unpaidTotal - salesStatsPerforma.overdueTotal))}
              </div>
            </div>
            <div className="p-3 rounded-2xl border border-slate-200 bg-slate-50">
              <div className="text-[10px] font-bold text-slate-500 uppercase">Piutang Kritis</div>
              <div className="text-xs sm:text-sm font-bold text-rose-600 mt-1 num">
                {formatIDR(salesStatsPerforma.overdueTotal)}
              </div>
            </div>
            <div className="p-3 rounded-2xl border border-slate-200 bg-slate-50">
              <div className="text-[10px] font-bold text-slate-500 uppercase">Kas Masuk Lunas</div>
              <div className="text-xs sm:text-sm font-bold text-emerald-700 mt-1 num">
                {formatIDR(salesStatsPerforma.paidTotal)}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-800">Rekomendasi Tindakan Finansial:</div>
            <div className="space-y-1.5 text-xs text-slate-600">
              <div className="flex items-start gap-2 p-2.5 rounded-xl border border-slate-100 bg-white">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Prioritaskan penagihan pada{" "}
                  <strong>{salesStatsPerforma.overdueCount} faktur lewat tempo</strong> untuk
                  memperkuat likuiditas kas operasional.
                </span>
              </div>
              <div className="flex items-start gap-2 p-2.5 rounded-xl border border-slate-100 bg-white">
                <CheckCircle2 className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                <span>
                  Sinkronisasikan penerimaan pembayaran bank BCA/Mandiri dengan faktur penjualan di
                  modul <strong>Rekonsiliasi Bank</strong>.
                </span>
              </div>
            </div>
          </div>

          <div className="flex justify-between items-center pt-2 border-t border-slate-100">
            <Link
              href="/penjualan"
              onClick={() => setShowAIAnalysisModal(false)}
              className="text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1"
            >
              <span>Buka Menu Penjualan & Piutang</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <PrimaryButton onClick={() => setShowAIAnalysisModal(false)}>
              Tutup Analisis
            </PrimaryButton>
          </div>
        </div>
      </Modal>


    </div>
  );
}
