"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  CheckCheck,
  FileText,
  ArrowRight,
  ArrowLeftRight,
  Check,
  CheckCircle2,
  GitCompareArrows,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  Upload,
  Lock,
  FileCheck2,
  Trash2,
} from "lucide-react";
import {
  Card,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  Modal,
  EmptyState,
  StatTile,
  StatusBadge,
  Tabs,
} from "@/components/ui/Primitives";
import {
  BANK_ACCOUNTS,
  BANK_MUTATIONS,
  BANK_RULES,
  SALES_DOCS,
  PURCHASE_DOCS,
  EXPENSES,
  BankAccount,
  BankMutation,
  BankRule,
  SalesDoc,
  PurchaseDoc,
  ExpenseItem,
} from "@/data/mock-data";
import { formatIDR } from "@/lib/format";
import { useAppContext } from "@/components/AppShell";
import { useRtdbState } from "@/lib/useRtdbState";

export default function RekonsiliasiPage() {
  const { notify, confirmAction } = useAppContext();

  // Firebase RTDB States
  const [accounts] = useRtdbState<BankAccount[]>("bank_accounts", BANK_ACCOUNTS);
  const [mutations, setMutations] = useRtdbState<BankMutation[]>(
    "bank_mutations",
    BANK_MUTATIONS
  );
  const [salesDocs] = useRtdbState<SalesDoc[]>("sales_docs", SALES_DOCS);
  const [purchaseDocs] = useRtdbState<PurchaseDoc[]>(
    "purchase_docs",
    PURCHASE_DOCS
  );
  const [expenses, setExpenses] = useRtdbState<ExpenseItem[]>("expenses", EXPENSES);
  const [rules, setRules] = useRtdbState<BankRule[]>("bank_rules", BANK_RULES);

  const isDummyMutation = (m: BankMutation) =>
    Boolean(
      m.id?.startsWith("bm-") ||
      m.description?.includes("SINAR BAJA JAYA") ||
      m.description?.includes("KARYA ABADI") ||
      m.description?.includes("MEKARI PAY") ||
      m.description?.includes("MITRA PLASTIK") ||
      m.description?.includes("BIAYA ADM REKENING")
    );

  const safeAccounts = Array.isArray(accounts) ? accounts : [];
  const safeMutations = (Array.isArray(mutations) ? mutations : []).filter(
    (m) => !isDummyMutation(m)
  );
  const safeSales = Array.isArray(salesDocs) ? salesDocs : [];
  const safePurchases = Array.isArray(purchaseDocs) ? purchaseDocs : [];
  const safeExpenses = Array.isArray(expenses) ? expenses : [];
  const safeRules = Array.isArray(rules) ? rules : [];

  // Auto-purge any legacy dummy mutations in state
  React.useEffect(() => {
    if (Array.isArray(mutations) && mutations.some(isDummyMutation)) {
      setMutations((prev) =>
        (Array.isArray(prev) ? prev : []).filter((m) => !isDummyMutation(m))
      );
    }
  }, [mutations, setMutations]);

  const [selectedAccId, setSelectedAccId] = useState<string>("semua");
  const [statusFilter, setStatusFilter] = useState<"semua" | "belum" | "terekonsiliasi">(
    "semua"
  );
  const [selectedMutationId, setSelectedMutationId] = useState<string>("");
  const [manualSearch, setManualSearch] = useState("");

  // Modals
  const [comingSoonModal, setComingSoonModal] = useState<string | null>(null);
  const [addMutationOpen, setAddMutationOpen] = useState(false);

  // Form: Tambah Mutasi
  const [newMutAccId, setNewMutAccId] = useState(safeAccounts[0]?.id || "acc-001");
  const [newMutDesc, setNewMutDesc] = useState("");
  const [newMutAmount, setNewMutAmount] = useState<number>(0);
  const [newMutDirection, setNewMutDirection] = useState<"CR" | "DB">("CR");

  // Helper to resolve mutation account ID
  const getMutationAccId = (m: BankMutation) => {
    if (m.accountId) return m.accountId;
    const desc = (m.description || "").toLowerCase();
    if (
      desc.includes("transfer keluar ke kas besar") ||
      desc.includes("tf bca 0089") ||
      desc.includes("inv-2026-002")
    ) {
      return "acc-001";
    }
    if (
      desc.includes("transfer masuk dari bank bca") ||
      desc.includes("kas besar") ||
      desc.includes("cikarang")
    ) {
      return "acc-002";
    }
    if (desc.includes("mandiri")) {
      const man = safeAccounts.find((a) =>
        a.name.toLowerCase().includes("mandiri")
      );
      if (man) return man.id;
    }
    if (desc.includes("usd") || desc.includes("8221-8900-01")) {
      const usd = safeAccounts.find((a) =>
        a.name.toLowerCase().includes("usd")
      );
      if (usd) return usd.id;
    }
    if (desc.includes("cny") || desc.includes("8221-8900-19")) {
      const cny = safeAccounts.find((a) =>
        a.name.toLowerCase().includes("cny")
      );
      if (cny) return cny.id;
    }
    for (const acc of safeAccounts) {
      if (desc.includes(acc.name.toLowerCase())) return acc.id;
    }
    return safeAccounts[0]?.id || "acc-001";
  };

  // Dynamic Candidates generated from real Firebase RTDB
  const dynamicCandidates = [
    ...safeSales.map((s) => ({
      id: s.id,
      number: s.number,
      party: s.customer,
      date: s.date,
      direction: "CR" as const,
      amount: s.total,
      source: "Faktur Penjualan",
      status: s.status,
    })),
    ...safePurchases.map((p) => ({
      id: p.id,
      number: p.number,
      party: p.vendor,
      date: p.date,
      direction: "DB" as const,
      amount: p.total,
      source: "Tagihan Pembelian",
      status: p.status,
    })),
    ...safeExpenses.map((e) => ({
      id: e.id,
      number: e.number,
      party: e.payee,
      date: e.date,
      direction: "DB" as const,
      amount: e.amount,
      source: "Beban Operasional",
      status: e.status,
    })),
  ];

  const activeAccount =
    selectedAccId === "semua"
      ? null
      : safeAccounts.find((a) => a.id === selectedAccId) || null;

  // Filter mutations based on BOTH selected account and status filter
  const filteredMutations = safeMutations.filter((m) => {
    const accId = getMutationAccId(m);
    if (selectedAccId !== "semua" && accId !== selectedAccId) {
      return false;
    }
    if (statusFilter === "belum") return m.status !== "Terekonsiliasi";
    if (statusFilter === "terekonsiliasi") return m.status === "Terekonsiliasi";
    return true;
  });

  const activeMutation =
    filteredMutations.find((m) => m.id === selectedMutationId) ||
    filteredMutations[0] ||
    null;

  const [candidateFilterTab, setCandidateFilterTab] = useState<"smart" | "all">("smart");

  const isInternalTransfer = useMemo(() => {
    if (!activeMutation) return false;
    const d = (activeMutation.description || "").toLowerCase();
    return d.includes("transfer") && (d.includes("kas besar") || d.includes("ayat silang") || d.includes("kas operasional"));
  }, [activeMutation]);

  // Smart Candidate matching & sorting: prioritize exact amount matches and correct direction
  const smartSortedCandidates = useMemo(() => {
    if (!activeMutation) return [];

    let list = dynamicCandidates.filter(
      (c) =>
        !manualSearch ||
        c.number.toLowerCase().includes(manualSearch.toLowerCase()) ||
        c.party.toLowerCase().includes(manualSearch.toLowerCase()) ||
        c.source.toLowerCase().includes(manualSearch.toLowerCase())
    );

    return list.sort((a, b) => {
      const aExact = Math.abs(a.amount - activeMutation.amount) < 100;
      const bExact = Math.abs(b.amount - activeMutation.amount) < 100;
      if (aExact && !bExact) return -1;
      if (!aExact && bExact) return 1;

      // Prefer matching direction (CR matches CR, DB matches DB)
      const aDir = a.direction === activeMutation.direction;
      const bDir = b.direction === activeMutation.direction;
      if (aDir && !bDir) return -1;
      if (!aDir && bDir) return 1;

      // Sort by nearest amount difference
      const diffA = Math.abs(a.amount - activeMutation.amount);
      const diffB = Math.abs(b.amount - activeMutation.amount);
      return diffA - diffB;
    });
  }, [activeMutation, dynamicCandidates, manualSearch]);

  const exactMatchCount = useMemo(() => {
    if (!activeMutation) return 0;
    return dynamicCandidates.filter((c: any) => Math.abs(c.amount - activeMutation.amount) < 100).length;
  }, [activeMutation, dynamicCandidates]);

  const visibleCandidates = candidateFilterTab === "smart" && exactMatchCount > 0
    ? smartSortedCandidates.filter((c: any) => Math.abs(c.amount - (activeMutation?.amount || 0)) < 100)
    : smartSortedCandidates;

  const handleMatch = (mutId: string, matchedDocName: string) => {
    setMutations((prev) =>
      prev.map((m) =>
        m.id === mutId
          ? {
              ...m,
              status: "Terekonsiliasi",
              matchedDoc: matchedDocName,
            }
          : m
      )
    );
    notify(`Mutasi berhasil dicocokkan dengan ${matchedDocName}.`);
  };

  const handleUnreconcile = (mutId: string) => {
    setMutations((prev) =>
      prev.map((m) =>
        m.id === mutId ? { ...m, status: "Perlu Tinjau", matchedDoc: undefined } : m
      )
    );
    notify("Rekonsiliasi dibatalkan; status kembali ke Perlu Tinjau.");
  };

  const handleDeleteMutation = (id: string, desc: string) => {
    confirmAction({
      title: "Hapus Mutasi Bank",
      message: `Hapus mutasi bank "${desc}"?`,
      confirmText: "Hapus Mutasi",
      cancelText: "Batal",
      isDanger: true,
      onConfirm: () => {
        setMutations((prev) => prev.filter((m) => m.id !== id));
        notify(`Mutasi "${desc}" berhasil dihapus.`);
      },
    });
  };

  const handleAddMutation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMutDesc.trim() || newMutAmount <= 0) return;

    const targetAccount =
      safeAccounts.find((a) => a.id === newMutAccId) ||
      (selectedAccId !== "semua" ? activeAccount : safeAccounts[0]) ||
      safeAccounts[0];

    const created: BankMutation = {
      id: `mut-${Date.now()}`,
      date: new Date().toISOString().split("T")[0],
      description: newMutDesc.trim(),
      amount: newMutAmount,
      direction: newMutDirection,
      status: "Perlu Tinjau",
      accountId: targetAccount?.id || "acc-001",
      accountName: targetAccount?.name || "Bank BCA",
    };

    setMutations([created, ...safeMutations]);
    setSelectedMutationId(created.id);
    setAddMutationOpen(false);
    setNewMutDesc("");
    setNewMutAmount(0);
    notify("Mutasi bank baru berhasil dicatat.");
  };

  const unreconciledCount = filteredMutations.filter(
    (m) => m.status !== "Terekonsiliasi"
  ).length;



  // One-click Auto Reconcile Engine (Pencocokan Cerdas Otomatis Semua)
  const handleAutoReconcileAll = () => {
    let matchedCount = 0;
    const updated = safeMutations.map((m) => {
      if (m.status === "Terekonsiliasi") return m;

      // Check 1: Kas Silang / Internal Transfer
      const d = (m.description || "").toLowerCase();
      if (d.includes("transfer") && (d.includes("kas besar") || d.includes("ayat silang") || d.includes("kas operasional"))) {
        matchedCount++;
        return {
          ...m,
          status: "Terekonsiliasi" as const,
          matchedDoc: "Ayat Silang Kas/Bank (Otomatis)",
        };
      }

      // Check 2: Exact Amount & Direction Match with Ledger Documents
      const match = dynamicCandidates.find(
        (c: any) =>
          c.direction === m.direction &&
          Math.abs(c.amount - m.amount) < 100
      );

      if (match) {
        matchedCount++;
        return {
          ...m,
          status: "Terekonsiliasi" as const,
          matchedDoc: `${match.number} (${match.party})`,
        };
      }

      return m;
    });

    setMutations(updated);
    if (matchedCount > 0) {
      notify(`${matchedCount} mutasi rekening koran berhasil dicocokkan.`);
    } else {
      notify("Tidak ada mutasi baru dengan nominal yang cocok secara otomatis.");
    }
  };

  // Quick Create Transaction on the fly state
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [quickCategory, setQuickCategory] = useState("Beban Operasional Bank");
  const [quickPayee, setQuickPayee] = useState("");
  const [quickNote, setQuickNote] = useState("");

  const handleQuickCreateAndMatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMutation) return;

    const newDocNum = `EXP-REC-${Date.now().toString().slice(-4)}`;
    const newExpense: ExpenseItem = {
      id: `exp-${Date.now()}`,
      number: newDocNum,
      date: activeMutation.date || new Date().toISOString().split("T")[0],
      category: quickCategory,
      payee: quickPayee.trim() || (activeMutation.direction === "DB" ? "Bank BCA / Biaya Administrasi" : "Pendapatan Bunga Bank"),
      tag: quickNote.trim() || activeMutation.description || "Rekonsiliasi Bank On-the-Fly",
      source: "Mekari Expense",
      amount: activeMutation.amount,
      status: "Lunas",
      creator: "Rekonsiliasi Otomatis",
    } as any;

    // Add to expenses
    setExpenses([newExpense, ...safeExpenses]);

    // Match mutation
    handleMatch(activeMutation.id, `${newDocNum} (${newExpense.payee})`);
    setQuickCreateOpen(false);
    setQuickPayee("");
    setQuickNote("");
    notify(`Beban pembukuan ${newDocNum} dibuat dan langsung terekonsiliasi dengan mutasi bank.`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rekonsiliasi Bank"
        description="Cocokkan mutasi rekening koran dengan buku besar faktur penjualan, pembelian, dan beban secara otomatis."
        actions={
          <>
            {unreconciledCount > 0 && (
              <button
                type="button"
                onClick={handleAutoReconcileAll}
                className="flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs px-4 py-2 shadow-xs transition-colors cursor-pointer"
                title="Pencocokan otomatis semua mutasi yang memiliki nominal klop dengan dokumen pembukuan"
              >
                <span>Cocokkan Otomatis ({unreconciledCount})</span>
              </button>
            )}

            <SecondaryButton
              onClick={() =>
                setComingSoonModal(
                  "Integrasi auto-feed rekening koran via Open Banking API Mandiri/BCA memerlukan persetujuan sandbox korporat. Sedang dalam tahap pengembangan."
                )
              }
            >
              <Lock className="h-3.5 w-3.5 text-amber-600" />
              <span>Auto-Feed Bank API</span>
              <span className="rounded-md bg-amber-50 text-[10px] font-bold text-amber-700 px-1.5 py-0.5 border border-amber-200">
                Coming Soon
              </span>
            </SecondaryButton>

            {safeMutations.length > 0 && (
              <SecondaryButton
                onClick={() => {
                  confirmAction({
                    title: "Bersihkan Seluruh Mutasi",
                    message: "Hapus seluruh mutasi bank dan reset daftar rekonsiliasi? Tindakan ini akan mengosongkan seluruh riwayat mutasi bank.",
                    confirmText: "Bersihkan Semua",
                    cancelText: "Batal",
                    isDanger: true,
                    onConfirm: () => {
                      setMutations([]);
                      notify("Seluruh mutasi bank berhasil dibersihkan.");
                    },
                  });
                }}
              >
                <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                <span>Bersihkan Mutasi</span>
              </SecondaryButton>
            )}

            <PrimaryButton onClick={() => setAddMutationOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Tambah Mutasi Bank</span>
            </PrimaryButton>
          </>
        }
      />

      {/* Account Selector Tabs & Dropdown Strip */}
      <div className="space-y-3">
        {/* Account Tab Pills (Horizontal scrollable) */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <button
            type="button"
            onClick={() => setSelectedAccId("semua")}
            className={`flex items-center gap-2 shrink-0 rounded-2xl px-4 py-2 text-xs font-semibold transition-all ${
              selectedAccId === "semua"
                ? "bg-blue-600 text-white shadow-sm shadow-blue-500/20"
                : "bg-white text-slate-700 hover:bg-slate-50 border border-slate-200"
            }`}
          >
            <span>Semua Rekening</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                selectedAccId === "semua"
                  ? "bg-white/20 text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {safeMutations.length}
            </span>
          </button>

          {safeAccounts.map((a) => {
            const count = safeMutations.filter(
              (m) => getMutationAccId(m) === a.id
            ).length;
            const isSelected = selectedAccId === a.id;
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => setSelectedAccId(a.id)}
                className={`flex items-center gap-2 shrink-0 rounded-2xl px-4 py-2 text-xs font-semibold transition-all ${
                  isSelected
                    ? "bg-blue-600 text-white shadow-sm shadow-blue-500/20"
                    : "bg-white text-slate-700 hover:bg-slate-50 border border-slate-200"
                }`}
              >
                <span>{a.name}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    isSelected
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Account Context Strip & Status Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center gap-3">
            <label className="text-xs font-bold text-slate-700">
              Pilihan Rekening:
            </label>
            <select
              value={selectedAccId}
              onChange={(e) => setSelectedAccId(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-900 focus:outline-none"
            >
              <option value="semua">Semua Rekening (Konsolidasi)</option>
              {safeAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.currency}) - Saldo: {formatIDR(a.balanceBank)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Filter Status:</span>
            {(["semua", "belum", "terekonsiliasi"] as const).map((s) => {
              const label =
                s === "semua"
                  ? "Semua"
                  : s === "belum"
                  ? "Belum Cocok"
                  : "Terekonsiliasi";
              const count = safeMutations.filter((m) => {
                const accId = getMutationAccId(m);
                if (selectedAccId !== "semua" && accId !== selectedAccId)
                  return false;
                if (s === "belum") return m.status !== "Terekonsiliasi";
                if (s === "terekonsiliasi") return m.status === "Terekonsiliasi";
                return true;
              }).length;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatusFilter(s)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-all flex items-center gap-1.5 ${
                    statusFilter === s
                      ? "bg-blue-600 text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  <span>{label}</span>
                  <span
                    className={`text-[10px] font-bold ${
                      statusFilter === s ? "text-white/80" : "text-slate-400"
                    }`}
                  >
                    ({count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Real-time Account Summary Banner */}
        {activeAccount ? (
          <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-600 text-white font-bold text-sm">
                {activeAccount.bankLabel?.slice(0, 3).toUpperCase() || "BNK"}
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 flex items-center gap-2">
                  <span>{activeAccount.name}</span>
                  <span className="text-[10px] font-normal text-slate-500 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                    {activeAccount.code} · {activeAccount.currency}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {activeAccount.purpose || activeAccount.bankLabel}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-6 text-xs">
              <div>
                <span className="block text-[10px] text-slate-500 font-medium">
                  Saldo Rekening Koran
                </span>
                <span className="num font-bold text-slate-900 text-sm">
                  {formatIDR(activeAccount.balanceBank)}
                </span>
              </div>
              <div>
                <span className="block text-[10px] text-slate-500 font-medium">
                  Saldo Buku Besar
                </span>
                <span className="num font-bold text-slate-900 text-sm">
                  {formatIDR(activeAccount.balanceBook)}
                </span>
              </div>
              <div>
                <span className="block text-[10px] text-slate-500 font-medium">
                  Status Rekonsiliasi
                </span>
                <span
                  className={`num font-bold text-xs ${
                    activeAccount.balanceBank === activeAccount.balanceBook
                      ? "text-emerald-700"
                      : "text-amber-700"
                  }`}
                >
                  {activeAccount.balanceBank === activeAccount.balanceBook
                    ? "✓ Saldo Klop"
                    : `⚠ Selisih ${formatIDR(
                        Math.abs(
                          activeAccount.balanceBank - activeAccount.balanceBook
                        )
                      )}`}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs font-semibold text-slate-700">
              Menampilkan mutasi seluruh rekening ({safeAccounts.length} rekening bank terdaftar)
            </div>
            <div className="flex items-center gap-6 text-xs">
              <div>
                <span className="block text-[10px] text-slate-500">
                  Total Saldo Bank
                </span>
                <span className="num font-bold text-slate-900">
                  {formatIDR(
                    safeAccounts.reduce(
                      (s, a) =>
                        s +
                        (a.currency === "IDR"
                          ? a.balanceBank
                          : a.balanceBank * 15720),
                      0
                    )
                  )}
                </span>
              </div>
              <div>
                <span className="block text-[10px] text-slate-500">
                  Total Mutasi
                </span>
                <span className="num font-bold text-blue-600">
                  {safeMutations.length} Mutasi
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main Split: Mutations (Left) & Ledger Candidates (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side: Bank Statement Mutations */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              Mutasi Rekening Bank ({filteredMutations.length})
            </h2>
            <span className="text-xs font-semibold text-slate-400">
              {unreconciledCount} belum cocok
            </span>
          </div>

          {filteredMutations.length === 0 ? (
            <Card>
              <EmptyState
                icon={CheckCircle2}
                title={
                  activeAccount
                    ? `Tidak ada mutasi untuk ${activeAccount.name}`
                    : "Tidak ada mutasi yang perlu dicocokkan"
                }
                description={
                  activeAccount
                    ? `Rekening ${activeAccount.name} belum memiliki mutasi bank dengan filter status "${statusFilter}".`
                    : "Semua mutasi telah terekonsiliasi atau belum ada mutasi tercatat."
                }
                action={
                  <PrimaryButton
                    onClick={() => {
                      if (activeAccount) setNewMutAccId(activeAccount.id);
                      setAddMutationOpen(true);
                    }}
                  >
                    <Plus className="h-4 w-4" />
                    <span>
                      {activeAccount
                        ? `Tambah Mutasi ${activeAccount.name}`
                        : "Tambah Mutasi Manual"}
                    </span>
                  </PrimaryButton>
                }
              />
            </Card>
          ) : (
            <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
              {filteredMutations.map((m) => {
                const isSelected = activeMutation?.id === m.id;
                const mAccName =
                  m.accountName ||
                  safeAccounts.find((a) => a.id === getMutationAccId(m))?.name ||
                  "Bank BCA";
                return (
                  <div
                    key={m.id}
                    onClick={() => setSelectedMutationId(m.id)}
                    className={`cursor-pointer rounded-2xl border p-4 transition-all shadow-2xs ${
                      isSelected
                        ? "border-blue-600 bg-blue-50/50 ring-1 ring-blue-500/20"
                        : "border-slate-100 bg-white hover:border-slate-200 hover:bg-slate-50/50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap mb-1">
                          <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200/60">
                            {mAccName}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-slate-900 truncate">
                          {m.description}
                        </div>
                        <div className="num text-[11px] text-slate-400 mt-0.5">
                          {m.date}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div
                          className={`num text-xs font-bold ${
                            m.direction === "CR"
                              ? "text-emerald-700"
                              : "text-slate-900"
                          }`}
                        >
                          {m.direction === "CR" ? "+" : "-"}
                          {formatIDR(m.amount)}
                        </div>
                        <div className="mt-1 flex items-center justify-end gap-1.5">
                          <StatusBadge status={m.status} />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteMutation(m.id, m.description);
                            }}
                            className="text-slate-400 hover:text-rose-600 transition-colors p-0.5"
                            title="Hapus Mutasi"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {m.matchedDoc && (
                      <div className="mt-2.5 pt-2 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
                        <span>Dicocokkan ke: <b>{m.matchedDoc}</b></span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUnreconcile(m.id);
                          }}
                          className="text-rose-600 font-semibold hover:underline"
                        >
                          Batalkan
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Side: Matching Ledger Candidates from Real Firebase Docs */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              Pencocokan Transaksi Pembukuan
            </h2>
            <div className="relative w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={manualSearch}
                onChange={(e) => setManualSearch(e.target.value)}
                placeholder="Cari invoice/vendor..."
                className="w-full rounded-full border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <Card>
            {activeMutation ? (
              <div>
                <div className="rounded-2xl bg-slate-50 p-4 border border-slate-100 mb-4 flex items-center justify-between">
                  <div>
                    <div className="text-xs text-slate-400 font-medium">
                      Mutasi Terpilih
                    </div>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">
                      {activeMutation.description}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="num text-sm font-bold text-slate-900">
                      {formatIDR(activeMutation.amount)}
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">
                      {activeMutation.direction === "CR" ? "Kredit Masuk" : "Debit Keluar"}
                    </span>
                  </div>
                </div>

                {/* Internal Transfer Notice */}
                {isInternalTransfer && (
                  <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-3.5 mb-3 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <div className="p-1 rounded-lg bg-blue-600 text-white shrink-0 mt-0.5">
                        <ArrowLeftRight className="h-3.5 w-3.5" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-blue-900">
                          Transfer Kas / Bank Internal (Ayat Silang)
                        </div>
                        <div className="text-[11px] text-blue-700 mt-0.5">
                          Mutasi ini merupakan pemindahan dana internal antar rekening kas/bank perusahaan, bukan pembayaran piutang penjualan ataupun pelunasan tagihan supplier.
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={activeMutation.status === "Terekonsiliasi"}
                      onClick={() => handleMatch(activeMutation.id, "Ayat Silang Kas/Bank")}
                      className="shrink-0 px-3 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all shadow-xs disabled:opacity-50"
                    >
                      Klopkan Kas Silang
                    </button>
                  </div>
                )}

                {/* Match Filter Tabs & Quick Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5 mb-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => { setCandidateFilterTab("smart"); setQuickCreateOpen(false); }}
                      className={`text-xs font-semibold px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                        candidateFilterTab === "smart" && !quickCreateOpen
                          ? "bg-emerald-600 text-white shadow-xs"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      Rekomendasi ({exactMatchCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => { setCandidateFilterTab("all"); setQuickCreateOpen(false); }}
                      className={`text-xs font-bold px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                        candidateFilterTab === "all" && !quickCreateOpen
                          ? "bg-blue-600 text-white shadow-xs"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      Semua Dokumen ({dynamicCandidates.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickCreateOpen(!quickCreateOpen)}
                      className={`text-xs font-bold px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
                        quickCreateOpen
                          ? "bg-indigo-600 text-white shadow-xs"
                          : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200/60"
                      }`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Buat Pembukuan Baru Langsung</span>
                    </button>
                  </div>
                  {exactMatchCount > 0 && !quickCreateOpen && (
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 flex items-center gap-1">
                      <CheckCheck className="h-3.5 w-3.5" />
                      <span>Nominal Cocok</span>
                    </span>
                  )}
                </div>

                {/* Quick Create Transaction Form on the fly */}
                {quickCreateOpen && (
                  <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 mb-3 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                        <FileText className="h-3.5 w-3.5 text-indigo-600" />
                        <span>Buat & Klopkan Transaksi Baru untuk Mutasi Ini</span>
                      </div>
                      <span className="text-xs font-bold text-slate-900 num">
                        {formatIDR(activeMutation.amount)}
                      </span>
                    </div>
                    <form onSubmit={handleQuickCreateAndMatch} className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Kategori Transaksi</label>
                          <select
                            value={quickCategory}
                            onChange={(e) => setQuickCategory(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                          >
                            <option value="Beban Operasional Bank">Beban Administrasi Bank</option>
                            <option value="Pendapatan Jasa Giro">Pendapatan Bunga / Jasa Giro</option>
                            <option value="Beban Operasional Pabrik">Beban Operasional Pabrik</option>
                            <option value="Beban Pengiriman & Logistik">Beban Pengiriman / Kurir</option>
                            <option value="Beban Lain-lain">Beban Lain-lain</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Pihak / Payee</label>
                          <input
                            type="text"
                            value={quickPayee}
                            onChange={(e) => setQuickPayee(e.target.value)}
                            placeholder="Contoh: Bank BCA / PT Logistik"
                            className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Keterangan / Memo Pembukuan</label>
                        <input
                          type="text"
                          value={quickNote}
                          onChange={(e) => setQuickNote(e.target.value)}
                          placeholder={activeMutation.description}
                          className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                      <div className="flex justify-end gap-2 pt-1">
                        <SecondaryButton onClick={() => setQuickCreateOpen(false)} className="text-xs py-1 px-3">Batal</SecondaryButton>
                        <PrimaryButton type="submit" className="text-xs py-1 px-3 bg-indigo-600 hover:bg-indigo-700">
                          Simpan & Klopkan Sekarang
                        </PrimaryButton>
                      </div>
                    </form>
                  </div>
                )}

                {visibleCandidates.length === 0 ? (
                  <EmptyState
                    icon={FileCheck2}
                    title="Belum ada transaksi pembukuan yang cocok"
                    description="Buat faktur penjualan atau tagihan pembelian di menu Penjualan/Pembelian agar dapat dicocokkan dengan mutasi bank."
                  />
                ) : (
                  <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                    {visibleCandidates.map((c: any) => {
                      const isAmountMatch = Math.abs(c.amount - activeMutation.amount) < 100;
                      const isDirectionMatch = c.direction === activeMutation.direction;
                      const isPerfectMatch = isAmountMatch && isDirectionMatch;

                      return (
                        <div
                          key={c.id}
                          className={`rounded-2xl border p-3.5 transition-all flex items-center justify-between gap-3 ${
                            isPerfectMatch
                              ? "border-emerald-300 bg-emerald-50/50 shadow-xs ring-1 ring-emerald-500/10"
                              : isAmountMatch
                              ? "border-amber-300 bg-amber-50/30"
                              : "border-slate-100 bg-white hover:bg-slate-50"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="num font-bold text-xs text-blue-600">
                                {c.number}
                              </span>
                              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                                {c.source}
                              </span>
                              {isPerfectMatch ? (
                                <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[9px] font-bold text-white flex items-center gap-1 shadow-2xs">
                                  <CheckCheck className="h-3 w-3" />
                                  <span>Cocok</span>
                                </span>
                              ) : isAmountMatch ? (
                                <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[9px] font-bold text-white">
                                  Nominal Klop
                                </span>
                              ) : null}
                            </div>
                            <div className="text-xs text-slate-800 font-medium truncate mt-1">
                              {c.party} · {c.date}
                            </div>
                          </div>

                          <div className="text-right shrink-0 flex items-center gap-3">
                            <div className="num text-xs font-bold text-slate-900">
                              {formatIDR(c.amount)}
                            </div>
                            <PrimaryButton
                              className="px-3 py-1.5 text-xs"
                              disabled={activeMutation.status === "Terekonsiliasi"}
                              onClick={() =>
                                handleMatch(activeMutation.id, `${c.number} (${c.party})`)
                              }
                            >
                              <Check className="h-3 w-3" />
                              <span>Cocokkan</span>
                            </PrimaryButton>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <EmptyState
                icon={GitCompareArrows}
                title="Pilih salah satu mutasi bank di sebelah kiri"
                description="Klik mutasi untuk melihat rekomendasi pencocokan dengan faktur atau beban pembukuan."
              />
            )}
          </Card>
        </div>
      </div>

      {/* Modal: Tambah Mutasi Manual */}
      <Modal
        open={addMutationOpen}
        onClose={() => setAddMutationOpen(false)}
        title="Catat Mutasi Bank Manual"
        subtitle="Simpan data rekening koran ke sistem untuk rekonsiliasi"
      >
        <form onSubmit={handleAddMutation} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700">
              Rekening Bank Tujuan *
            </label>
            <select
              value={newMutAccId}
              onChange={(e) => setNewMutAccId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            >
              {safeAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.currency}) - Saldo: {formatIDR(a.balanceBank)}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Arah Aliran Dana
              </label>
              <select
                value={newMutDirection}
                onChange={(e) =>
                  setNewMutDirection(e.target.value as "CR" | "DB")
                }
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="CR">Kredit (+) Uang Masuk</option>
                <option value="DB">Debit (-) Uang Keluar</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Nominal (IDR) *
              </label>
              <input
                type="number"
                value={newMutAmount || ""}
                onChange={(e) => setNewMutAmount(Number(e.target.value))}
                placeholder="Contoh: 15000000"
                required
                min={1}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Keterangan / Berita Rekening Koran *
            </label>
            <input
              type="text"
              value={newMutDesc}
              onChange={(e) => setNewMutDesc(e.target.value)}
              placeholder="Contoh: TRSF CR DARI PT SINAR ABADI"
              required
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={() => setAddMutationOpen(false)}>
              Batal
            </SecondaryButton>
            <PrimaryButton type="submit">Simpan Mutasi</PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Coming Soon Modal */}
      {comingSoonModal && (
        <Modal
          open={Boolean(comingSoonModal)}
          onClose={() => setComingSoonModal(null)}
          title="Fitur API Bank Otomatis"
          subtitle="Pemberitahuan Status Integrasi"
        >
          <div className="space-y-4">
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-900 flex items-start gap-3">
              <Lock className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
              <div>
                <div className="font-bold">Fitur Terkunci (Coming Soon)</div>
                <div className="mt-1 text-slate-600">{comingSoonModal}</div>
              </div>
            </div>
            <p className="text-xs text-slate-500">
              Pencocokan mutasi dan jurnal rekonsiliasi dapat dilakukan secara manual dan otomatis menggunakan data yang tersimpan di sistem.
            </p>
            <div className="pt-2 flex justify-end">
              <PrimaryButton onClick={() => setComingSoonModal(null)}>
                Saya Mengerti
              </PrimaryButton>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
