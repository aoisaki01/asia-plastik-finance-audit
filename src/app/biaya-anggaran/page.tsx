"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Plus, RefreshCw, Lock, CreditCard, Check, Calculator, Trash2, Search, Clock, Filter, Calendar, Eye, ArrowUpRight } from "lucide-react";
import {
  Card,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  SlideDrawer,
  Modal,
  EmptyState,
  StatTile,
  StatusBadge,
  Tabs,
} from "@/components/ui/Primitives";
import {
  BUDGET_ROWS,
  EXPENSES,
  BANK_ACCOUNTS,
  BANK_MUTATIONS,
  ExpenseItem,
  BudgetRow,
  BankAccount,
  BankMutation,
  AuditLogItem,
} from "@/data/mock-data";
import { formatIDR, formatPct } from "@/lib/format";
import { useAppContext } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { useRtdbState } from "@/lib/useRtdbState";
import { canApproveTransactions } from "@/lib/auth-policy";

export interface BudgetMatrixRow {
  code: string;
  name: string;
  category: "Revenue" | "Cost of Sales";
  prevPeriods: [number, number, number]; // Okt 2025, Nov 2025, Des 2025
  monthlyTargets: number[]; // Jan - Des 2026 (12 bulan)
}

const DEFAULT_BUDGET_MATRIX: BudgetMatrixRow[] = [
  // Revenue
  {
    code: "4-40000",
    name: "Pendapatan Penjualan",
    category: "Revenue",
    prevPeriods: [450000000, 520000000, 610000000],
    monthlyTargets: [600000000, 620000000, 650000000, 640000000, 680000000, 700000000, 720000000, 750000000, 740000000, 780000000, 800000000, 850000000],
  },
  {
    code: "4-40100",
    name: "Diskon Penjualan",
    category: "Revenue",
    prevPeriods: [5000000, 6000000, 7500000],
    monthlyTargets: [6000000, 6500000, 7000000, 7000000, 7500000, 8000000, 8000000, 8500000, 8500000, 9000000, 9500000, 10000000],
  },
  {
    code: "4-40200",
    name: "Retur Penjualan",
    category: "Revenue",
    prevPeriods: [2000000, 3000000, 1500000],
    monthlyTargets: [2500000, 2500000, 2500000, 2500000, 3000000, 3000000, 3000000, 3000000, 3500000, 3500000, 3500000, 4000000],
  },
  {
    code: "4-40201",
    name: "Pendapatan Belum Ditagih",
    category: "Revenue",
    prevPeriods: [15000000, 12000000, 18000000],
    monthlyTargets: [15000000, 15000000, 15000000, 15000000, 15000000, 15000000, 15000000, 15000000, 15000000, 15000000, 15000000, 15000000],
  },
  // Cost of Sales
  {
    code: "5-50000",
    name: "Beban Pokok Pendapatan",
    category: "Cost of Sales",
    prevPeriods: [280000000, 310000000, 370000000],
    monthlyTargets: [360000000, 370000000, 390000000, 380000000, 410000000, 420000000, 430000000, 450000000, 440000000, 470000000, 480000000, 510000000],
  },
  {
    code: "5-50100",
    name: "Diskon Pembelian",
    category: "Cost of Sales",
    prevPeriods: [4000000, 5000000, 6000000],
    monthlyTargets: [5000000, 5000000, 5500000, 5500000, 6000000, 6000000, 6500000, 6500000, 7000000, 7000000, 7500000, 8000000],
  },
  {
    code: "5-50200",
    name: "Retur Pembelian",
    category: "Cost of Sales",
    prevPeriods: [1000000, 1500000, 2000000],
    monthlyTargets: [1500000, 1500000, 1500000, 1500000, 2000000, 2000000, 2000000, 2000000, 2000000, 2000000, 2000000, 2000000],
  },
  {
    code: "5-50300",
    name: "Pengiriman & Pengangkutan",
    category: "Cost of Sales",
    prevPeriods: [12000000, 14000000, 16000000],
    monthlyTargets: [15000000, 15500000, 16000000, 16000000, 17000000, 17500000, 18000000, 18500000, 18500000, 19000000, 19500000, 20000000],
  },
  {
    code: "5-50400",
    name: "Biaya Impor",
    category: "Cost of Sales",
    prevPeriods: [25000000, 30000000, 45000000],
    monthlyTargets: [35000000, 35000000, 40000000, 35000000, 40000000, 40000000, 45000000, 45000000, 40000000, 50000000, 50000000, 55000000],
  },
];

export default function BiayaAnggaranPage() {
  const { notify, confirmAction } = useAppContext();
  const { authorizedRecord } = useAuth();
  const userRole = authorizedRecord?.role ?? "Owner";
  const canApprove = canApproveTransactions(userRole);
  const [tab, setTab] = useState<"biaya" | "anggaran" | "rincian-anggaran">("biaya");

  // Edit budget modal state
  const [editBudgetModal, setEditBudgetModal] = useState<{ account: string; budget: number } | null>(null);

  // Rincian Anggaran multi-bulan state
  const [budgetMatrix, setBudgetMatrix] = useRtdbState<BudgetMatrixRow[]>("budget_matrix", DEFAULT_BUDGET_MATRIX);
  const [matrixStartMonth, setMatrixStartMonth] = useState("Jan 2026");
  const [matrixHorizon, setMatrixHorizon] = useState("12 bulan kedepan");
  const [editingCell, setEditingCell] = useState<{ code: string; monthIndex: number } | null>(null);

  // Firebase RTDB States
  const [expenses, setExpenses] = useRtdbState<ExpenseItem[]>(
    "expenses",
    EXPENSES
  );
  const [budgetRows, setBudgetRows] = useRtdbState<BudgetRow[]>(
    "budget_rows",
    BUDGET_ROWS
  );
  const [accounts, setAccounts] = useRtdbState<BankAccount[]>(
    "bank_accounts",
    BANK_ACCOUNTS
  );
  const [mutations, setMutations] = useRtdbState<BankMutation[]>(
    "bank_mutations",
    BANK_MUTATIONS
  );

  const safeExpenses = Array.isArray(expenses) ? expenses : [];
  const safeBudgets = Array.isArray(budgetRows) ? budgetRows : [];
  const safeAccounts = Array.isArray(accounts) ? accounts : [];
  const safeMutations = Array.isArray(mutations) ? mutations : [];

  // Modals & Drawers
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [comingSoonModal, setComingSoonModal] = useState<string | null>(null);
  const [addBudgetOpen, setAddBudgetOpen] = useState(false);

  // Form states for creating expense
  const [newCategory, setNewCategory] = useState("Beban Operasional Kantor");
  const [newPayee, setNewPayee] = useState("");
  const [newAmount, setNewAmount] = useState<number>(0);
  const [expenseDate, setExpenseDate] = useState("2026-11-13");
  const [newTag, setNewTag] = useState("Proyek Jakarta");
  const [newRecurring, setNewRecurring] = useState(false);
  const [expenseAccountId, setExpenseAccountId] = useState("");

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("semua");
  const [statusFilter, setStatusFilter] = useState("semua");
  const [dateFilter, setDateFilter] = useState("semua");
  const [logDrawerOpen, setLogDrawerOpen] = useState(false);
  const [auditLogs, setAuditLogs] = useRtdbState<AuditLogItem[]>("audit_logs", []);

  // Form states for adding budget target
  const [budgetAccount, setBudgetAccount] = useState("Beban Gaji & Upah");
  const [budgetAmount, setBudgetAmount] = useState<number>(50000000);

  // Dynamic KPI Calculations from Real Firebase Data
  const totalExpenseCost = safeExpenses.reduce((sum, e) => sum + e.amount, 0);

  const unpaidExpenses = safeExpenses
    .filter((e) => e.status !== "Lunas")
    .reduce((sum, e) => sum + e.amount, 0);

  const totalBudgetTarget = safeBudgets.reduce((sum, b) => sum + b.budget, 0);
  const realizationPct =
    totalBudgetTarget > 0
      ? ((totalExpenseCost / totalBudgetTarget) * 100).toFixed(1)
      : totalExpenseCost > 0
      ? "100.0"
      : "0.0";

  const remainingBudget = Math.max(0, totalBudgetTarget - totalExpenseCost);

  const filteredExpenses = safeExpenses.filter((e) => {
    if (categoryFilter !== "semua" && e.category !== categoryFilter) return false;
    if (statusFilter !== "semua" && e.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNum = e.number.toLowerCase().includes(q);
      const matchPayee = e.payee.toLowerCase().includes(q);
      const matchCat = e.category.toLowerCase().includes(q);
      if (!matchNum && !matchPayee && !matchCat) return false;
    }
    if (dateFilter === "bulan-ini" && !e.date.startsWith("2026-11")) return false;
    return true;
  });

  const handleCreateExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPayee.trim() || newAmount <= 0) return;

    const created: ExpenseItem = {
      id: `exp-${Date.now()}`,
      number: `EXP-2026-${500 + safeExpenses.length + 1}`,
      date: expenseDate || new Date().toISOString().split("T")[0],
      category: newCategory,
      payee: newPayee.trim(),
      tag: newTag,
      recurring: newRecurring ? "Bulanan" : undefined,
      source: "Mekari Jurnal",
      amount: newAmount,
      status: "Lunas",
    };

    // Deduct from bank account if chosen
    if (expenseAccountId) {
      setAccounts((prev) =>
        prev.map((a) =>
          a.id === expenseAccountId
            ? {
                ...a,
                balanceBank: a.balanceBank - newAmount,
                balanceBook: a.balanceBook - newAmount,
              }
            : a
        )
      );

      const newMut: BankMutation = {
        id: `mut-${Date.now()}`,
        date: new Date().toISOString().split("T")[0],
        description: `Beban ${created.category} (${created.payee})`,
        amount: newAmount,
        direction: "DB",
        status: "Terekonsiliasi",
        matchedDoc: created.number,
      };
      setMutations([newMut, ...safeMutations]);
    }

    setExpenses([created, ...safeExpenses]);
    setAuditLogs([
      {
        time: "Baru saja",
        user: "Carlos Susanto",
        action: `Beban Baru: ${created.number} (${created.payee}) senilai ${formatIDR(created.amount)} tanggal ${created.date}`,
        module: "Biaya & Anggaran",
      },
      ...auditLogs,
    ]);
    setDrawerOpen(false);
    setNewPayee("");
    setNewAmount(0);
    setNewRecurring(false);
    notify(`Pengeluaran ${created.number} berhasil dicatat (Tanggal: ${created.date}).`);
  };

  const handleToggleExpenseStatus = (id: string) => {
    const target = safeExpenses.find((e) => e.id === id);
    setExpenses((prev) =>
      prev.map((e) =>
        e.id === id
          ? { ...e, status: e.status === "Lunas" ? "Belum Dibayar" : "Lunas" }
          : e
      )
    );
    if (target) {
      setAuditLogs([
        {
          time: "Baru saja",
          user: authorizedRecord?.name || "Carlos Susanto",
          action: `Status Beban Diubah: ${target.number} (${target.payee}) menjadi ${target.status === "Lunas" ? "Belum Dibayar" : "Lunas"}`,
          module: "Biaya & Anggaran",
        },
        ...auditLogs,
      ]);
    }
    notify("Status pengeluaran berhasil diperbarui.");
  };

  const handleApproveExpense = (id: string) => {
    if (!canApprove) {
      notify("Akses Ditolak: Hanya Finance Manager dan Owner yang berhak menyetujui pengeluaran.");
      return;
    }
    const target = safeExpenses.find((e) => e.id === id);
    setExpenses((prev) =>
      prev.map((e) => (e.id === id ? { ...e, status: "Lunas" } : e))
    );
    if (target) {
      setAuditLogs([
        {
          time: "Baru saja",
          user: authorizedRecord?.name || "Carlos Susanto",
          action: `APPROVAL DISETUJUI: Beban ${target.number} (${target.payee}) senilai ${formatIDR(target.amount)} disetujui oleh ${userRole}. Status diubah menjadi Lunas.`,
          module: "Biaya & Anggaran",
        },
        ...auditLogs,
      ]);
    }
    notify(`Beban ${target?.number || id} disetujui.`);
  };

  const handleDeleteExpense = (id: string, num: string) => {
    confirmAction({
      title: "Hapus Pengeluaran",
      message: `Hapus pengeluaran "${num}" dari catatan beban operasional? Tindakan ini tidak dapat dibatalkan.`,
      confirmText: "Hapus Pengeluaran",
      cancelText: "Batal",
      isDanger: true,
      onConfirm: () => {
        setExpenses((prev) => prev.filter((e) => e.id !== id));
        setAuditLogs([
          {
            time: "Baru saja",
            user: "Carlos Susanto",
            action: `Beban Dihapus: ${num}`,
            module: "Biaya & Anggaran",
          },
          ...auditLogs,
        ]);
        notify(`Pengeluaran "${num}" berhasil dihapus.`);
      },
    });
  };

  const handleAddBudgetRow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!budgetAccount || budgetAmount <= 0) return;

    const newRow: BudgetRow = {
      account: budgetAccount,
      type: "Beban",
      budget: budgetAmount,
      actual: totalExpenseCost,
    };

    setBudgetRows([...safeBudgets, newRow]);
    setAddBudgetOpen(false);
    notify(`Plafon anggaran untuk ${budgetAccount} berhasil disimpan.`);
  };

  const handleDeleteBudgetRow = (account: string) => {
    confirmAction({
      title: "Hapus Plafon Anggaran",
      message: `Hapus plafon anggaran untuk "${account}"?`,
      confirmText: "Hapus Plafon",
      cancelText: "Batal",
      isDanger: true,
      onConfirm: () => {
        setBudgetRows((prev) => prev.filter((b) => b.account !== account));
        notify(`Plafon anggaran "${account}" berhasil dihapus.`);
      },
    });
  };

  const handleUpdateBudgetAmount = (account: string, currentBudget: number) => {
    setEditBudgetModal({ account, budget: currentBudget });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Biaya & Anggaran Operasional"
        description="Catat pengeluaran operasional dan pantau realisasi anggaran belanja perusahaan."
        actions={
          <PrimaryButton onClick={() => setDrawerOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>Catat Biaya Baru</span>
          </PrimaryButton>
        }
      />

      {/* Dynamic KPI Strip (100% Calculated from Real Firebase Data) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Pengeluaran Bulan Ini"
          value={formatIDR(totalExpenseCost)}
          subtext={
            safeExpenses.length > 0
              ? `${safeExpenses.length} transaksi biaya dibukukan`
              : "Belum ada biaya tercatat"
          }
          tone="sky"
        />
        <StatTile
          label="Biaya Belum Dibayar (Utang)"
          value={formatIDR(unpaidExpenses)}
          subtext={
            unpaidExpenses > 0 ? "Beban akrual belum lunas" : "Semua biaya telah dibayar"
          }
          tone={unpaidExpenses > 0 ? "warning" : "positive"}
        />
        <StatTile
          label="Realisasi Anggaran Beban"
          value={`${realizationPct}%`}
          subtext={
            totalBudgetTarget > 0
              ? `Dari total plafon ${formatIDR(totalBudgetTarget)}`
              : "Belum ada target anggaran"
          }
          tone="neutral"
        />
        <StatTile
          label="Sisa Kuota Anggaran"
          value={formatIDR(remainingBudget)}
          subtext={
            totalBudgetTarget > 0
              ? `${formatIDR(totalBudgetTarget)} plafon teralokasi`
              : "Tetapkan target plafon"
          }
          tone="sky"
        />
      </div>

      <Tabs
        active={tab}
        onChange={setTab}
        items={[
          { id: "biaya", label: "Biaya & Pengeluaran", count: safeExpenses.length },
          { id: "anggaran", label: "Anggaran & Budget vs Actual", count: safeBudgets.length },
          { id: "rincian-anggaran", label: "Rincian Anggaran (Multi-Bulan)" },
        ]}
      />

      {/* Tab: Biaya & Pengeluaran */}
      {tab === "biaya" && (
        <Card padding={false}>
          {/* Search & Multi-Filter Toolbar with Log Drawer Trigger */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-slate-100 bg-slate-50/50">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
              <div className="relative flex-1 min-w-[180px] max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari penerima, nomor, atau kategori beban..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-1.5 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
              >
                <option value="semua">Semua Kategori</option>
                <option value="Beban Gaji & Upah">Beban Gaji & Upah</option>
                <option value="Beban Listrik, Air & Utilitas">Listrik & Utilitas</option>
                <option value="Beban Sewa Gedung & Gudang">Sewa Gudang</option>
                <option value="Beban Transportasi & Logistik">Transport & Logistik</option>
                <option value="Beban Pemeliharaan Mesin & Armada">Pemeliharaan Mesin</option>
                <option value="Beban Operasional Kantor">Operasional Kantor</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
              >
                <option value="semua">Semua Status</option>
                <option value="Lunas">Lunas</option>
                <option value="Belum Dibayar">Belum Dibayar</option>
                <option value="Butuh Persetujuan">Butuh Persetujuan</option>
              </select>

              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
              >
                <option value="semua">Semua Waktu</option>
                <option value="bulan-ini">Bulan Ini (Nov 2026)</option>
              </select>

              {(searchQuery || categoryFilter !== "semua" || statusFilter !== "semua" || dateFilter !== "semua") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setCategoryFilter("semua");
                    setStatusFilter("semua");
                    setDateFilter("semua");
                  }}
                  className="text-xs font-semibold text-rose-600 hover:underline px-2 py-1"
                >
                  Reset Filter
                </button>
              )}
            </div>

            <SecondaryButton
              onClick={() => setLogDrawerOpen(true)}
              className="px-3 py-1.5 text-xs"
            >
              <Clock className="h-3.5 w-3.5 text-slate-500" />
              <span>Log Aktivitas Biaya</span>
            </SecondaryButton>
          </div>

          {safeExpenses.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={Plus}
                title="Belum ada catatan biaya operasional"
                description="Catat pengeluaran seperti sewa kantor, gaji, listrik, dan biaya operasional lainnya untuk memantau pengeluaran bisnis."
                action={
                  <PrimaryButton onClick={() => setDrawerOpen(true)}>
                    <Plus className="h-4 w-4" />
                    <span>Catat Biaya Pertama</span>
                  </PrimaryButton>
                }
              />
            </div>
          ) : filteredExpenses.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Tidak ada transaksi pengeluaran yang sesuai dengan kriteria filter atau pencarian Anda.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">Nomor & Tanggal</th>
                    <th className="px-6 py-3.5">Kategori Akun</th>
                    <th className="px-6 py-3.5">Penerima (Payee)</th>
                    <th className="px-6 py-3.5">Tag / Proyek</th>
                    <th className="px-6 py-3.5 text-right">Nominal</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredExpenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-slate-50/60 transition-colors group/row">
                      <td className="px-6 py-4">
                        <Link
                          href={`/dokumen?id=${encodeURIComponent(exp.number || exp.id)}`}
                          className="group block text-left"
                          title="Buka Halaman Rincian & Cetak Dokumen Beban"
                        >
                          <div className="num font-bold text-blue-600 group-hover:text-blue-800 group-hover:underline flex items-center gap-1">
                            <span>{exp.number || exp.id}</span>
                            <ArrowUpRight className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity text-blue-600" />
                          </div>
                          <div className="num text-[11px] text-slate-400 group-hover:text-slate-600">{exp.date}</div>
                        </Link>
                      </td>
                      <td className="px-6 py-4 font-bold text-slate-900">
                        <Link
                          href={`/dokumen?id=${encodeURIComponent(exp.number || exp.id)}`}
                          className="hover:text-blue-600 transition-colors inline-block"
                          title="Buka Halaman Rincian Dokumen"
                        >
                          {exp.category}
                        </Link>
                      </td>
                      <td className="px-6 py-4 text-xs font-medium text-slate-700">
                        {exp.payee}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-500">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold">
                          {exp.tag}
                        </span>
                      </td>
                      <td className="num px-6 py-4 text-right font-bold text-slate-900">
                        {formatIDR(exp.amount)}
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={exp.status} />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/dokumen?id=${encodeURIComponent(exp.number || exp.id)}`}
                            className="rounded-lg border border-slate-200 p-1 text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors shadow-2xs inline-flex items-center justify-center"
                            title="Buka Halaman Rincian & Cetak Bukti Pengeluaran"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Link>
                          {exp.status === "Butuh Persetujuan" ? (
                            canApprove ? (
                              <button
                                type="button"
                                onClick={() => handleApproveExpense(exp.id)}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 transition-colors shadow-2xs"
                                title="Setujui Pengeluaran Beban"
                              >
                                <Check className="h-3 w-3" />
                                <span>Setujui</span>
                              </button>
                            ) : (
                              <span
                                title="Perlu Wewenang Manager / Owner"
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-400 cursor-not-allowed"
                              >
                                <Lock className="h-2.5 w-2.5" />
                                <span>Perlu Approval</span>
                              </span>
                            )
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleToggleExpenseStatus(exp.id)}
                              className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
                              title="Ubah Status Pembayaran"
                            >
                              {exp.status === "Lunas" ? "Tandai Belum Lunas" : "Tandai Lunas"}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteExpense(exp.id, exp.number)}
                            className="rounded-lg p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Hapus Pengeluaran"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Tab: Rincian Anggaran Multi-Bulan (Mekari Jurnal Style) */}
      {tab === "rincian-anggaran" && (
        <Card padding={false}>
          {/* Header Controls */}
          <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Anggaran dimulai pada
                </label>
                <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  <span>{matrixStartMonth}</span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Anggaran hingga
                </label>
                <select
                  value={matrixHorizon}
                  onChange={(e) => setMatrixHorizon(e.target.value)}
                  className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500 shadow-2xs"
                >
                  <option value="12 bulan kedepan">12 bulan kedepan</option>
                  <option value="6 bulan kedepan">6 bulan kedepan</option>
                  <option value="3 bulan kedepan">3 bulan kedepan</option>
                </select>
              </div>

              <PrimaryButton
                className="px-4 py-1.5 text-xs"
                onClick={() => notify("Data matriks anggaran bulanan diperbarui.")}
              >
                Tampilkan
              </PrimaryButton>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setBudgetMatrix(DEFAULT_BUDGET_MATRIX);
                  notify("Matriks anggaran di-reset ke nilai default.");
                }}
                className="px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 bg-white border border-slate-200 rounded-xl transition-colors"
              >
                Reset Default
              </button>
              <PrimaryButton
                className="px-4 py-1.5 text-xs bg-emerald-600 hover:bg-emerald-700"
                onClick={() => {
                  setBudgetMatrix([...(budgetMatrix || DEFAULT_BUDGET_MATRIX)]);
                  notify("Seluruh alokasi anggaran bulanan berhasil disimpan ke database sistem!");
                }}
              >
                <Check className="h-3.5 w-3.5" />
                <span>Simpan Perubahan</span>
              </PrimaryButton>
            </div>
          </div>

          {/* Matrix Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100/80 border-b border-slate-200 text-slate-700 font-semibold sticky top-0">
                <tr>
                  <th className="px-5 py-3 min-w-[240px] sticky left-0 bg-slate-100 z-10 border-r border-slate-200">
                    Akun
                  </th>
                  <th
                    colSpan={3}
                    className="px-4 py-2 text-center bg-slate-200/60 border-r border-slate-300 text-slate-800"
                  >
                    Bandingkan dengan 3 periode sebelumnya &darr;
                  </th>
                  {["Jan 2026", "Feb 2026", "Mar 2026", "Apr 2026", "Mei 2026", "Jun 2026"].map(
                    (m) => (
                      <th key={m} className="px-4 py-3 text-right min-w-[130px] border-r border-slate-200">
                        {m}
                      </th>
                    )
                  )}
                </tr>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-500">
                  <th className="px-5 py-2 sticky left-0 bg-slate-50 z-10 border-r border-slate-200 font-normal">
                    Nama & Kode Akun
                  </th>
                  <th className="px-3 py-2 text-right bg-slate-100/50">Okt 2025</th>
                  <th className="px-3 py-2 text-right bg-slate-100/50">Nov 2025</th>
                  <th className="px-3 py-2 text-right bg-slate-100/50 border-r border-slate-300">
                    Des 2025
                  </th>
                  {["Target (IDR)", "Target (IDR)", "Target (IDR)", "Target (IDR)", "Target (IDR)", "Target (IDR)"].map(
                    (t, i) => (
                      <th key={i} className="px-4 py-2 text-right font-normal border-r border-slate-200">
                        {t}
                      </th>
                    )
                  )}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {/* 1. SECTION: REVENUE */}
                <tr className="bg-slate-100/70 font-bold text-slate-800">
                  <td colSpan={10} className="px-5 py-2">
                    &bull; Revenue (Pendapatan Usaha)
                  </td>
                </tr>
                {(budgetMatrix || DEFAULT_BUDGET_MATRIX)
                  .filter((r) => r.category === "Revenue")
                  .map((row) => (
                    <tr key={row.code} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-3 sticky left-0 bg-white z-10 border-r border-slate-100 font-medium text-slate-900">
                        <span className="text-slate-400 font-mono text-[11px] mr-1.5">{row.code}</span>
                        <span>{row.name}</span>
                      </td>
                      <td className="px-3 py-3 text-right text-slate-500 bg-slate-50/30">
                        {formatIDR(row.prevPeriods[0])}
                      </td>
                      <td className="px-3 py-3 text-right text-slate-500 bg-slate-50/30">
                        {formatIDR(row.prevPeriods[1])}
                      </td>
                      <td className="px-3 py-3 text-right text-slate-500 bg-slate-50/30 border-r border-slate-200">
                        {formatIDR(row.prevPeriods[2])}
                      </td>
                      {row.monthlyTargets.slice(0, 6).map((target, idx) => (
                        <td key={idx} className="px-3 py-2 text-right border-r border-slate-100">
                          <input
                            type="number"
                            value={target}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value) || 0;
                              const updated = (budgetMatrix || DEFAULT_BUDGET_MATRIX).map((r) => {
                                if (r.code === row.code) {
                                  const copy = [...r.monthlyTargets];
                                  copy[idx] = val;
                                  return { ...r, monthlyTargets: copy };
                                }
                                return r;
                              });
                              setBudgetMatrix(updated);
                            }}
                            className="w-full text-right px-2 py-1 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 bg-white text-xs font-semibold text-slate-800"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                {/* Total Revenue */}
                <tr className="bg-blue-50/60 font-bold text-blue-900 border-t-2 border-blue-200">
                  <td className="px-5 py-2.5 sticky left-0 bg-blue-50 z-10 border-r border-blue-200">
                    Total dari Revenue
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    {formatIDR(
                      (budgetMatrix || DEFAULT_BUDGET_MATRIX)
                        .filter((r) => r.category === "Revenue")
                        .reduce((s, r) => s + r.prevPeriods[0], 0)
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    {formatIDR(
                      (budgetMatrix || DEFAULT_BUDGET_MATRIX)
                        .filter((r) => r.category === "Revenue")
                        .reduce((s, r) => s + r.prevPeriods[1], 0)
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right border-r border-slate-300">
                    {formatIDR(
                      (budgetMatrix || DEFAULT_BUDGET_MATRIX)
                        .filter((r) => r.category === "Revenue")
                        .reduce((s, r) => s + r.prevPeriods[2], 0)
                    )}
                  </td>
                  {[0, 1, 2, 3, 4, 5].map((mIdx) => (
                    <td key={mIdx} className="px-3 py-2.5 text-right font-black text-blue-700 border-r border-slate-200">
                      {formatIDR(
                        (budgetMatrix || DEFAULT_BUDGET_MATRIX)
                          .filter((r) => r.category === "Revenue")
                          .reduce((s, r) => s + (r.monthlyTargets[mIdx] || 0), 0)
                      )}
                    </td>
                  ))}
                </tr>

                {/* 2. SECTION: COST OF SALES */}
                <tr className="bg-slate-100/70 font-bold text-slate-800">
                  <td colSpan={10} className="px-5 py-2">
                    &bull; Cost of Sales (Beban Pokok Penjualan)
                  </td>
                </tr>
                {(budgetMatrix || DEFAULT_BUDGET_MATRIX)
                  .filter((r) => r.category === "Cost of Sales")
                  .map((row) => (
                    <tr key={row.code} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-3 sticky left-0 bg-white z-10 border-r border-slate-100 font-medium text-slate-900">
                        <span className="text-slate-400 font-mono text-[11px] mr-1.5">{row.code}</span>
                        <span>{row.name}</span>
                      </td>
                      <td className="px-3 py-3 text-right text-slate-500 bg-slate-50/30">
                        {formatIDR(row.prevPeriods[0])}
                      </td>
                      <td className="px-3 py-3 text-right text-slate-500 bg-slate-50/30">
                        {formatIDR(row.prevPeriods[1])}
                      </td>
                      <td className="px-3 py-3 text-right text-slate-500 bg-slate-50/30 border-r border-slate-200">
                        {formatIDR(row.prevPeriods[2])}
                      </td>
                      {row.monthlyTargets.slice(0, 6).map((target, idx) => (
                        <td key={idx} className="px-3 py-2 text-right border-r border-slate-100">
                          <input
                            type="number"
                            value={target}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value) || 0;
                              const updated = (budgetMatrix || DEFAULT_BUDGET_MATRIX).map((r) => {
                                if (r.code === row.code) {
                                  const copy = [...r.monthlyTargets];
                                  copy[idx] = val;
                                  return { ...r, monthlyTargets: copy };
                                }
                                return r;
                              });
                              setBudgetMatrix(updated);
                            }}
                            className="w-full text-right px-2 py-1 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500 bg-white text-xs font-semibold text-slate-800"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                {/* Total Cost of Sales */}
                <tr className="bg-rose-50/60 font-bold text-rose-900 border-t-2 border-rose-200">
                  <td className="px-5 py-2.5 sticky left-0 bg-rose-50 z-10 border-r border-rose-200">
                    Total dari Cost of Sales
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    {formatIDR(
                      (budgetMatrix || DEFAULT_BUDGET_MATRIX)
                        .filter((r) => r.category === "Cost of Sales")
                        .reduce((s, r) => s + r.prevPeriods[0], 0)
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    {formatIDR(
                      (budgetMatrix || DEFAULT_BUDGET_MATRIX)
                        .filter((r) => r.category === "Cost of Sales")
                        .reduce((s, r) => s + r.prevPeriods[1], 0)
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right border-r border-slate-300">
                    {formatIDR(
                      (budgetMatrix || DEFAULT_BUDGET_MATRIX)
                        .filter((r) => r.category === "Cost of Sales")
                        .reduce((s, r) => s + r.prevPeriods[2], 0)
                    )}
                  </td>
                  {[0, 1, 2, 3, 4, 5].map((mIdx) => (
                    <td key={mIdx} className="px-3 py-2.5 text-right font-black text-rose-700 border-r border-slate-200">
                      {formatIDR(
                        (budgetMatrix || DEFAULT_BUDGET_MATRIX)
                          .filter((r) => r.category === "Cost of Sales")
                          .reduce((s, r) => s + (r.monthlyTargets[mIdx] || 0), 0)
                      )}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Tab: Anggaran & Budget vs Actual */}
      {tab === "anggaran" && (
        <Card padding={false}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Laporan Budget vs Actual
              </h2>
              <p className="text-xs text-slate-400">
                Bandingkan target anggaran bulanan dengan realisasi biaya aktual
              </p>
            </div>
            <PrimaryButton
              className="px-3.5 py-1.5 text-xs"
              onClick={() => setAddBudgetOpen(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah Target Anggaran</span>
            </PrimaryButton>
          </div>

          {safeBudgets.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={Plus}
                title="Belum ada target anggaran (RAB)"
                description="Tetapkan pagu anggaran operasional untuk mengontrol pengeluaran tiap departemen."
                action={
                  <PrimaryButton onClick={() => setAddBudgetOpen(true)}>
                    <Plus className="h-4 w-4" />
                    <span>Tetapkan Anggaran Pertama</span>
                  </PrimaryButton>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">Akun Anggaran</th>
                    <th className="px-6 py-3.5 text-right">Target Anggaran</th>
                    <th className="px-6 py-3.5 text-right">Realisasi Aktual</th>
                    <th className="px-6 py-3.5 text-right">Selisih (Variance)</th>
                    <th className="px-6 py-3.5">Persentase</th>
                    <th className="px-6 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {safeBudgets.map((b, i) => {
                    const variance = b.budget - b.actual;
                    const pct = b.budget > 0 ? (b.actual / b.budget) * 100 : 0;
                    return (
                      <tr key={i} className="hover:bg-slate-50/60 transition-colors">
                        <td className="px-6 py-4 font-bold text-slate-900">
                          {b.account}
                        </td>
                        <td className="num px-6 py-4 text-right font-semibold text-slate-900">
                          {formatIDR(b.budget)}
                        </td>
                        <td className="num px-6 py-4 text-right font-bold text-blue-600">
                          {formatIDR(b.actual)}
                        </td>
                        <td className="num px-6 py-4 text-right font-bold text-slate-900">
                          {variance >= 0 ? `+${formatIDR(variance)}` : formatIDR(variance)}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                              pct <= 100
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-rose-50 text-rose-700"
                            }`}
                          >
                            {pct.toFixed(1)}%
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleUpdateBudgetAmount(b.account, b.budget)}
                              className="text-xs text-blue-600 hover:text-blue-800 font-semibold"
                            >
                              Ubah
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteBudgetRow(b.account)}
                              className="text-slate-400 hover:text-rose-600 p-1 transition-colors"
                              title="Hapus anggaran"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* SlideDrawer: Catat Biaya Baru */}
      <SlideDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Catat Biaya Operasional Baru"
        subtitle="Simpan data pengeluaran ke sistem"
      >
        <form onSubmit={handleCreateExpense} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700">
                Tanggal Pengeluaran / Bukti Kas Keluar *
              </label>
              <span className="text-[10px] font-medium text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                Bisa Diatur (Backdate Sesuai Kwitansi)
              </span>
            </div>
            <input
              type="date"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Sesuaikan dengan tanggal nota/bon fisik agar pencatatan beban akrual akurat.
            </p>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Kategori Akun Beban *
            </label>
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            >
              <option value="Beban Gaji & Upah">Beban Gaji & Upah</option>
              <option value="Beban Listrik, Air & Utilitas">Beban Listrik, Air & Utilitas</option>
              <option value="Beban Sewa Gedung & Gudang">Beban Sewa Gedung & Gudang</option>
              <option value="Beban Transportasi & Logistik">Beban Transportasi & Logistik</option>
              <option value="Beban Pemeliharaan Mesin & Armada">Beban Pemeliharaan Mesin & Armada</option>
              <option value="Beban Administrasi Bank">Beban Administrasi Bank</option>
              <option value="Beban Pemasaran & Iklan">Beban Pemasaran & Iklan</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Penerima Dana (Payee / Vendor) *
            </label>
            <input
              type="text"
              value={newPayee}
              onChange={(e) => setNewPayee(e.target.value)}
              placeholder="Contoh: PLN Distribusi Jakarta / Toko Surya Teknik"
              required
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Nominal Pengeluaran (IDR) *
            </label>
            <input
              type="number"
              value={newAmount || ""}
              onChange={(e) => setNewAmount(Number(e.target.value))}
              placeholder="Contoh: 12500000"
              required
              min={1}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Potong Dari Rekening (Kas / Bank)
            </label>
            <select
              value={expenseAccountId}
              onChange={(e) => setExpenseAccountId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            >
              <option value="">-- Catat Tanpa Mengurangi Rekening Bank --</option>
              {safeAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} (Saldo: {formatIDR(a.balanceBank)})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="recCheck"
              checked={newRecurring}
              onChange={(e) => setNewRecurring(e.target.checked)}
              className="rounded text-blue-600 focus:ring-blue-500"
            />
            <label htmlFor="recCheck" className="text-xs text-slate-700 cursor-pointer">
              Tandai sebagai pengeluaran rutin bulanan (Recurring)
            </label>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
            <SecondaryButton onClick={() => setDrawerOpen(false)}>
              Batal
            </SecondaryButton>
            <PrimaryButton type="submit">Simpan Biaya</PrimaryButton>
          </div>
        </form>
      </SlideDrawer>

      {/* Modal: Tambah Target Anggaran */}
      <Modal
        open={addBudgetOpen}
        onClose={() => setAddBudgetOpen(false)}
        title="Tetapkan Target Anggaran (RAB)"
        subtitle="Simpan pagu batas beban ke sistem"
      >
        <form onSubmit={handleAddBudgetRow} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700">
              Nama Akun Beban *
            </label>
            <input
              type="text"
              value={budgetAccount}
              onChange={(e) => setBudgetAccount(e.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Plafon Anggaran Bulanan (IDR) *
            </label>
            <input
              type="number"
              value={budgetAmount || ""}
              onChange={(e) => setBudgetAmount(Number(e.target.value))}
              required
              min={1}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={() => setAddBudgetOpen(false)}>
              Batal
            </SecondaryButton>
            <PrimaryButton type="submit">Simpan Pagu Anggaran</PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Modal: Ubah Target Plafon Anggaran */}
      {editBudgetModal && (
        <Modal
          open={Boolean(editBudgetModal)}
          onClose={() => setEditBudgetModal(null)}
          title="Ubah Target Plafon Anggaran"
          subtitle={`Sesuaikan pagu batas pengeluaran untuk ${editBudgetModal.account}`}
        >
          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-700">Nama Akun Beban</label>
              <p className="mt-1 text-sm font-semibold text-slate-900 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                {editBudgetModal.account}
              </p>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Nominal Plafon Baru (IDR) *</label>
              <input
                type="number"
                value={editBudgetModal.budget}
                onChange={(e) =>
                  setEditBudgetModal({ ...editBudgetModal, budget: Number(e.target.value) })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-800 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <SecondaryButton onClick={() => setEditBudgetModal(null)}>
                Batal
              </SecondaryButton>
              <PrimaryButton
                onClick={() => {
                  if (editBudgetModal.budget <= 0) {
                    notify("Nominal plafon harus lebih dari 0.");
                    return;
                  }
                  setBudgetRows((prev) =>
                    prev.map((b) =>
                      b.account === editBudgetModal.account
                        ? { ...b, budget: editBudgetModal.budget }
                        : b
                    )
                  );
                  notify(
                    `Plafon anggaran untuk ${editBudgetModal.account} berhasil diperbarui.`
                  );
                  setEditBudgetModal(null);
                }}
              >
                Simpan Perubahan
              </PrimaryButton>
            </div>
          </div>
        </Modal>
      )}

      {/* Coming Soon Modal */}
      {comingSoonModal && (
        <Modal
          open={Boolean(comingSoonModal)}
          onClose={() => setComingSoonModal(null)}
          title="Fitur API Pihak Ketiga"
          subtitle="Status Integrasi"
        >
          <div className="space-y-4">
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-900 flex items-start gap-3">
              <Lock className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
              <div>
                <div className="font-bold">Fitur Terkunci (Coming Soon)</div>
                <div className="mt-1 text-slate-600">{comingSoonModal}</div>
              </div>
            </div>
            <div className="pt-2 flex justify-end">
              <PrimaryButton onClick={() => setComingSoonModal(null)}>
                Saya Mengerti
              </PrimaryButton>
            </div>
          </div>
        </Modal>
      )}

      {/* SlideDrawer: Log Aktivitas Biaya & Anggaran */}
      <SlideDrawer
        open={logDrawerOpen}
        onClose={() => setLogDrawerOpen(false)}
        title="Riwayat Log Aktivitas Biaya & Anggaran"
        subtitle="Jejak audit seluruh pencatatan pengeluaran, perubahan status bayar, dan anggaran beban"
      >
        <div className="space-y-3">
          {auditLogs.filter((l) => l.module === "Biaya & Anggaran").length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              Belum ada riwayat aktivitas yang tercatat untuk modul biaya & anggaran.
            </div>
          ) : (
            auditLogs
              .filter((l) => l.module === "Biaya & Anggaran")
              .map((log, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{log.user}</span>
                    <span className="text-[10px] text-slate-400 font-mono">{log.time}</span>
                  </div>
                  <p className="text-slate-700 font-medium">{log.action}</p>
                </div>
              ))
          )}
        </div>
      </SlideDrawer>
    </div>
  );
}
