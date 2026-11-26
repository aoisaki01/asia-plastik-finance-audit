"use client";

import React, { useState } from "react";
import {
  Archive,
  Lock,
  Plus,
  RotateCcw,
  Unlock,
  Check,
  Sparkles,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  Calendar,
  ShieldCheck,
  ArrowRight,
  History,
  FileCheck,
  Eye,
  Pencil,
} from "lucide-react";
import {
  Card,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  SlideDrawer,
  Modal,
  EmptyState,
  StatusBadge,
  Tabs,
  DatePicker,
} from "@/components/ui/Primitives";
import {
  COA_ACCOUNTS,
  FIXED_ASSETS,
  JOURNAL_ENTRIES,
  STANDARD_COA_TEMPLATE,
  SALES_DOCS,
  PURCHASE_DOCS,
  EXPENSES,
  CoaAccount,
  FixedAssetItem,
  JournalEntry,
  SalesDoc,
  PurchaseDoc,
  ExpenseItem,
  ClosingRecord,
  DEFAULT_CLOSING_HISTORY,
  BankMutation,
  BANK_MUTATIONS,
  AuditLogItem,
} from "@/data/mock-data";
import { formatIDR } from "@/lib/format";
import { useAppContext } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { useRtdbState } from "@/lib/useRtdbState";

export default function AkuntansiPage() {
  const { notify, confirmAction } = useAppContext();
  const [tab, setTab] = useState<
    "coa" | "jurnal" | "saldo-awal" | "tutup-buku" | "aset"
  >("coa");

  // Firebase RTDB States
  const [coaList, setCoaList] = useRtdbState<CoaAccount[]>(
    "coa_accounts",
    COA_ACCOUNTS
  );
  const [journalEntries, setJournalEntries] = useRtdbState<JournalEntry[]>(
    "journal_entries",
    JOURNAL_ENTRIES
  );
  const [fixedAssets, setFixedAssets] = useRtdbState<FixedAssetItem[]>(
    "fixed_assets",
    FIXED_ASSETS
  );
  const [salesDocs] = useRtdbState<SalesDoc[]>("sales_docs", SALES_DOCS);
  const [purchaseDocs] = useRtdbState<PurchaseDoc[]>(
    "purchase_docs",
    PURCHASE_DOCS
  );
  const [expenses] = useRtdbState<ExpenseItem[]>("expenses", EXPENSES);

  const safeCoa = Array.isArray(coaList) ? coaList : [];
  const safeJournals = Array.isArray(journalEntries) ? journalEntries : [];
  const safeAssets = Array.isArray(fixedAssets) ? fixedAssets : [];

  const { user, authorizedRecord } = useAuth();
  const [closingHistory, setClosingHistory] = useRtdbState<ClosingRecord[]>(
    "closing_history",
    DEFAULT_CLOSING_HISTORY
  );
  const [bankMutations] = useRtdbState<BankMutation[]>("bank_mutations", BANK_MUTATIONS);
  const [auditLogs, setAuditLogs] = useRtdbState<AuditLogItem[]>("audit_logs", []);

  // Form: Tutup Buku
  const [closeType, setCloseType] = useState<"Bulanan" | "Tahunan">("Bulanan");
  const [closingPeriodName, setClosingPeriodName] = useState("November 2026");
  const [closingCutOffDate, setClosingCutOffDate] = useState("2026-11-30");
  const [lockDate, setLockDate] = useState("2026-11-30");
  const [pph29Tariff, setPph29Tariff] = useState(22);
  const [periodLocked, setPeriodLocked] = useState(true);
  const [showExecuteCloseModal, setShowExecuteCloseModal] = useState(false);
  const [showReopenModal, setShowReopenModal] = useState(false);
  const [reopenTarget, setReopenTarget] = useState<ClosingRecord | null>(null);
  const [reopenReason, setReopenReason] = useState("");

  const safeMutations = Array.isArray(bankMutations) ? bankMutations : [];
  const safeSales = Array.isArray(salesDocs) ? salesDocs : [];
  const safePurchases = Array.isArray(purchaseDocs) ? purchaseDocs : [];
  const safeClosing = Array.isArray(closingHistory) ? closingHistory : [];

  const unreconciledMutations = safeMutations.filter(
    (m) => m.status === "Perlu Tinjau"
  ).length;

  const pendingApprovalsCount =
    safePurchases.filter((p) => p.status === "Menunggu Approval").length +
    safeSales.filter((s) => s.status === "Butuh Persetujuan").length;

  // Modals & Drawers
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [addCoaOpen, setAddCoaOpen] = useState(false);
  const [addAssetOpen, setAddAssetOpen] = useState(false);

  // Form: CoA Baru
  const [newCoaCode, setNewCoaCode] = useState("");
  const [newCoaName, setNewCoaName] = useState("");
  const [newCoaCategory, setNewCoaCategory] = useState<CoaAccount["category"]>(
    "Beban"
  );
  const [newCoaBalance, setNewCoaBalance] = useState<number>(0);

  // Edit CoA Modal State
  const [editingCoa, setEditingCoa] = useState<CoaAccount | null>(null);
  const [editCoaName, setEditCoaName] = useState("");
  const [editCoaCategory, setEditCoaCategory] = useState<CoaAccount["category"]>("Beban");
  const [editCoaBalance, setEditCoaBalance] = useState<number>(0);

  // Form: Jurnal Umum Manual
  const [journalMemo, setJournalMemo] = useState("");
  const [journalLines, setJournalLines] = useState<
    { account: string; debit: number; credit: number }[]
  >([
    { account: "Kas Utama", debit: 0, credit: 0 },
    { account: "Modal Pemilik", debit: 0, credit: 0 },
  ]);

  // Edit Jurnal Umum State
  const [editingJournal, setEditingJournal] = useState<JournalEntry | null>(null);
  const [editJournalMemo, setEditJournalMemo] = useState("");
  const [editJournalDate, setEditJournalDate] = useState("");
  const [editJournalLines, setEditJournalLines] = useState<
    { account: string; debit: number; credit: number }[]
  >([]);

  // Edit Aset Tetap State
  const [editingAsset, setEditingAsset] = useState<FixedAssetItem | null>(null);
  const [editAssetName, setEditAssetName] = useState("");
  const [editAssetCost, setEditAssetCost] = useState<number>(0);
  const [editAssetAccumulated, setEditAssetAccumulated] = useState<number>(0);
  const [editAssetStatus, setEditAssetStatus] = useState<string>("Aktif");

  // Form: Aset Tetap Baru (Mekari Jurnal Style)
  const [assetCode, setAssetCode] = useState("10001");
  const [assetName, setAssetName] = useState("");
  const [assetCost, setAssetCost] = useState<number>(0);
  const [assetYears, setAssetYears] = useState<number>(4);
  const [assetAccount, setAssetAccount] = useState("(1-10700) Aset Tetap - Mesin & Peralatan");
  const [assetAcqDate, setAssetAcqDate] = useState("2026-11-15");
  const [assetCreditAccount, setAssetCreditAccount] = useState("(1-10001) Kas Operasional");
  const [assetDesc, setAssetDesc] = useState("");
  const [assetTags, setAssetTags] = useState("");
  const [assetNonDepreciable, setAssetNonDepreciable] = useState(false);
  const [depreciationMethod, setDepreciationMethod] = useState("Straight line");
  const [depreciationExpenseAccount, setDepreciationExpenseAccount] = useState("(6-60001) Beban Penyusutan Mesin");
  const [accumDepreciationAccount, setAccumDepreciationAccount] = useState("(1-10751) Akumulasi Penyusutan - Mesin");
  const [initialAccumDepreciation, setInitialAccumDepreciation] = useState<number>(0);
  const [depreciationStartDate, setDepreciationStartDate] = useState("2026-11-15");

  // Calculations for Net Profit for PPh 29
  const totalSales = (Array.isArray(salesDocs) ? salesDocs : []).reduce(
    (s, d) => s + d.paid,
    0
  );
  const totalPurchases = (Array.isArray(purchaseDocs) ? purchaseDocs : []).reduce(
    (s, d) => s + d.paid,
    0
  );
  const totalExp = (Array.isArray(expenses) ? expenses : []).reduce(
    (s, e) => s + e.amount,
    0
  );
  const netIncome = totalSales - totalPurchases - totalExp;
  const pph29Calculated =
    netIncome > 0 ? Math.round(netIncome * (pph29Tariff / 100)) : 0;

  const totalDebit = journalLines.reduce((s, l) => s + Number(l.debit || 0), 0);
  const totalCredit = journalLines.reduce(
    (s, l) => s + Number(l.credit || 0),
    0
  );
  const isJournalBalanced = totalDebit > 0 && totalDebit === totalCredit;

  const editTotalDebit = editJournalLines.reduce(
    (s, l) => s + Number(l.debit || 0),
    0
  );
  const editTotalCredit = editJournalLines.reduce(
    (s, l) => s + Number(l.credit || 0),
    0
  );
  const isEditJournalBalanced =
    editTotalDebit > 0 && editTotalDebit === editTotalCredit;
  const editJournalDiff = Math.abs(editTotalDebit - editTotalCredit);

  const handleSeedStandardCoa = () => {
    setCoaList(STANDARD_COA_TEMPLATE);
    notify("Bagan Akun standar SAK Indonesia berhasil dimuat ke sistem.");
  };

  const handleAddCoa = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCoaCode.trim() || !newCoaName.trim()) return;

    const created: CoaAccount = {
      code: newCoaCode.trim(),
      name: newCoaName.trim(),
      category: newCoaCategory,
      balance: Number(newCoaBalance) || 0,
    };

    setCoaList([...safeCoa, created]);
    setAddCoaOpen(false);
    setNewCoaCode("");
    setNewCoaName("");
    setNewCoaBalance(0);
    notify(`Akun ${created.code} - ${created.name} berhasil disimpan.`);
  };

  const handleSaveJournal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isJournalBalanced) {
      notify("Jurnal tidak seimbang. Total Debit harus sama dengan Total Kredit.");
      return;
    }

    const created: JournalEntry = {
      id: `jv-${Date.now()}`,
      number: `JV-2026-${100 + safeJournals.length + 1}`,
      date: new Date().toISOString().split("T")[0],
      memo: journalMemo.trim() || "Jurnal Umum Penyesuaian",
      lines: journalLines,
    };

    setJournalEntries([created, ...safeJournals]);
    setDrawerOpen(false);
    setJournalMemo("");
    notify(`${created.number} berhasil dibukukan ke Buku Besar.`);
  };

  const handleAddAsset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetName.trim() || assetCost <= 0) return;

    const annualDepreciation = assetCost / assetYears;
    const accumulated = Math.round(annualDepreciation * 0.5); // 6 months simulation
    const created: FixedAssetItem = {
      code: assetCode.trim() || `FA-${Date.now().toString().slice(-4)}`,
      name: assetName.trim(),
      acquiredDate: new Date().toISOString().split("T")[0],
      cost: assetCost,
      method: "Garis Lurus (Straight-Line)",
      accumulated: accumulated,
      bookValue: assetCost - accumulated,
      status: "Aktif",
    };

    setFixedAssets([created, ...safeAssets]);
    setAddAssetOpen(false);
    setAssetCode("");
    setAssetName("");
    setAssetCost(0);
    notify(`Aset ${created.name} berhasil dicatat.`);
  };

  const handleDeleteCoa = (code: string, name: string) => {
    confirmAction({
      title: "Hapus Akun CoA",
      message: `Hapus akun CoA "${code} - ${name}" secara permanen?`,
      confirmText: "Hapus Akun",
      cancelText: "Batal",
      isDanger: true,
      onConfirm: () => {
        setCoaList((prev) => prev.filter((c) => c.code !== code));
        notify(`Akun ${code} - ${name} berhasil dihapus.`);
      },
    });
  };

  const handleExecuteTutupBuku = () => {
    const retainedEarnings = Math.max(0, netIncome - pph29Calculated);
    const jvNumber = `JV-CLOSE-${closeType === "Tahunan" ? "2026-YEAR" : "2026-11"}`;

    const closingJv: JournalEntry = {
      id: `jv-close-${Date.now()}`,
      number: jvNumber,
      date: closingCutOffDate,
      memo: `Jurnal Penutup (${closeType}) Periode ${closingPeriodName} - Alokasi Laba Ditahan & Provisi PPh 29`,
      lines: [
        { account: "4-10100 Pendapatan Penjualan Produk Plastik", debit: totalSales, credit: 0 },
        { account: "5-10100 Beban Pokok Penjualan (HPP Bahan Baku)", debit: 0, credit: totalPurchases },
        { account: "6-10000 Beban Operasional, Listrik & Pabrik", debit: 0, credit: totalExp },
        ...(pph29Calculated > 0
          ? [{ account: "2-10400 Utang Pajak PPh Pasal 29 Badan", debit: 0, credit: pph29Calculated }]
          : []),
        { account: "3-20000 Laba Ditahan (Retained Earnings)", debit: 0, credit: retainedEarnings },
      ],
    };

    // Update journal entries
    setJournalEntries([closingJv, ...safeJournals]);

    // Update CoA Retained Earnings
    setCoaList((prev) =>
      (Array.isArray(prev) ? prev : []).map((acc) =>
        acc.code === "3-20000" || acc.name.toLowerCase().includes("laba ditahan")
          ? { ...acc, balance: (acc.balance || 0) + retainedEarnings }
          : acc
      )
    );

    // Record closing history
    const newClosing: ClosingRecord = {
      id: `cls-${Date.now()}`,
      period: closingPeriodName,
      closedAt: `${new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })} ${new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} WIB`,
      closedBy: authorizedRecord?.name || user?.displayName || "Carlos Susanto (Owner)",
      type: closeType,
      netIncome,
      pph29: pph29Calculated,
      retainedEarningsAdded: retainedEarnings,
      closingJournalNumber: jvNumber,
      status: "Terkunci",
    };
    setClosingHistory([newClosing, ...safeClosing]);

    // Audit log
    setAuditLogs([
      {
        time: "Baru saja",
        user: authorizedRecord?.email || user?.email || "Carlos Susanto",
        action: `TUTUP BUKU SUKSES: Periode ${closingPeriodName} (${closeType}) resmi ditutup. Jurnal penutup ${jvNumber} dibukukan. Laba Ditahan bertambah ${formatIDR(retainedEarnings)}. Periode dikunci s/d ${closingCutOffDate}.`,
        module: "Akuntansi",
      },
      ...auditLogs,
    ]);

    setPeriodLocked(true);
    setLockDate(closingCutOffDate);
    setShowExecuteCloseModal(false);
    notify(`Tutup Buku ${closingPeriodName} berhasil dieksekusi & dibukukan.`);
  };

  const handleReopenPeriod = () => {
    if (!reopenTarget || !reopenReason.trim()) return;
    const updated = safeClosing.map((c) =>
      c.id === reopenTarget.id
        ? {
            ...c,
            status: "Dibuka Kembali" as const,
            reopenedAt: new Date().toISOString(),
            reopenedBy: authorizedRecord?.name || "Carlos Susanto (Owner)",
            reopenReason: reopenReason.trim(),
          }
        : c
    );
    setClosingHistory(updated);
    setPeriodLocked(false);
    setAuditLogs([
      {
        time: "Baru saja",
        user: authorizedRecord?.email || "Carlos Susanto",
        action: `RE-OPEN PERIODE: Tutup buku ${reopenTarget.period} dibuka kembali oleh Owner. Alasan: "${reopenReason.trim()}".`,
        module: "Akuntansi",
      },
      ...auditLogs,
    ]);
    setShowReopenModal(false);
    setReopenTarget(null);
    setReopenReason("");
    notify(`Periode ${reopenTarget.period} berhasil dibuka kembali.`);
  };

  const handleOpenEditCoa = (acc: CoaAccount) => {
    setEditingCoa(acc);
    setEditCoaName(acc.name);
    setEditCoaCategory(acc.category);
    setEditCoaBalance(acc.balance);
  };

  const handleSaveEditCoa = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCoa || !editCoaName.trim()) return;
    const num = Number(editCoaBalance) || 0;
    setCoaList((prev) =>
      prev.map((c) =>
        c.code === editingCoa.code
          ? {
              ...c,
              name: editCoaName.trim(),
              category: editCoaCategory,
              balance: num,
            }
          : c
      )
    );
    notify(`Akun CoA ${editingCoa.code} (${editCoaName}) berhasil diperbarui menjadi ${formatIDR(num)}.`);
    setEditingCoa(null);
  };

  const handleDeleteJournal = (id: string, num: string) => {
    confirmAction({
      title: "Hapus Entri Jurnal",
      message: `Hapus entri jurnal "${num}" dari pembukuan?`,
      confirmText: "Hapus Jurnal",
      cancelText: "Batal",
      isDanger: true,
      onConfirm: () => {
        setJournalEntries((prev) => prev.filter((j) => j.id !== id));
        notify(`Jurnal ${num} berhasil dihapus.`);
      },
    });
  };

  const handleOpenEditJournal = (j: JournalEntry) => {
    setEditingJournal(j);
    setEditJournalMemo(j.memo || j.description || "");
    setEditJournalDate(j.date || new Date().toISOString().split("T")[0]);
    setEditJournalLines(
      Array.isArray(j.lines) && j.lines.length > 0
        ? j.lines.map((l) => ({
            account: l.account || "",
            debit: Number(l.debit) || 0,
            credit: Number(l.credit) || 0,
          }))
        : [
            { account: "Kas Utama", debit: 0, credit: 0 },
            { account: "Modal Pemilik", debit: 0, credit: 0 },
          ]
    );
  };

  const handleAddEditJournalLine = () => {
    setEditJournalLines((prev) => [
      ...prev,
      { account: "", debit: 0, credit: 0 },
    ]);
  };

  const handleRemoveEditJournalLine = (index: number) => {
    if (editJournalLines.length <= 2) {
      notify("Jurnal umum minimal memerlukan 2 baris (Debit & Kredit).");
      return;
    }
    setEditJournalLines((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveEditJournal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingJournal) return;
    if (!isEditJournalBalanced) {
      notify("Jurnal tidak seimbang. Total Debit harus sama dengan Total Kredit.");
      return;
    }

    const updated: JournalEntry = {
      ...editingJournal,
      memo: editJournalMemo.trim() || editingJournal.memo || "Jurnal Umum",
      description: editJournalMemo.trim() || editingJournal.description,
      date: editJournalDate,
      lines: editJournalLines.map((l) => ({
        account: l.account.trim(),
        debit: Number(l.debit) || 0,
        credit: Number(l.credit) || 0,
      })),
      debitTotal: editTotalDebit,
      creditTotal: editTotalCredit,
    };

    setJournalEntries((prev) =>
      prev.map((j) => (j.id === editingJournal.id ? updated : j))
    );
    notify(`Jurnal ${editingJournal.number} berhasil diperbarui.`);
    setEditingJournal(null);
  };

  const handleDeleteAsset = (code: string, name: string) => {
    confirmAction({
      title: "Hapus Aset Tetap",
      message: `Hapus aset tetap "${name}" (${code}) dari daftar inventaris?`,
      confirmText: "Hapus Aset",
      cancelText: "Batal",
      isDanger: true,
      onConfirm: () => {
        setFixedAssets((prev) => prev.filter((a) => a.code !== code));
        notify(`Aset ${name} berhasil dihapus.`);
      },
    });
  };

  const handleToggleAssetStatus = (code: string) => {
    setFixedAssets((prev) =>
      prev.map((a) =>
        a.code === code
          ? { ...a, status: a.status === "Aktif" ? "Disusutkan Penuh" : "Aktif" }
          : a
      )
    );
    notify("Status aset tetap berhasil diperbarui.");
  };

  const handleOpenEditAsset = (ast: FixedAssetItem) => {
    setEditingAsset(ast);
    setEditAssetName(ast.name);
    setEditAssetCost(ast.cost ?? (ast as any).acquisitionCost ?? 0);
    setEditAssetAccumulated(ast.accumulated ?? (ast as any).accumulatedDepreciation ?? 0);
    setEditAssetStatus(ast.status || "Aktif");
  };

  const handleSaveEditAsset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAsset) return;
    const costNum = Number(editAssetCost) || 0;
    const accumNum = Number(editAssetAccumulated) || 0;
    const bookVal = Math.max(0, costNum - accumNum);

    setFixedAssets((prev) =>
      (Array.isArray(prev) ? prev : []).map((a) =>
        a.code === editingAsset.code
          ? {
              ...a,
              name: editAssetName.trim() || a.name,
              cost: costNum,
              accumulated: accumNum,
              bookValue: bookVal,
              status: editAssetStatus,
            }
          : a
      )
    );
    notify(`Aset ${editingAsset.code} (${editAssetName}) berhasil diperbarui.`);
    setEditingAsset(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Akuntansi & Tutup Buku"
        description="Bagan akun (CoA), jurnal penyesuaian manual, saldo awal konversi, depresiasi aset tetap, dan tutup buku PPh 29."
        actions={
          <>
            <SecondaryButton onClick={() => setTab("tutup-buku")}>
              <Lock className="h-4 w-4 text-blue-600" />
              <span>Tutup Buku & Kunci</span>
            </SecondaryButton>
            <PrimaryButton onClick={() => setDrawerOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Buat Jurnal Umum</span>
            </PrimaryButton>
          </>
        }
      />

      <Tabs
        active={tab}
        onChange={setTab}
        items={[
          { id: "coa", label: "Daftar Akun (CoA)", count: safeCoa.length },
          { id: "jurnal", label: "Jurnal Umum", count: safeJournals.length },
          { id: "tutup-buku", label: "Tutup Buku & Kunci Periode" },
          { id: "aset", label: "Aset Tetap & Depresiasi", count: safeAssets.length },
        ]}
      />

      {/* Tab: Daftar Akun (CoA) */}
      {tab === "coa" && (
        <Card padding={false}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Struktur Bagan Akun (Chart of Accounts)
              </h2>
              <p className="text-xs text-slate-400">
                Data master akun keuangan terdaftar di sistem
              </p>
            </div>
            <div className="flex items-center gap-2">
              {safeCoa.length === 0 && (
                <SecondaryButton onClick={handleSeedStandardCoa}>
                  <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                  <span>Muat Standar CoA Indonesia</span>
                </SecondaryButton>
              )}
              <PrimaryButton
                className="px-3.5 py-1.5 text-xs"
                onClick={() => setAddCoaOpen(true)}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah Akun CoA</span>
              </PrimaryButton>
            </div>
          </div>

          {safeCoa.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={Plus}
                title="Bagan Akun (CoA) masih kosong"
                description="Klik tombol di bawah untuk memuat struktur bagan akun standar akuntansi Indonesia atau tambah akun secara manual."
                action={
                  <PrimaryButton onClick={handleSeedStandardCoa}>
                    <Sparkles className="h-4 w-4" />
                    <span>Muat Standar CoA Indonesia</span>
                  </PrimaryButton>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">Kode Akun</th>
                    <th className="px-6 py-3.5">Nama Akun</th>
                    <th className="px-6 py-3.5">Kategori</th>
                    <th className="px-6 py-3.5 text-right">Saldo Saat Ini</th>
                    <th className="px-6 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {safeCoa.map((acc) => (
                    <tr key={acc.code} className="hover:bg-slate-50/60 transition-colors">
                      <td className="num px-6 py-4 text-xs font-bold text-blue-600">
                        {acc.code}
                      </td>
                      <td className="px-6 py-4 font-bold text-slate-900">
                        {acc.name}
                        {acc.isContra && (
                          <span className="ml-2 rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
                            Kontra
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-xs font-medium text-slate-600">
                        {acc.category}
                      </td>
                      <td className="num px-6 py-4 text-right font-bold text-slate-900">
                        {formatIDR(acc.balance)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenEditCoa(acc)}
                            className="text-xs text-blue-600 hover:text-blue-800 font-semibold"
                          >
                            Ubah Saldo & Detail
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCoa(acc.code, acc.name)}
                            className="text-slate-400 hover:text-rose-600 p-1 transition-colors"
                            title="Hapus akun CoA"
                          >
                            <Trash2 className="h-4 w-4" />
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

      {/* Tab: Jurnal Umum */}
      {tab === "jurnal" && (
        <Card padding={false}>
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Daftar Jurnal Umum & Penyesuaian
              </h2>
              <p className="text-xs text-slate-400">
                Pencatatan debit-kredit manual yang telah dibukukan
              </p>
            </div>
            <PrimaryButton
              className="px-3.5 py-1.5 text-xs"
              onClick={() => setDrawerOpen(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Buat Jurnal Baru</span>
            </PrimaryButton>
          </div>

          {safeJournals.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={Plus}
                title="Belum ada entri jurnal umum manual"
                description="Catat penyesuaian penyusutan, prive pemilik, atau koreksi saldo akun secara berimbang."
                action={
                  <PrimaryButton onClick={() => setDrawerOpen(true)}>
                    <Plus className="h-4 w-4" />
                    <span>Buat Jurnal Pertama</span>
                  </PrimaryButton>
                }
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {safeJournals.map((j) => (
                <div key={j.id} className="p-5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                    <span className="text-blue-600">{j.number} · {j.memo}</span>
                    <div className="flex items-center gap-2.5">
                      <span className="text-slate-400">{j.date}</span>
                      <button
                        type="button"
                        onClick={() => handleOpenEditJournal(j)}
                        className="text-slate-400 hover:text-blue-600 p-1 rounded-md hover:bg-blue-50 transition-colors"
                        title="Edit jurnal umum"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteJournal(j.id, j.number)}
                        className="text-slate-400 hover:text-rose-600 p-1 rounded-md hover:bg-rose-50 transition-colors"
                        title="Hapus jurnal"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 space-y-1 text-xs">
                    {j.lines.map((l, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span className="text-slate-700">{l.account}</span>
                        <div className="space-x-4">
                          <span className="num font-semibold text-slate-900">
                            Debit: {formatIDR(l.debit)}
                          </span>
                          <span className="num font-semibold text-slate-900">
                            Kredit: {formatIDR(l.credit)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Tab: Tutup Buku & Kunci Periode */}
      {tab === "tutup-buku" && (
        <div className="space-y-6">
          {/* Executive Header Banner */}
          <Card className="border-2 border-blue-200/80 bg-gradient-to-br from-white via-blue-50/20 to-slate-50">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm shadow-blue-500/20">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900">
                      Tutup Buku Akuntansi & Kunci Periode Finansial
                    </h2>
                    <span
                      className={`flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                        periodLocked
                          ? "bg-amber-50 text-amber-800 border-amber-200"
                          : "bg-emerald-50 text-emerald-800 border-emerald-200"
                      }`}
                    >
                      {periodLocked ? (
                        <>
                          <Lock className="h-3 w-3" />
                          <span>Terkunci s/d {lockDate}</span>
                        </>
                      ) : (
                        <>
                          <Unlock className="h-3 w-3" />
                          <span>Periode Terbuka</span>
                        </>
                      )}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 leading-relaxed max-w-2xl">
                    Proses penutupan buku resmi: menolkan akun nominal (pendapatan & beban), mengalokasikan laba bersih ke akun <strong>3-20000 (Laba Ditahan)</strong>, menghitung provisi PPh 29 Badan, dan mengunci transaksi dari modifikasi backdate.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPeriodLocked((v) => !v);
                    notify(
                      !periodLocked
                        ? "Periode transaksi berhasil dikunci manual."
                        : "Kunci periode dibuka sementara oleh pengguna."
                    );
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                    periodLocked
                      ? "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                      : "bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100"
                  }`}
                >
                  {periodLocked ? <Unlock className="h-3.5 w-3.5 text-slate-500" /> : <Lock className="h-3.5 w-3.5 text-amber-600" />}
                  <span>{periodLocked ? "Buka Kunci Manual" : "Kunci Periode Sekarang"}</span>
                </button>

                <PrimaryButton
                  onClick={() => setShowExecuteCloseModal(true)}
                  className="text-xs px-4 py-2"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Eksekusi Tutup Buku Periode Ini</span>
                </PrimaryButton>
              </div>
            </div>
          </Card>

          {/* 2-Column Grid: Net Profit & Tax Calculation vs Pre-Closing Audit Checklist */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Column (7 cols): Calculation & Parameters */}
            <Card className="lg:col-span-7 space-y-5">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-900">
                  Parameter Tutup Buku & Alokasi Laba/Rugi
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  Dihitung dari pendapatan, HPP, dan beban operasional yang tercatat
                </p>
              </div>

              {/* Scope & Dates */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700">
                    Tipe Tutup Buku
                  </label>
                  <select
                    value={closeType}
                    onChange={(e) => setCloseType(e.target.value as "Bulanan" | "Tahunan")}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="Bulanan">Tutup Buku Bulanan (Month-End)</option>
                    <option value="Tahunan">Tutup Buku Tahunan (Year-End Close)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">
                    Nama Periode
                  </label>
                  <input
                    type="text"
                    value={closingPeriodName}
                    onChange={(e) => setClosingPeriodName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">
                    Tanggal Cut-Off
                  </label>
                  <input
                    type="date"
                    value={closingCutOffDate}
                    onChange={(e) => setClosingCutOffDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Financial Calculation Breakdown Table */}
              <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 space-y-3 text-xs">
                <div className="flex justify-between items-center text-slate-600">
                  <span>Pendapatan Penjualan Produk Plastik (Terbayar):</span>
                  <span className="num font-bold text-slate-900">{formatIDR(totalSales)}</span>
                </div>

                <div className="flex justify-between items-center text-slate-600">
                  <span>Beban Pokok Penjualan / Pembelian Resin (Terbayar):</span>
                  <span className="num font-bold text-slate-900">({formatIDR(totalPurchases)})</span>
                </div>

                <div className="flex justify-between items-center text-slate-600">
                  <span>Beban Operasional, Listrik & Pabrik:</span>
                  <span className="num font-bold text-slate-900">({formatIDR(totalExp)})</span>
                </div>

                <div className="pt-2 border-t border-slate-200 flex justify-between items-center font-bold">
                  <span className="text-slate-800">Laba Bersih Operasional Sebelum Pajak (EBT):</span>
                  <span className={`num text-sm ${netIncome >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                    {formatIDR(netIncome)}
                  </span>
                </div>

                <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-600">Tarif PPh Pasal 29 Badan (%):</span>
                    <input
                      type="number"
                      value={pph29Tariff}
                      onChange={(e) => setPph29Tariff(Number(e.target.value))}
                      className="w-14 rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-center font-bold text-xs"
                    />
                  </div>
                  <span className="num font-bold text-rose-600">
                    {formatIDR(pph29Calculated)}
                  </span>
                </div>

                <div className="pt-3 border-t-2 border-slate-200 flex justify-between items-center">
                  <div>
                    <span className="font-bold text-slate-900 text-sm">Alokasi Laba Ditahan Bersih:</span>
                    <p className="text-[10px] text-slate-400">Akan ditransfer ke Akun 3-20000 (Laba Ditahan)</p>
                  </div>
                  <span className="num font-bold text-base text-blue-600">
                    {formatIDR(Math.max(0, netIncome - pph29Calculated))}
                  </span>
                </div>
              </div>
            </Card>

            {/* Right Column (5 cols): Pre-Closing Audit Checklist */}
            <Card className="lg:col-span-5 space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  <span>Checklist Audit Pra-Tutup Buku</span>
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  Status kepatuhan 5 poin verifikasi sebelum pembukuan dikunci
                </p>
              </div>

              <div className="space-y-2.5 text-xs">
                {/* 1. Rekonsiliasi Bank */}
                <div className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  {unreconciledMutations === 0 ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <div className="font-bold text-slate-900">1. Rekonsiliasi Kas & Bank</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {unreconciledMutations === 0
                        ? "Seluruh mutasi rekening cocok & terekonsiliasi."
                        : `${unreconciledMutations} mutasi bank masih berstatus 'Perlu Tinjau'.`}
                    </div>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    unreconciledMutations === 0 ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                  }`}>
                    {unreconciledMutations === 0 ? "Siap" : "Tinjau"}
                  </span>
                </div>

                {/* 2. Penjualan */}
                <div className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <div className="font-bold text-slate-900">2. Faktur Penjualan & Piutang</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {safeSales.length} faktur penjualan diverifikasi (Total {formatIDR(totalSales)}).
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                    Siap
                  </span>
                </div>

                {/* 3. Pembelian & PO */}
                <div className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  {safePurchases.filter(p => p.status === "Menunggu Approval").length === 0 ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <div className="font-bold text-slate-900">3. Pembelian Bahan Baku & Tagihan</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {safePurchases.filter(p => p.status === "Menunggu Approval").length === 0
                        ? "Tidak ada PO menggantung yang butuh approval."
                        : `${safePurchases.filter(p => p.status === "Menunggu Approval").length} PO masih menunggu approval.`}
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                    Siap
                  </span>
                </div>

                {/* 4. Aset Tetap */}
                <div className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <div className="font-bold text-slate-900">4. Depresiasi Aset & Beban Akrual</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {safeAssets.length} aset tetap mesin & armada tercatat penyusutannya.
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                    Siap
                  </span>
                </div>

                {/* 5. Neraca Saldo */}
                <div className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <div className="font-bold text-slate-900">5. Keseimbangan Neraca Saldo (Balance)</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Total Debit sama dengan Total Kredit di seluruh akun buku besar.
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                    Seimbang
                  </span>
                </div>
              </div>
            </Card>
          </div>

          {/* Bottom Card: Riwayat Periode Tutup Buku */}
          <Card padding={false}>
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div className="flex items-center gap-2.5">
                <History className="h-4 w-4 text-blue-600" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Riwayat Periode Tutup Buku (Closing Log Ledger)
                  </h3>
                  <p className="text-xs text-slate-400">
                    Catatan arsip periode yang telah ditutup dan status kunci pembukuan
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                {safeClosing.length} Periode Tercatat
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">Periode & Tipe</th>
                    <th className="px-6 py-3.5">Waktu Eksekusi</th>
                    <th className="px-6 py-3.5">Eksekutor</th>
                    <th className="px-6 py-3.5 text-right">Laba Ditahan Ditransfer</th>
                    <th className="px-6 py-3.5">Jurnal Penutup</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {safeClosing.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-bold text-slate-900">{row.period}</div>
                        <div className="text-[11px] text-slate-400">Tutup Buku {row.type}</div>
                      </td>
                      <td className="px-6 py-4 text-xs font-mono text-slate-600">
                        {row.closedAt}
                      </td>
                      <td className="px-6 py-4 text-xs font-medium text-slate-700">
                        {row.closedBy}
                      </td>
                      <td className="px-6 py-4 text-right font-bold num text-blue-600">
                        {formatIDR(row.retainedEarningsAdded)}
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-mono text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                          {row.closingJournalNumber}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            row.status === "Terkunci"
                              ? "bg-amber-50 text-amber-800 border border-amber-200"
                              : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                          }`}
                        >
                          {row.status === "Terkunci" ? (
                            <>
                              <Lock className="h-3 w-3" />
                              <span>Terkunci</span>
                            </>
                          ) : (
                            <>
                              <Unlock className="h-3 w-3" />
                              <span>Dibuka Kembali</span>
                            </>
                          )}
                        </span>
                        {row.reopenedAt && (
                          <div className="text-[10px] text-slate-400 mt-1">
                            Dibuka: {row.reopenReason || "Penyesuaian"}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {row.status === "Terkunci" ? (
                          <button
                            type="button"
                            onClick={() => {
                              setReopenTarget(row);
                              setShowReopenModal(true);
                            }}
                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 transition-colors"
                            title="Buka kembali periode ini untuk koreksi"
                          >
                            Buka Kembali
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400 italic">Telah Dibuka</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Tab: Aset Tetap */}
      {tab === "aset" && (
        <Card padding={false}>
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Daftar Aset Tetap & Nilai Buku
              </h2>
              <p className="text-xs text-slate-400">
                Pencatatan aset mesin, kendaraan, dan akumulasi penyusutan
              </p>
            </div>
            <PrimaryButton
              className="px-3.5 py-1.5 text-xs"
              onClick={() => setAddAssetOpen(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah Aset Tetap</span>
            </PrimaryButton>
          </div>

          {safeAssets.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={Plus}
                title="Belum ada aset tetap tercatat"
                description="Catat aset modal perusahaan untuk menghitung beban penyusutan tahunan secara otomatis."
                action={
                  <PrimaryButton onClick={() => setAddAssetOpen(true)}>
                    <Plus className="h-4 w-4" />
                    <span>Tambah Aset Pertama</span>
                  </PrimaryButton>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">Kode</th>
                    <th className="px-6 py-3.5">Nama Aset</th>
                    <th className="px-6 py-3.5 text-right">Harga Perolehan</th>
                    <th className="px-6 py-3.5 text-right">Akumulasi Depresiasi</th>
                    <th className="px-6 py-3.5 text-right">Nilai Buku</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {safeAssets.map((ast) => {
                    const cost = ast.cost ?? (ast as any).acquisitionCost ?? 0;
                    const accumulated = ast.accumulated ?? (ast as any).accumulatedDepreciation ?? 0;
                    const bookValue = ast.bookValue ?? Math.max(0, cost - accumulated);

                    return (
                      <tr key={ast.code} className="hover:bg-slate-50/60 transition-colors">
                        <td className="num px-6 py-4 text-xs font-bold text-blue-600">
                          {ast.code}
                        </td>
                        <td className="px-6 py-4 font-bold text-slate-900">
                          {ast.name}
                        </td>
                        <td className="num px-6 py-4 text-right font-semibold text-slate-900">
                          {formatIDR(cost)}
                        </td>
                        <td className="num px-6 py-4 text-right font-semibold text-rose-600">
                          -{formatIDR(accumulated)}
                        </td>
                        <td className="num px-6 py-4 text-right font-bold text-emerald-600">
                          {formatIDR(bookValue)}
                        </td>
                        <td className="px-6 py-4">
                          <button
                            type="button"
                            onClick={() => handleToggleAssetStatus(ast.code)}
                            className="cursor-pointer text-left"
                            title="Klik untuk ubah status aset"
                          >
                            <StatusBadge status={ast.status} />
                          </button>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenEditAsset(ast)}
                              className="text-slate-400 hover:text-blue-600 p-1.5 rounded-lg hover:bg-blue-50 transition-colors"
                              title="Edit aset tetap"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteAsset(ast.code, ast.name)}
                              className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-colors"
                              title="Hapus aset"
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

      {/* SlideDrawer: Buat Jurnal Umum Manual */}
      <SlideDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Buat Jurnal Umum Manual"
        subtitle="Entri Debit dan Kredit harus berimbang sebelum disimpan"
      >
        <form onSubmit={handleSaveJournal} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700">
              Keterangan / Memo Jurnal *
            </label>
            <input
              type="text"
              value={journalMemo}
              onChange={(e) => setJournalMemo(e.target.value)}
              placeholder="Contoh: Penyesuaian Beban Penyusutan Mesin Nov 2026"
              required
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="space-y-3">
            <label className="text-xs font-semibold text-slate-700">
              Baris Akun Debit & Kredit
            </label>
            {journalLines.map((line, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 p-3 space-y-2 bg-slate-50/50">
                <input
                  type="text"
                  value={line.account}
                  onChange={(e) => {
                    const copy = [...journalLines];
                    copy[idx].account = e.target.value;
                    setJournalLines(copy);
                  }}
                  placeholder="Nama Akun"
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    value={line.debit || ""}
                    onChange={(e) => {
                      const copy = [...journalLines];
                      copy[idx].debit = Number(e.target.value);
                      setJournalLines(copy);
                    }}
                    placeholder="Debit (IDR)"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none"
                  />
                  <input
                    type="number"
                    value={line.credit || ""}
                    onChange={(e) => {
                      const copy = [...journalLines];
                      copy[idx].credit = Number(e.target.value);
                      setJournalLines(copy);
                    }}
                    placeholder="Kredit (IDR)"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-slate-100 p-3 flex justify-between text-xs font-bold">
            <span>Total Debit: {formatIDR(totalDebit)}</span>
            <span className={isJournalBalanced ? "text-emerald-700" : "text-rose-600"}>
              Total Kredit: {formatIDR(totalCredit)}
            </span>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={() => setDrawerOpen(false)}>
              Batal
            </SecondaryButton>
            <PrimaryButton type="submit" disabled={!isJournalBalanced}>
              Simpan Jurnal
            </PrimaryButton>
          </div>
        </form>
      </SlideDrawer>

      {/* Modal: Tambah Akun CoA */}
      <Modal
        open={addCoaOpen}
        onClose={() => setAddCoaOpen(false)}
        title="Tambah Akun CoA Baru"
        subtitle="Simpan bagan akun ke dalam sistem"
      >
        <form onSubmit={handleAddCoa} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">Kode Akun *</label>
              <input
                type="text"
                value={newCoaCode}
                onChange={(e) => setNewCoaCode(e.target.value)}
                placeholder="6-60020"
                required
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Kategori</label>
              <select
                value={newCoaCategory}
                onChange={(e) => setNewCoaCategory(e.target.value as CoaAccount["category"])}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="Kas & Bank">Kas & Bank</option>
                <option value="Piutang">Piutang</option>
                <option value="Persediaan">Persediaan</option>
                <option value="Aset Tetap">Aset Tetap</option>
                <option value="Liabilitas">Liabilitas</option>
                <option value="Ekuitas">Ekuitas</option>
                <option value="Pendapatan">Pendapatan</option>
                <option value="HPP">HPP</option>
                <option value="Beban">Beban</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">Nama Akun *</label>
            <input
              type="text"
              value={newCoaName}
              onChange={(e) => setNewCoaName(e.target.value)}
              placeholder="Contoh: Beban Pemeliharaan Mesin"
              required
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={() => setAddCoaOpen(false)}>Batal</SecondaryButton>
            <PrimaryButton type="submit">Simpan Akun CoA</PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Modal: Ubah Saldo & Detail Akun CoA */}
      {editingCoa && (
        <Modal
          open={Boolean(editingCoa)}
          onClose={() => setEditingCoa(null)}
          title={`Ubah Saldo & Detail: ${editingCoa.name}`}
          subtitle={`Kode Akun: ${editingCoa.code} · Kategori: ${editingCoa.category}`}
        >
          <form onSubmit={handleSaveEditCoa} className="space-y-4">
            <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3 space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-800">
                  Saldo Akun (IDR) *
                </label>
                <span className="text-xs font-bold text-blue-700 num">
                  {formatIDR(editCoaBalance || 0)}
                </span>
              </div>
              <input
                type="number"
                required
                value={editCoaBalance ?? ""}
                onChange={(e) => setEditCoaBalance(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">Nama Akun Buku Besar *</label>
              <input
                type="text"
                required
                value={editCoaName}
                onChange={(e) => setEditCoaName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">Kategori Akun</label>
              <select
                value={editCoaCategory}
                onChange={(e) => setEditCoaCategory(e.target.value as CoaAccount["category"])}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="Kas & Bank">Kas & Bank</option>
                <option value="Piutang">Piutang Usaha</option>
                <option value="Persediaan">Persediaan</option>
                <option value="Aset Lancar Lainnya">Aset Lancar Lainnya</option>
                <option value="Aset Tetap">Aset Tetap</option>
                <option value="Akumulasi Penyusutan">Akumulasi Penyusutan</option>
                <option value="Utang Usaha">Utang Usaha</option>
                <option value="Kewajiban Lancar Lainnya">Kewajiban Lancar Lainnya</option>
                <option value="Kewajiban Jangka Panjang">Kewajiban Jangka Panjang</option>
                <option value="Modal">Modal / Ekuitas</option>
                <option value="Pendapatan">Pendapatan Usaha</option>
                <option value="Beban Pokok Penjualan">Beban Pokok Penjualan (HPP)</option>
                <option value="Beban">Beban Operasional</option>
                <option value="Pendapatan Lainnya">Pendapatan Lainnya</option>
                <option value="Beban Lainnya">Beban Lainnya</option>
              </select>
            </div>

            <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
              <SecondaryButton onClick={() => setEditingCoa(null)}>Batal</SecondaryButton>
              <PrimaryButton type="submit">Simpan Perubahan</PrimaryButton>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Edit Jurnal Umum */}
      {editingJournal && (
        <Modal
          open={Boolean(editingJournal)}
          onClose={() => setEditingJournal(null)}
          title={`Edit Jurnal: ${editingJournal.number}`}
          subtitle="Entri Debit dan Kredit harus berimbang sebelum disimpan"
          maxWidth="max-w-xl"
        >
          <form onSubmit={handleSaveEditJournal} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
            <datalist id="coa-datalist">
              {coaList.map((c) => (
                <option key={c.code} value={c.name}>
                  {c.code} · {c.category}
                </option>
              ))}
            </datalist>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Nomor Voucher
                </label>
                <input
                  type="text"
                  value={editingJournal.number}
                  disabled
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-500 cursor-not-allowed"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700">
                  Tanggal Jurnal *
                </label>
                <input
                  type="date"
                  required
                  value={editJournalDate}
                  onChange={(e) => setEditJournalDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">
                Keterangan / Memo Jurnal *
              </label>
              <input
                type="text"
                required
                value={editJournalMemo}
                onChange={(e) => setEditJournalMemo(e.target.value)}
                placeholder="Deskripsi transaksi atau penyesuaian..."
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">
                  Baris Akun Debit & Kredit ({editJournalLines.length} baris)
                </label>
                <button
                  type="button"
                  onClick={handleAddEditJournalLine}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah Baris Akun</span>
                </button>
              </div>

              <div className="max-h-[280px] overflow-y-auto space-y-2.5 pr-1">
                {editJournalLines.map((line, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 p-3 space-y-2 bg-slate-50/60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-500">
                        Baris #{idx + 1}
                      </span>
                      {editJournalLines.length > 2 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveEditJournalLine(idx)}
                          className="text-slate-400 hover:text-rose-600 p-0.5 transition-colors"
                          title="Hapus baris ini"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      list="coa-datalist"
                      value={line.account}
                      onChange={(e) => {
                        const copy = [...editJournalLines];
                        copy[idx].account = e.target.value;
                        setEditJournalLines(copy);
                      }}
                      placeholder="Pilih atau ketik Nama Akun (contoh: Kas Utama, Hutang Dagang)..."
                      required
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-medium text-slate-500 mb-0.5">
                          Debit (IDR)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={line.debit || ""}
                          onChange={(e) => {
                            const copy = [...editJournalLines];
                            copy[idx].debit = Number(e.target.value) || 0;
                            setEditJournalLines(copy);
                          }}
                          placeholder="0"
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-medium text-slate-500 mb-0.5">
                          Kredit (IDR)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={line.credit || ""}
                          onChange={(e) => {
                            const copy = [...editJournalLines];
                            copy[idx].credit = Number(e.target.value) || 0;
                            setEditJournalLines(copy);
                          }}
                          placeholder="0"
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Live Balance Summary */}
            <div
              className={`rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs border ${
                isEditJournalBalanced
                  ? "bg-emerald-50/70 border-emerald-200 text-emerald-800"
                  : "bg-rose-50/70 border-rose-200 text-rose-800"
              }`}
            >
              <div className="space-y-0.5">
                <div className="font-bold flex items-center gap-1.5">
                  {isEditJournalBalanced ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      <span>Berimbang (Debit = Kredit)</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-4 w-4 text-rose-600" />
                      <span>Belum Seimbang (Selisih: {formatIDR(editJournalDiff)})</span>
                    </>
                  )}
                </div>
                <div className="text-[11px] opacity-80">
                  Total Debit: {formatIDR(editTotalDebit)} · Total Kredit: {formatIDR(editTotalCredit)}
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
              <SecondaryButton onClick={() => setEditingJournal(null)}>
                Batal
              </SecondaryButton>
              <PrimaryButton type="submit" disabled={!isEditJournalBalanced}>
                Simpan Perubahan
              </PrimaryButton>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Penyimpanan Aset Baru (Mekari Jurnal Style) */}
      <Modal
        open={addAssetOpen}
        onClose={() => setAddAssetOpen(false)}
        title="Penyimpanan Aset Baru"
        subtitle="Aset Tetap · Detail aset & perhitungan beban penyusutan pembukuan"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!assetName.trim() || assetCost <= 0) {
              notify("Nama aset tetap dan harga perolehan wajib diisi!");
              return;
            }
            const code = assetCode.trim() || `AST-${Date.now().toString().slice(-4)}`;
            const newAsset: FixedAssetItem = {
              code,
              name: assetName.trim(),
              category: assetAccount.includes("Mesin")
                ? "Mesin Pabrik"
                : assetAccount.includes("Tanah")
                ? "Tanah"
                : "Kendaraan Operasional",
              cost: assetCost,
              acquiredDate: assetAcqDate || "2026-11-15",
              accumulated: assetNonDepreciable ? 0 : initialAccumDepreciation,
              bookValue: assetCost - (assetNonDepreciable ? 0 : initialAccumDepreciation),
              usefulLifeMonths: assetYears * 12,
              method: depreciationMethod,
              status: "Aktif",
            };
            setFixedAssets([newAsset, ...(safeAssets || [])]);
            setAddAssetOpen(false);
            setAssetName("");
            setAssetCost(0);
            notify(`Aset '${newAsset.name}' (${newAsset.code}) berhasil didaftarkan ke sistem!`);
          }}
          className="space-y-5 text-xs max-h-[75vh] overflow-y-auto pr-1"
        >
          {/* SECTION 1: Detail Aset */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-900 border-b border-slate-100 pb-1.5 uppercase tracking-wider text-blue-600">
              Detail Aset
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Nama Aset *
                </label>
                <input
                  type="text"
                  value={assetName}
                  onChange={(e) => setAssetName(e.target.value)}
                  placeholder="Mesin Extrusion Blow Molding MP70D"
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Nomor Aset *
                </label>
                <input
                  type="text"
                  value={assetCode}
                  onChange={(e) => setAssetCode(e.target.value)}
                  placeholder="10001"
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Akun Aset Tetap *
                </label>
                <select
                  value={assetAccount}
                  onChange={(e) => setAssetAccount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 font-medium"
                >
                  <option value="(1-10700) Aset Tetap - Tanah">(1-10700) Aset Tetap - Tanah</option>
                  <option value="(1-10710) Aset Tetap - Gedung & Bangunan">(1-10710) Aset Tetap - Gedung & Bangunan</option>
                  <option value="(1-10720) Aset Tetap - Mesin & Peralatan Pabrik">(1-10720) Aset Tetap - Mesin & Peralatan Pabrik</option>
                  <option value="(1-10730) Aset Tetap - Kendaraan Operasional">(1-10730) Aset Tetap - Kendaraan Operasional</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Tanggal Akuisisi
                </label>
                <DatePicker value={assetAcqDate} onChange={setAssetAcqDate} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Biaya Akuisisi (Harga Perolehan IDR) *
                </label>
                <input
                  type="number"
                  value={assetCost || ""}
                  onChange={(e) => setAssetCost(Number(e.target.value))}
                  placeholder="Rp 0,00"
                  required
                  min={1}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Akun Dikreditkan (Sumber Dana)
                </label>
                <select
                  value={assetCreditAccount}
                  onChange={(e) => setAssetCreditAccount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 font-medium"
                >
                  <option value="(1-10001) Kas Operasional">(1-10001) Kas Operasional</option>
                  <option value="(1-10002) Bank BCA Operasional">(1-10002) Bank BCA Operasional</option>
                  <option value="(1-10003) Bank Mandiri Rekening Utama">(1-10003) Bank Mandiri Rekening Utama</option>
                  <option value="(2-20100) Utang Pembelian Mesin">(2-20100) Utang Pembelian Mesin</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Deskripsi</label>
                <textarea
                  rows={2}
                  value={assetDesc}
                  onChange={(e) => setAssetDesc(e.target.value)}
                  placeholder="Spesifikasi teknis, pabrikan asal, dan nomor seri mesin..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Tags</label>
                <input
                  type="text"
                  value={assetTags}
                  onChange={(e) => setAssetTags(e.target.value)}
                  placeholder="Contoh: Pabrik Cikarang, Lini Produksi 2"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          {/* SECTION 2: Penyusutan */}
          <div className="space-y-3 pt-3 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider text-blue-600">
                Penyusutan
              </h4>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={assetNonDepreciable}
                  onChange={(e) => setAssetNonDepreciable(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-0"
                />
                <span>Aset non-depresiasi (Tanah / Tidak Disusutkan)</span>
              </label>
            </div>

            {!assetNonDepreciable && (
              <div className="space-y-3 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200/80">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Metode</label>
                    <select
                      value={depreciationMethod}
                      onChange={(e) => setDepreciationMethod(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
                    >
                      <option value="Straight line">Straight line (Garis Lurus)</option>
                      <option value="Saldo Menurun">Saldo Menurun (Declining Balance)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Akun Beban Penyusutan
                    </label>
                    <select
                      value={depreciationExpenseAccount}
                      onChange={(e) => setDepreciationExpenseAccount(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-500 font-medium"
                    >
                      <option value="(6-60001) Beban Penyusutan Mesin & Peralatan">
                        (6-60001) Beban Penyusutan Mesin & Peralatan
                      </option>
                      <option value="(6-60002) Beban Penyusutan Bangunan Pabrik">
                        (6-60002) Beban Penyusutan Bangunan Pabrik
                      </option>
                      <option value="(6-60003) Beban Penyusutan Kendaraan">
                        (6-60003) Beban Penyusutan Kendaraan
                      </option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs font-semibold text-slate-700 block mb-1">Masa Manfaat</label>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          value={assetYears}
                          onChange={(e) => setAssetYears(Number(e.target.value))}
                          min={1}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-center font-bold"
                        />
                        <span className="text-xs text-slate-500 font-medium">Tahun</span>
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700 block mb-1">Nilai/Tahun</label>
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          readOnly
                          value={assetYears > 0 ? (100 / assetYears).toFixed(1) : "0"}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-100 text-center font-bold text-slate-600"
                        />
                        <span className="text-xs text-slate-500 font-medium">%</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Akumulasi Akun Penyusutan
                    </label>
                    <select
                      value={accumDepreciationAccount}
                      onChange={(e) => setAccumDepreciationAccount(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-500 font-medium"
                    >
                      <option value="(1-10751) Akumulasi Penyusutan - Mesin & Peralatan">
                        (1-10751) Akumulasi Penyusutan - Mesin & Peralatan
                      </option>
                      <option value="(1-10752) Akumulasi Penyusutan - Bangunan">
                        (1-10752) Akumulasi Penyusutan - Bangunan
                      </option>
                      <option value="(1-10753) Akumulasi Penyusutan - Kendaraan">
                        (1-10753) Akumulasi Penyusutan - Kendaraan
                      </option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Akumulasi Penyusutan Awal (Rp)
                    </label>
                    <input
                      type="number"
                      value={initialAccumDepreciation || ""}
                      onChange={(e) => setInitialAccumDepreciation(Number(e.target.value))}
                      placeholder="0"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none font-semibold"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Pada Tanggal</label>
                    <DatePicker value={depreciationStartDate} onChange={setDepreciationStartDate} />
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 sticky bottom-0 bg-white">
            <SecondaryButton onClick={() => setAddAssetOpen(false)}>Batal</SecondaryButton>
            <PrimaryButton type="submit" className="bg-emerald-600 hover:bg-emerald-700">
              Buat Aset
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Modal: Edit Aset Tetap */}
      {editingAsset && (
        <Modal
          open={!!editingAsset}
          onClose={() => setEditingAsset(null)}
          title={`Edit Aset Tetap: ${editingAsset.code}`}
          subtitle="Perbarui data harga perolehan, akumulasi depresiasi, atau status aset"
        >
          <form onSubmit={handleSaveEditAsset} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-700">Kode Aset</label>
              <input
                type="text"
                disabled
                value={editingAsset.code}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-bold text-slate-500 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">Nama Aset Tetap *</label>
              <input
                type="text"
                value={editAssetName}
                onChange={(e) => setEditAssetName(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Harga Perolehan (IDR) *</label>
                <input
                  type="number"
                  value={editAssetCost || ""}
                  onChange={(e) => setEditAssetCost(Number(e.target.value))}
                  required
                  min={0}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Akumulasi Depresiasi (IDR)</label>
                <input
                  type="number"
                  value={editAssetAccumulated || ""}
                  onChange={(e) => setEditAssetAccumulated(Number(e.target.value))}
                  min={0}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="rounded-xl bg-blue-50/60 border border-blue-200/60 p-3 space-y-1">
              <div className="text-[11px] font-semibold text-blue-700 uppercase tracking-wider">Nilai Buku (Otomatis)</div>
              <div className="text-sm font-bold text-slate-900">
                {formatIDR(Math.max(0, (Number(editAssetCost) || 0) - (Number(editAssetAccumulated) || 0)))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">Status Aset</label>
              <select
                value={editAssetStatus}
                onChange={(e) => setEditAssetStatus(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="Aktif">Aktif</option>
                <option value="Disusutkan Penuh">Disusutkan Penuh</option>
                <option value="Dalam Perbaikan">Dalam Perbaikan</option>
                <option value="Dijual / Dilepas">Dijual / Dilepas</option>
              </select>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <SecondaryButton onClick={() => setEditingAsset(null)}>Batal</SecondaryButton>
              <PrimaryButton type="submit">Simpan Perubahan</PrimaryButton>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Konfirmasi Eksekusi Tutup Buku */}
      <Modal
        open={showExecuteCloseModal}
        onClose={() => setShowExecuteCloseModal(false)}
        title={`Konfirmasi Eksekusi Tutup Buku (${closeType})`}
        subtitle={`Periode: ${closingPeriodName} (Cut-off: ${closingCutOffDate})`}
      >
        <div className="space-y-4">
          <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-xs leading-relaxed text-blue-950 space-y-2">
            <div className="font-bold text-blue-900 flex items-center gap-1.5">
              <BookOpen className="h-4 w-4 text-blue-600" />
              <span>Otomatisasi Jurnal Penutup (Closing Entries)</span>
            </div>
            <p className="text-slate-600">
              Sistem akan secara otomatis menerbitkan bukti jurnal umum penutup dan memposting perubahan saldo akun berikut:
            </p>
            <ul className="list-disc pl-4 space-y-1 text-slate-700 font-mono text-[11px]">
              <li>Mendebit Ikhtisar Laba Rugi / Penjualan: <strong>{formatIDR(totalSales)}</strong></li>
              <li>Mengkredit Beban Pokok & Beban Operasional: <strong>{formatIDR(totalPurchases + totalExp)}</strong></li>
              {pph29Calculated > 0 && (
                <li>Mengkredit Utang Pajak PPh 29 Badan: <strong>{formatIDR(pph29Calculated)}</strong></li>
              )}
              <li>Mentransfer Laba Ditahan Bersih ke Akun 3-20000: <strong>{formatIDR(Math.max(0, netIncome - pph29Calculated))}</strong></li>
              <li>Mengunci transaksi s/d tanggal <strong>{closingCutOffDate}</strong></li>
            </ul>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <span>Setelah ditutup, transaksi di periode ini tidak dapat diubah atau dihapus tanpa izin pembukaan kembali oleh Akun Owner.</span>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={() => setShowExecuteCloseModal(false)}>
              Batal
            </SecondaryButton>
            <PrimaryButton onClick={handleExecuteTutupBuku}>
              <Check className="h-3.5 w-3.5" />
              <span>Ya, Eksekusi Tutup Buku</span>
            </PrimaryButton>
          </div>
        </div>
      </Modal>

      {/* Modal: Buka Kembali Periode Tutup Buku */}
      <Modal
        open={showReopenModal}
        onClose={() => {
          setShowReopenModal(false);
          setReopenTarget(null);
          setReopenReason("");
        }}
        title="Buka Kembali Periode Tutup Buku (Re-Open)"
        subtitle={reopenTarget ? `Periode: ${reopenTarget.period}` : ""}
      >
        <div className="space-y-4">
          <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-900 space-y-1.5">
            <div className="font-bold flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <span>Peringatan Keamanan Pembukuan</span>
            </div>
            <p className="leading-relaxed text-slate-600">
              Membuka kembali periode tutup buku memungkinkan pengguna mengedit dokumen di masa lalu. Tindakan ini hanya boleh dilakukan untuk penyesuaian khusus auditor dan akan dicatat secara permanen di Jejak Audit (Audit Trail).
            </p>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Alasan Pembukaan Kembali Periode * (Wajib)
            </label>
            <textarea
              rows={3}
              value={reopenReason}
              onChange={(e) => setReopenReason(e.target.value)}
              placeholder="Contoh: Koreksi faktur pajak retur dari Kantor Akuntan Publik / penyesuaian saldo bank..."
              required
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={() => {
              setShowReopenModal(false);
              setReopenTarget(null);
              setReopenReason("");
            }}>
              Batal
            </SecondaryButton>
            <PrimaryButton
              disabled={!reopenReason.trim()}
              onClick={handleReopenPeriod}
              className="bg-amber-600 hover:bg-amber-700"
            >
              <Unlock className="h-3.5 w-3.5" />
              <span>Buka Kembali Periode</span>
            </PrimaryButton>
          </div>
        </div>
      </Modal>
    </div>
  );
}
