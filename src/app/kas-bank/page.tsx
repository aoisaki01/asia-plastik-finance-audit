"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  Check,
  CreditCard,
  Landmark,
  Plus,
  RefreshCw,
  ShieldAlert,
  Upload,
  Clock,
  Lock,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  Trash2,
  Edit3,
} from "lucide-react";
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
  BANK_ACCOUNTS,
  BANK_MUTATIONS,
  BANK_RULES,
  GIRO_DOCS,
  SALES_DOCS,
  PURCHASE_DOCS,
  BankAccount,
  BankMutation,
  BankRule,
  GiroDoc,
  SalesDoc,
  PurchaseDoc,
} from "@/data/mock-data";
import { formatIDR, formatUSD } from "@/lib/format";
import { useAppContext } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { useRtdbState } from "@/lib/useRtdbState";

export default function KasBankPage() {
  const { notify, confirmAction } = useAppContext();
  const { authorizedRecord } = useAuth();
  const isRestrictedBanker = authorizedRecord?.role === "Restricted Banker";

  const [tab, setTab] = useState<"akun" | "rekonsiliasi" | "aturan" | "giro">("akun");

  // Firebase RTDB States
  const [accounts, setAccounts] = useRtdbState<BankAccount[]>(
    "bank_accounts",
    BANK_ACCOUNTS
  );
  const [mutations, setMutations] = useRtdbState<BankMutation[]>(
    "bank_mutations",
    BANK_MUTATIONS
  );
  const [rules, setRules] = useRtdbState<BankRule[]>("bank_rules", BANK_RULES);
  const [giroList, setGiroList] = useRtdbState<GiroDoc[]>("giro_docs", GIRO_DOCS);
  const [salesDocs] = useRtdbState<SalesDoc[]>("sales_docs", SALES_DOCS);
  const [purchaseDocs] = useRtdbState<PurchaseDoc[]>(
    "purchase_docs",
    PURCHASE_DOCS
  );

  const safeAccounts = Array.isArray(accounts) ? accounts : [];
  const safeMutations = Array.isArray(mutations) ? mutations : [];
  const safeRules = Array.isArray(rules) ? rules : [];
  const safeGiros = Array.isArray(giroList) ? giroList : [];
  const safeSales = Array.isArray(salesDocs) ? salesDocs : [];
  const safePurchases = Array.isArray(purchaseDocs) ? purchaseDocs : [];

  // Modals & Drawers
  const [comingSoonModal, setComingSoonModal] = useState<string | null>(null);
  const [addAccountOpen, setAddAccountOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [moneyInOutOpen, setMoneyInOutOpen] = useState(false);
  const [addGiroOpen, setAddGiroOpen] = useState(false);

  // Form: Tambah Akun
  const [newAccCode, setNewAccCode] = useState("1-10103");
  const [newAccName, setNewAccName] = useState("");
  const [newAccType, setNewAccType] = useState<BankAccount["type"]>("Bank");
  const [newAccCurrency, setNewAccCurrency] = useState<string>("IDR");
  const [newAccBalance, setNewAccBalance] = useState<number>(0);
  const [newAccActive, setNewAccActive] = useState<boolean>(true);

  // Form: Edit Akun
  const [editAccTarget, setEditAccTarget] = useState<BankAccount | null>(null);
  const [editAccCode, setEditAccCode] = useState("");
  const [editAccName, setEditAccName] = useState("");
  const [editAccType, setEditAccType] = useState<BankAccount["type"]>("Bank");
  const [editAccCurrency, setEditAccCurrency] = useState<string>("IDR");
  const [editAccBalanceBank, setEditAccBalanceBank] = useState<number>(0);
  const [editAccBalanceBook, setEditAccBalanceBook] = useState<number>(0);
  const [editAccActive, setEditAccActive] = useState<boolean>(true);

  const handleOpenEditAccount = (acc: BankAccount) => {
    setEditAccTarget(acc);
    setEditAccCode(acc.code || "");
    setEditAccName(acc.name || "");
    setEditAccType(acc.type || "Bank");
    setEditAccCurrency(acc.currency || "IDR");
    setEditAccBalanceBank(Number(acc.balanceBank) || 0);
    setEditAccBalanceBook(Number(acc.balanceBook) || 0);
    setEditAccActive(acc.active !== false);
  };

  const handleSaveEditAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editAccTarget || !editAccName.trim()) return;
    setAccounts((prev) =>
      (Array.isArray(prev) ? prev : []).map((a) =>
        a.id === editAccTarget.id
          ? {
              ...a,
              code: editAccCode.trim() || a.code,
              name: editAccName.trim(),
              type: editAccType,
              currency: editAccCurrency,
              balanceBank: editAccBalanceBank,
              balanceBook: editAccBalanceBook,
              active: editAccActive,
              lastSync: new Date().toISOString(),
            }
          : a
      )
    );
    notify(`Rekening "${editAccName.trim()}" berhasil diperbarui.`);
    setEditAccTarget(null);
  };

  const handleToggleAccountStatus = (acc: BankAccount) => {
    const nextActive = acc.active === false;
    setAccounts((prev) =>
      (Array.isArray(prev) ? prev : []).map((a) =>
        a.id === acc.id ? { ...a, active: nextActive } : a
      )
    );
    notify(
      `Status rekening "${acc.name}" diubah menjadi ${nextActive ? "Aktif" : "Tidak Aktif"}.`
    );
  };

  const handleDeleteBankAccount = (acc: BankAccount) => {
    confirmAction({
      title: `Hapus Rekening "${acc.name}"?`,
      message: `Rekening ${acc.name} (${acc.code}) akan dihapus permanen dari daftar Kas & Bank. Lanjutkan?`,
      confirmText: "Ya, Hapus Rekening",
      cancelText: "Batal",
      isDanger: true,
      onConfirm: () => {
        setAccounts((prev) =>
          (Array.isArray(prev) ? prev : []).filter((a) => a.id !== acc.id)
        );
        notify(`Rekening "${acc.name}" berhasil dihapus.`);
      },
    });
  };

  // Form: Transfer Uang
  const [fromAccId, setFromAccId] = useState("");
  const [toAccId, setToAccId] = useState("");
  const [transferAmount, setTransferAmount] = useState<number>(0);
  const [transferMemo, setTransferMemo] = useState("");

  // Form: Terima / Kirim Uang
  const [moneyAction, setMoneyAction] = useState<"in" | "out">("in");
  const [moneyAccId, setMoneyAccId] = useState("");
  const [moneyAmount, setMoneyAmount] = useState<number>(0);
  const [moneyDesc, setMoneyDesc] = useState("");

  // Form: Tambah Giro
  const [giroNo, setGiroNo] = useState("");
  const [giroParty, setGiroParty] = useState("");
  const [giroAmount, setGiroAmount] = useState<number>(0);
  const [giroDueDate, setGiroDueDate] = useState("2026-11-28");
  const [giroType, setGiroType] = useState<"Masuk" | "Keluar">("Masuk");

  // Form: Aturan Rekonsiliasi (Edit & Tambah)
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [ruleName, setRuleName] = useState("");
  const [ruleCondition, setRuleCondition] = useState("");
  const [ruleTargetAccount, setRuleTargetAccount] = useState("");
  const [ruleActive, setRuleActive] = useState(true);

  const handleOpenAddRule = () => {
    setEditingRuleId(null);
    setRuleName("");
    setRuleCondition("Deskripsi mengandung 'BIAYA ADM'");
    setRuleTargetAccount("6-60012 Beban Administrasi Bank");
    setRuleActive(true);
    setRuleModalOpen(true);
  };

  const handleOpenEditRule = (rule: BankRule) => {
    setEditingRuleId(rule.id);
    setRuleName(rule.name || "");
    setRuleCondition(rule.condition || "");
    setRuleTargetAccount(rule.targetAccount || "");
    setRuleActive(rule.active ?? true);
    setRuleModalOpen(true);
  };

  const handleSaveRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleName.trim()) {
      notify("Nama aturan wajib diisi.");
      return;
    }
    if (editingRuleId) {
      const updated = safeRules.map((r) =>
        r.id === editingRuleId
          ? {
              ...r,
              name: ruleName.trim(),
              condition: ruleCondition.trim(),
              targetAccount: ruleTargetAccount.trim(),
              active: ruleActive,
            }
          : r
      );
      setRules(updated);
      notify(`Aturan "${ruleName.trim()}" berhasil diperbarui.`);
    } else {
      const newRule: BankRule = {
        id: `rule-${Date.now()}`,
        name: ruleName.trim(),
        condition: ruleCondition.trim(),
        targetAccount: ruleTargetAccount.trim(),
        active: ruleActive,
      };
      setRules([...safeRules, newRule]);
      notify(`Aturan baru "${newRule.name}" berhasil ditambahkan.`);
    }
    setRuleModalOpen(false);
  };

  const handleDeleteRule = (id: string, name: string) => {
    confirmAction({
      title: "Hapus Aturan Rekonsiliasi",
      message: `Hapus aturan rekonsiliasi otomatis "${name}"?`,
      confirmText: "Hapus Aturan",
      cancelText: "Batal",
      isDanger: true,
      onConfirm: () => {
        const updated = safeRules.filter((r) => r.id !== id);
        setRules(updated);
        notify(`Aturan "${name}" berhasil dihapus.`);
      },
    });
  };

  // Dynamic KPI Calculations from Real Firebase RTDB
  const totalBalanceIDR = safeAccounts.reduce((sum, a) => {
    return sum + (a.currency === "IDR" ? a.balanceBank : a.balanceBank * 15720);
  }, 0);

  const totalCreditCard = safeAccounts
    .filter((a) => a.type === "Kartu Kredit")
    .reduce((sum, a) => sum + a.balanceBank, 0);

  const estimatedInflow30d = safeSales
    .filter((s) => s.status !== "Lunas")
    .reduce((sum, s) => sum + Math.max(0, s.total - s.paid), 0);

  const estimatedOutflow30d = safePurchases
    .filter((p) => p.status !== "Lunas")
    .reduce((sum, p) => sum + Math.max(0, p.total - p.paid), 0);

  // Handlers
  const handleAddAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccName.trim()) return;

    const created: BankAccount = {
      id: `acc-${Date.now()}`,
      code: newAccCode.trim() || `1-1010${safeAccounts.length + 1}`,
      name: newAccName.trim(),
      type: newAccType,
      currency: newAccCurrency,
      cashlink: false,
      active: newAccActive,
      bankLabel: newAccName.trim(),
      balanceBank: Number(newAccBalance) || 0,
      balanceBook: Number(newAccBalance) || 0,
      unreconciledCount: 0,
      lastSync: "Manual",
    };

    setAccounts([created, ...safeAccounts]);
    setAddAccountOpen(false);
    setNewAccName("");
    setNewAccBalance(0);
    notify(`Akun ${created.name} berhasil ditambahkan ke sistem.`);
  };

  const handleTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromAccId || !toAccId || transferAmount <= 0) {
      notify("Pilih rekening asal, rekening tujuan, dan nominal transfer.");
      return;
    }
    if (fromAccId === toAccId) {
      notify("Rekening asal dan tujuan tidak boleh sama.");
      return;
    }

    const sourceAcc = safeAccounts.find((a) => a.id === fromAccId);
    if (!sourceAcc || sourceAcc.balanceBank < transferAmount) {
      notify("Saldo rekening asal tidak mencukupi untuk transfer.");
      return;
    }

    setAccounts((prev) =>
      prev.map((acc) => {
        if (acc.id === fromAccId) {
          return {
            ...acc,
            balanceBank: acc.balanceBank - transferAmount,
            balanceBook: acc.balanceBook - transferAmount,
          };
        }
        if (acc.id === toAccId) {
          return {
            ...acc,
            balanceBank: acc.balanceBank + transferAmount,
            balanceBook: acc.balanceBook + transferAmount,
          };
        }
        return acc;
      })
    );

    // Record Mutation in RTDB
    const mutationSource: BankMutation = {
      id: `mut-${Date.now()}-1`,
      date: new Date().toISOString().split("T")[0],
      description: `Transfer keluar ke ${safeAccounts.find((a) => a.id === toAccId)?.name}: ${transferMemo || "Pemindahan dana"}`,
      amount: transferAmount,
      direction: "DB",
      status: "Terekonsiliasi",
      matchedDoc: "Transfer Internal",
    };

    const mutationDest: BankMutation = {
      id: `mut-${Date.now()}-2`,
      date: new Date().toISOString().split("T")[0],
      description: `Transfer masuk dari ${sourceAcc.name}: ${transferMemo || "Pemindahan dana"}`,
      amount: transferAmount,
      direction: "CR",
      status: "Terekonsiliasi",
      matchedDoc: "Transfer Internal",
    };

    setMutations([mutationSource, mutationDest, ...safeMutations]);
    setTransferOpen(false);
    setTransferAmount(0);
    setTransferMemo("");
    notify("Transfer antar rekening berhasil dibukukan secara otomatis.");
  };

  const handleMoneyInOut = (e: React.FormEvent) => {
    e.preventDefault();
    if (!moneyAccId || moneyAmount <= 0) {
      notify("Pilih rekening dan isi nominal.");
      return;
    }

    const targetAcc = safeAccounts.find((a) => a.id === moneyAccId);
    if (!targetAcc) return;

    if (moneyAction === "out" && targetAcc.balanceBank < moneyAmount) {
      notify("Saldo rekening tidak mencukupi untuk pengeluaran ini.");
      return;
    }

    const delta = moneyAction === "in" ? moneyAmount : -moneyAmount;

    setAccounts((prev) =>
      prev.map((a) =>
        a.id === moneyAccId
          ? {
              ...a,
              balanceBank: a.balanceBank + delta,
              balanceBook: a.balanceBook + delta,
            }
          : a
      )
    );

    const createdMut: BankMutation = {
      id: `mut-${Date.now()}`,
      date: new Date().toISOString().split("T")[0],
      description: `${moneyAction === "in" ? "Penerimaan" : "Pengeluaran"} Non-Invoice: ${moneyDesc || "Transaksi manual"}`,
      amount: moneyAmount,
      direction: moneyAction === "in" ? "CR" : "DB",
      status: "Terekonsiliasi",
    };

    setMutations([createdMut, ...safeMutations]);
    setMoneyInOutOpen(false);
    setMoneyAmount(0);
    setMoneyDesc("");
    notify(
      `${moneyAction === "in" ? "Penerimaan" : "Pengeluaran"} sebesar ${formatIDR(
        moneyAmount
      )} berhasil dicatat.`
    );
  };

  const handleAddGiro = (e: React.FormEvent) => {
    e.preventDefault();
    if (!giroNo.trim() || giroAmount <= 0) return;

    const created: GiroDoc = {
      id: `gr-${Date.now()}`,
      no: giroNo.trim(),
      party: giroParty.trim() || "Mitra Bisnis",
      doc: `BG-${Date.now().toString().slice(-4)}`,
      dueDate: giroDueDate,
      amount: giroAmount,
      type: giroType,
      status: "Belum Cair",
    };

    setGiroList([created, ...safeGiros]);
    setAddGiroOpen(false);
    setGiroNo("");
    setGiroParty("");
    setGiroAmount(0);
    notify(`Cek / Giro ${created.no} berhasil disimpan.`);
  };

  const handleCairkanGiro = (giroId: string) => {
    const giro = safeGiros.find((g) => g.id === giroId);
    if (!giro) return;

    // Credit primary account if exists
    if (safeAccounts.length > 0) {
      const primaryAcc = safeAccounts[0];
      const delta = giro.type === "Masuk" ? giro.amount : -giro.amount;
      setAccounts((prev) =>
        prev.map((a) =>
          a.id === primaryAcc.id
            ? {
                ...a,
                balanceBank: a.balanceBank + delta,
                balanceBook: a.balanceBook + delta,
              }
            : a
        )
      );
    }

    setGiroList((prev) =>
      prev.map((g) => (g.id === giroId ? { ...g, status: "Cair" } : g))
    );

    notify(`Giro ${giro.no} dicairkan dan saldo rekening telah diperbarui.`);
  };

  const handleDeleteGiro = (id: string, no: string) => {
    confirmAction({
      title: "Hapus Rekaman Giro",
      message: `Hapus cek/giro "${no}" dari daftar pemantauan?`,
      confirmText: "Hapus Giro",
      cancelText: "Batal",
      isDanger: true,
      onConfirm: () => {
        setGiroList((prev) => prev.filter((g) => g.id !== id));
        notify(`Giro ${no} berhasil dihapus.`);
      },
    });
  };

  const handleDeleteAccount = (id: string, name: string) => {
    confirmAction({
      title: "Hapus Rekening Bank",
      message: `Hapus rekening "${name}" dari sistem keuangan?`,
      confirmText: "Hapus Rekening",
      cancelText: "Batal",
      isDanger: true,
      onConfirm: () => {
        setAccounts((prev) => prev.filter((a) => a.id !== id));
        notify(`Rekening ${name} berhasil dihapus.`);
      },
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kas & Bank"
        description="Saldo real-time rekening bank, kas kecil, kartu kredit korporat, mutasi, serta pencatatan giro mundur."
        actions={
          <>
            {/* Live Bank API button locked (Coming Soon) */}
            <SecondaryButton
              onClick={() =>
                setComingSoonModal(
                  "Integrasi API CashLink Bank Mandiri & BCA memerlukan kredensial sandbox perbankan Open Banking (SNAP BI). Fitur integrasi API langsung sedang disiapkan."
                )
              }
            >
              <Lock className="h-3.5 w-3.5 text-amber-600" />
              <span>CashLink Bank API</span>
              <span className="rounded-md bg-amber-50 text-[10px] font-bold text-amber-700 px-1.5 py-0.5 border border-amber-200">
                Coming Soon
              </span>
            </SecondaryButton>

            <SecondaryButton onClick={() => setTransferOpen(true)}>
              <ArrowLeftRight className="h-4 w-4 text-blue-600" />
              <span>Transfer Uang</span>
            </SecondaryButton>

            <PrimaryButton onClick={() => setMoneyInOutOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Terima / Kirim Uang</span>
            </PrimaryButton>
          </>
        }
      />

      {/* Dynamic KPI Strip (Values derived 100% from live system) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Total Saldo Kas & Bank"
          value={formatIDR(totalBalanceIDR)}
          subtext={
            safeAccounts.length > 0
              ? `${safeAccounts.length} rekening aktif di sistem`
              : "Belum ada rekening terdaftar"
          }
          tone="sky"
        />
        <StatTile
          label="Saldo Kartu Kredit Korporat"
          value={formatIDR(totalCreditCard)}
          subtext={
            totalCreditCard < 0 ? "Tagihan berjalan" : "Tidak ada tagihan kredit"
          }
          tone={totalCreditCard < 0 ? "warning" : "neutral"}
        />
        <StatTile
          label="Pemasukan 30 Hari Mendatang"
          value={formatIDR(estimatedInflow30d)}
          subtext={
            estimatedInflow30d > 0
              ? `Dari ${safeSales.filter((s) => s.status !== "Lunas").length} piutang belum lunas`
              : "Tidak ada piutang aktif"
          }
          tone="positive"
        />
        <StatTile
          label="Pengeluaran 30 Hari Mendatang"
          value={formatIDR(estimatedOutflow30d)}
          subtext={
            estimatedOutflow30d > 0
              ? `Dari ${safePurchases.filter((p) => p.status !== "Lunas").length} tagihan belum dibayar`
              : "Tidak ada utang aktif"
          }
          tone="neutral"
        />
      </div>

      <Tabs
        active={tab}
        onChange={setTab}
        items={[
          {
            id: "akun",
            label: "Daftar Akun Kas & Bank",
            count: safeAccounts.length,
          },
          {
            id: "rekonsiliasi",
            label: "Mutasi Bank",
            count: safeMutations.filter((m) => m.status !== "Terekonsiliasi").length,
          },
          {
            id: "aturan",
            label: "Peraturan Rekonsiliasi",
            count: safeRules.length,
          },
          {
            id: "giro",
            label: "Cek & Giro Mundur",
            count: safeGiros.filter((g) => g.status === "Belum Cair").length,
          },
        ]}
      />

      {/* Tab: Daftar Akun */}
      {tab === "akun" && (
        <Card padding={false}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Rekening Kas & Bank Terdaftar
              </h2>
              <p className="text-xs text-slate-400">
                Data tersimpan dan tersinkronisasi otomatis di sistem
              </p>
            </div>
            <div className="flex items-center gap-2">
              <PrimaryButton
                className="px-3.5 py-1.5 text-xs"
                onClick={() => setAddAccountOpen(true)}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah Akun Baru</span>
              </PrimaryButton>
            </div>
          </div>

          {safeAccounts.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={Landmark}
                title="Belum ada rekening kas atau bank"
                description="Tambahkan rekening bank operasional, kas kecil, atau rekening valas untuk mulai mencatat transaksi."
                action={
                  <PrimaryButton onClick={() => setAddAccountOpen(true)}>
                    <Plus className="h-4 w-4" />
                    <span>Tambah Rekening Pertama</span>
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
                    <th className="px-6 py-3.5">Nama Akun</th>
                    <th className="px-6 py-3.5">Kategori</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Saldo Rekening</th>
                    <th className="px-6 py-3.5 text-right">Saldo Pembukuan</th>
                    <th className="px-6 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {safeAccounts.map((acc) => {
                    const fmt = (val: number) =>
                      acc.currency === "USD" ? formatUSD(val) : formatIDR(val);
                    return (
                      <tr key={acc.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="num px-6 py-4 text-xs font-semibold text-slate-500">
                          {acc.code}
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-bold text-slate-900">{acc.name}</div>
                          <div className="text-[11px] text-slate-400">
                            Sinkron: {acc.lastSync}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-xs font-medium text-slate-600">
                          {acc.type} ({acc.currency})
                        </td>
                        <td className="px-6 py-4">
                          <button
                            type="button"
                            onClick={() => handleToggleAccountStatus(acc)}
                            className="cursor-pointer transition-opacity hover:opacity-80"
                            title="Klik untuk ubah status Aktif / Tidak Aktif"
                          >
                            <StatusBadge
                              status={acc.active === false ? "Tidak Aktif" : "Aktif"}
                            />
                          </button>
                        </td>
                        <td className="num px-6 py-4 text-right font-semibold text-slate-900">
                          {fmt(acc.balanceBank)}
                        </td>
                        <td className="num px-6 py-4 text-right font-bold text-slate-900">
                          {fmt(acc.balanceBook)}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <Link
                              href="/rekonsiliasi"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                            >
                              <span>Rekonsiliasi</span>
                              <ArrowUpRight className="h-3 w-3" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleOpenEditAccount(acc)}
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600 transition-colors cursor-pointer"
                              title={`Edit rekening ${acc.name}`}
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteBankAccount(acc)}
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                              title={`Hapus rekening ${acc.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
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

      {/* Tab: Mutasi Bank */}
      {tab === "rekonsiliasi" && (
        <Card padding={false}>
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Mutasi Rekening Bank
              </h2>
              <p className="text-xs text-slate-400">
                Daftar pergerakan debit/kredit yang tercatat
              </p>
            </div>
            <Link href="/rekonsiliasi">
              <PrimaryButton className="px-3.5 py-1.5 text-xs">
                <span>Buka Layar Pencocokan Rekonsiliasi</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </PrimaryButton>
            </Link>
          </div>

          {safeMutations.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={CreditCard}
                title="Belum ada mutasi tercatat"
                description="Mutasi akan otomatis bertambah saat Anda melakukan transfer antar rekening atau mencatat penerimaan/pengeluaran uang."
                action={
                  <PrimaryButton onClick={() => setMoneyInOutOpen(true)}>
                    <Plus className="h-4 w-4" />
                    <span>Catat Mutasi Pertama</span>
                  </PrimaryButton>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">Tanggal</th>
                    <th className="px-6 py-3.5">Deskripsi</th>
                    <th className="px-6 py-3.5">Arah</th>
                    <th className="px-6 py-3.5 text-right">Nominal</th>
                    <th className="px-6 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {safeMutations.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="num px-6 py-4 text-xs font-semibold text-slate-500">
                        {m.date}
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-900">
                        {m.description}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                            m.direction === "CR"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {m.direction === "CR" ? "KREDIT (+)" : "DEBIT (-)"}
                        </span>
                      </td>
                      <td className="num px-6 py-4 text-right font-bold text-slate-900">
                        {formatIDR(m.amount)}
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={m.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Tab: Peraturan Rekonsiliasi */}
      {tab === "aturan" && (
        <Card>
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Aturan Penjurnalan Mutasi Berulang
              </h2>
              <p className="text-xs text-slate-400">
                Otomatis mencocokkan mutasi rutin seperti biaya admin bank atau bunga jasa giro
              </p>
            </div>
            <SecondaryButton onClick={handleOpenAddRule}>
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah Aturan</span>
            </SecondaryButton>
          </div>

          {safeRules.length === 0 ? (
            <div className="py-8">
              <EmptyState
                icon={RefreshCw}
                title="Belum ada aturan rekonsiliasi aktif"
                description="Tambahkan aturan pencocokan otomatis untuk transaksi bank rutin bulanan."
              />
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {safeRules.map((r) => (
                <div key={r.id} className="py-3.5 flex items-center justify-between text-xs hover:bg-slate-50/60 px-2 rounded-xl transition-colors">
                  <div className="flex-1 pr-4">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{r.name}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          r.active !== false
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-slate-100 text-slate-600 border border-slate-200"
                        }`}
                      >
                        {r.active !== false ? "Aktif" : "Nonaktif"}
                      </span>
                    </div>
                    <div className="text-slate-500 mt-1 flex items-center gap-2">
                      <span className="inline-block bg-slate-100 px-2 py-0.5 rounded text-[11px] text-slate-600 font-mono">
                        {r.condition}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-[11px] text-slate-400">Akun Sasaran:</div>
                      <span className="font-semibold text-blue-600">{r.targetAccount}</span>
                    </div>

                    <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200">
                      <button
                        type="button"
                        onClick={() => handleOpenEditRule(r)}
                        className="h-8 px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 flex items-center gap-1 text-[11px] font-semibold transition-colors"
                        title="Edit Aturan"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRule(r.id, r.name)}
                        className="h-8 px-2.5 rounded-xl border border-rose-200 bg-rose-50/50 hover:bg-rose-100 text-rose-600 flex items-center gap-1 text-[11px] font-semibold transition-colors"
                        title="Hapus Aturan"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Tab: Cek & Giro Mundur */}
      {tab === "giro" && (
        <Card padding={false}>
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Pencatatan Cek & Bilyet Giro Mundur
              </h2>
              <p className="text-xs text-slate-400">
                Kelola tanggal jatuh tempo pencairan cek dari mitra bisnis
              </p>
            </div>
            <PrimaryButton
              className="px-3.5 py-1.5 text-xs"
              onClick={() => setAddGiroOpen(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Catat Cek / Giro Baru</span>
            </PrimaryButton>
          </div>

          {safeGiros.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={CreditCard}
                title="Tidak ada cek atau giro aktif"
                description="Catat pembayaran giro masuk dari pelanggan atau giro keluar ke pemasok."
                action={
                  <PrimaryButton onClick={() => setAddGiroOpen(true)}>
                    <Plus className="h-4 w-4" />
                    <span>Catat Giro Pertama</span>
                  </PrimaryButton>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">Nomor Giro</th>
                    <th className="px-6 py-3.5">Pihak / Mitra</th>
                    <th className="px-6 py-3.5">Jatuh Tempo</th>
                    <th className="px-6 py-3.5 text-right">Nominal</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {safeGiros.map((g) => (
                    <tr key={g.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="num px-6 py-4 text-xs font-bold text-blue-600">
                        {g.no}
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-900">
                        {g.party}
                      </td>
                      <td className="num px-6 py-4 text-xs text-slate-600">
                        {g.dueDate}
                      </td>
                      <td className="num px-6 py-4 text-right font-bold text-slate-900">
                        {formatIDR(g.amount)}
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={g.status} />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {g.status === "Belum Cair" ? (
                            <SecondaryButton
                              className="px-2.5 py-1 text-xs"
                              onClick={() => handleCairkanGiro(g.id)}
                            >
                              <Check className="h-3 w-3 text-emerald-600" />
                              <span>Cairkan Giro</span>
                            </SecondaryButton>
                          ) : (
                            <span className="text-xs font-semibold text-emerald-600">
                              Selesai
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteGiro(g.id, g.no)}
                            className="text-slate-400 hover:text-rose-600 p-1 transition-colors"
                            title="Hapus giro"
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

      {/* Modal: Tambah Akun Baru */}
      <Modal
        open={addAccountOpen}
        onClose={() => setAddAccountOpen(false)}
        title="Tambah Rekening Kas / Bank Baru"
        subtitle="Simpan rekening baru langsung ke dalam sistem"
      >
        <form onSubmit={handleAddAccount} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700">
              Kode Akun CoA
            </label>
            <input
              type="text"
              value={newAccCode}
              onChange={(e) => setNewAccCode(e.target.value)}
              placeholder="Contoh: 1-10103"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Nama Rekening / Bank *
            </label>
            <input
              type="text"
              value={newAccName}
              onChange={(e) => setNewAccName(e.target.value)}
              placeholder="Contoh: Bank BCA Operasional / Kas Kecil Kantor"
              required
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Kategori
              </label>
              <select
                value={newAccType}
                onChange={(e) =>
                  setNewAccType(e.target.value as BankAccount["type"])
                }
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="Bank">Bank</option>
                <option value="Kas">Kas Tunai / Kas Kecil</option>
                <option value="Kartu Kredit">Kartu Kredit</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">
                Mata Uang
              </label>
              <select
                value={newAccCurrency}
                onChange={(e) => setNewAccCurrency(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="IDR">IDR (Rupiah)</option>
                <option value="USD">USD (Dollar AS)</option>
                <option value="CNY">CNY (Yuan Tiongkok)</option>
                <option value="SGD">SGD (Dollar Singapura)</option>
                <option value="EUR">EUR (Euro)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Saldo Awal
              </label>
              <input
                type="number"
                value={newAccBalance || ""}
                onChange={(e) => setNewAccBalance(Number(e.target.value))}
                placeholder="0"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">
                Status Akun
              </label>
              <select
                value={newAccActive ? "aktif" : "tidak-aktif"}
                onChange={(e) => setNewAccActive(e.target.value === "aktif")}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="aktif">Aktif</option>
                <option value="tidak-aktif">Tidak Aktif</option>
              </select>
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={() => setAddAccountOpen(false)}>
              Batal
            </SecondaryButton>
            <PrimaryButton type="submit">Simpan Rekening</PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Modal: Edit Rekening Kas & Bank */}
      <Modal
        open={Boolean(editAccTarget)}
        onClose={() => setEditAccTarget(null)}
        title="Edit Rekening Kas & Bank"
        subtitle="Ubah nama, kode, kategori, mata uang, status, atau saldo rekening."
      >
        <form onSubmit={handleSaveEditAccount} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Kode Akun *
              </label>
              <input
                type="text"
                value={editAccCode}
                onChange={(e) => setEditAccCode(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Status Akun
              </label>
              <select
                value={editAccActive ? "aktif" : "tidak-aktif"}
                onChange={(e) => setEditAccActive(e.target.value === "aktif")}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="aktif">Aktif</option>
                <option value="tidak-aktif">Tidak Aktif</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Nama Rekening / Akun *
            </label>
            <input
              type="text"
              value={editAccName}
              onChange={(e) => setEditAccName(e.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Kategori
              </label>
              <select
                value={editAccType}
                onChange={(e) => setEditAccType(e.target.value as BankAccount["type"])}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="Bank">Bank</option>
                <option value="Kas">Kas Tunai / Kas Kecil</option>
                <option value="Kartu Kredit">Kartu Kredit</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">
                Mata Uang
              </label>
              <select
                value={editAccCurrency}
                onChange={(e) => setEditAccCurrency(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="IDR">IDR (Rupiah)</option>
                <option value="USD">USD (Dollar AS)</option>
                <option value="CNY">CNY (Yuan Tiongkok)</option>
                <option value="SGD">SGD (Dollar Singapura)</option>
                <option value="EUR">EUR (Euro)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Saldo Rekening
              </label>
              <input
                type="number"
                value={editAccBalanceBank}
                onChange={(e) => setEditAccBalanceBank(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Saldo Pembukuan
              </label>
              <input
                type="number"
                value={editAccBalanceBook}
                onChange={(e) => setEditAccBalanceBook(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={() => setEditAccTarget(null)}>
              Batal
            </SecondaryButton>
            <PrimaryButton type="submit">Simpan Perubahan</PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Modal: Transfer Uang */}
      <Modal
        open={transferOpen}
        onClose={() => setTransferOpen(false)}
        title="Transfer Uang Antar Rekening"
        subtitle="Pindahkan saldo antar akun kas atau bank yang terdaftar"
      >
        <form onSubmit={handleTransfer} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700">
              Dari Rekening Asal *
            </label>
            <select
              value={fromAccId}
              onChange={(e) => setFromAccId(e.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            >
              <option value="">-- Pilih Rekening Asal --</option>
              {safeAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} (Saldo: {formatIDR(a.balanceBank)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Ke Rekening Tujuan *
            </label>
            <select
              value={toAccId}
              onChange={(e) => setToAccId(e.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            >
              <option value="">-- Pilih Rekening Tujuan --</option>
              {safeAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} (Saldo: {formatIDR(a.balanceBank)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Nominal Transfer (IDR) *
            </label>
            <input
              type="number"
              value={transferAmount || ""}
              onChange={(e) => setTransferAmount(Number(e.target.value))}
              placeholder="Contoh: 10000000"
              required
              min={1}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Catatan / Memo
            </label>
            <input
              type="text"
              value={transferMemo}
              onChange={(e) => setTransferMemo(e.target.value)}
              placeholder="Contoh: Pengisian kas kecil mingguan"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={() => setTransferOpen(false)}>
              Batal
            </SecondaryButton>
            <PrimaryButton type="submit">Jalankan Transfer</PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Modal: Terima / Kirim Uang */}
      <Modal
        open={moneyInOutOpen}
        onClose={() => setMoneyInOutOpen(false)}
        title="Pencatatan Terima / Kirim Uang"
        subtitle="Catat modal, prive, penerimaan lain, atau pengeluaran operasional non-invoice"
      >
        <form onSubmit={handleMoneyInOut} className="space-y-4">
          <div className="flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setMoneyAction("in")}
              className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                moneyAction === "in"
                  ? "bg-white text-emerald-700 shadow-xs"
                  : "text-slate-500"
              }`}
            >
              Terima Uang (Masuk)
            </button>
            <button
              type="button"
              onClick={() => setMoneyAction("out")}
              className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                moneyAction === "out"
                  ? "bg-white text-rose-700 shadow-xs"
                  : "text-slate-500"
              }`}
            >
              Kirim Uang (Keluar)
            </button>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Rekening Kas / Bank *
            </label>
            <select
              value={moneyAccId}
              onChange={(e) => setMoneyAccId(e.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            >
              <option value="">-- Pilih Rekening --</option>
              {safeAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} (Saldo: {formatIDR(a.balanceBank)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Nominal (IDR) *
            </label>
            <input
              type="number"
              value={moneyAmount || ""}
              onChange={(e) => setMoneyAmount(Number(e.target.value))}
              placeholder="Contoh: 5000000"
              required
              min={1}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Deskripsi Transaksi
            </label>
            <input
              type="text"
              value={moneyDesc}
              onChange={(e) => setMoneyDesc(e.target.value)}
              placeholder="Contoh: Setoran modal pemilik / Pembayaran retribusi"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={() => setMoneyInOutOpen(false)}>
              Batal
            </SecondaryButton>
            <PrimaryButton type="submit">Simpan Transaksi</PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Modal: Tambah Cek / Giro */}
      <Modal
        open={addGiroOpen}
        onClose={() => setAddGiroOpen(false)}
        title="Catat Cek / Giro Baru"
        subtitle="Tambahkan bilyet giro yang belum jatuh tempo"
      >
        <form onSubmit={handleAddGiro} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Tipe Giro
              </label>
              <select
                value={giroType}
                onChange={(e) => setGiroType(e.target.value as "Masuk" | "Keluar")}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="Masuk">Giro Masuk (Penerimaan)</option>
                <option value="Keluar">Giro Keluar (Pembayaran)</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Nomor Cek / Giro *
              </label>
              <input
                type="text"
                value={giroNo}
                onChange={(e) => setGiroNo(e.target.value)}
                placeholder="BG-BCA-10293"
                required
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Nama Mitra / Perusahaan
            </label>
            <input
              type="text"
              value={giroParty}
              onChange={(e) => setGiroParty(e.target.value)}
              placeholder="PT Sinar Mandiri"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Nominal (IDR) *
              </label>
              <input
                type="number"
                value={giroAmount || ""}
                onChange={(e) => setGiroAmount(Number(e.target.value))}
                placeholder="10000000"
                required
                min={1}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Tanggal Jatuh Tempo
              </label>
              <input
                type="date"
                value={giroDueDate}
                onChange={(e) => setGiroDueDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={() => setAddGiroOpen(false)}>
              Batal
            </SecondaryButton>
            <PrimaryButton type="submit">Simpan Giro</PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Modal: Tambah / Edit Aturan Rekonsiliasi */}
      <Modal
        open={ruleModalOpen}
        onClose={() => setRuleModalOpen(false)}
        title={editingRuleId ? "Edit Aturan Rekonsiliasi" : "Tambah Aturan Rekonsiliasi Baru"}
        subtitle="Atur kriteria pencocokan otomatis transaksi bank rutin dan akun tujuannya"
      >
        <form onSubmit={handleSaveRule} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700">
              Nama Aturan *
            </label>
            <input
              type="text"
              value={ruleName}
              onChange={(e) => setRuleName(e.target.value)}
              placeholder="Contoh: Biaya Administrasi Bank Bulanan"
              required
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Kondisi Pencocokan (Deskripsi / Mutasi) *
            </label>
            <input
              type="text"
              value={ruleCondition}
              onChange={(e) => setRuleCondition(e.target.value)}
              placeholder="Contoh: Deskripsi mengandung 'BIAYA ADM' atau 'BUNGA GIRO'"
              required
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Sistem akan otomatis mencocokkan mutasi bank yang memenuhi kata kunci ini.
            </p>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Akun Sasaran Penjurnalan (CoA) *
            </label>
            <input
              type="text"
              value={ruleTargetAccount}
              onChange={(e) => setRuleTargetAccount(e.target.value)}
              placeholder="Contoh: 6-60012 Beban Administrasi Bank"
              required
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="ruleActive"
              checked={ruleActive}
              onChange={(e) => setRuleActive(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <label htmlFor="ruleActive" className="text-xs font-medium text-slate-700 cursor-pointer select-none">
              Aktifkan aturan ini untuk rekonsiliasi otomatis
            </label>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={() => setRuleModalOpen(false)}>
              Batal
            </SecondaryButton>
            <PrimaryButton type="submit">
              {editingRuleId ? "Perbarui Aturan" : "Simpan Aturan"}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Coming Soon Locked Feature Modal */}
      {comingSoonModal && (
        <Modal
          open={Boolean(comingSoonModal)}
          onClose={() => setComingSoonModal(null)}
          title="Fitur API Bank Eksternal"
          subtitle="Status Perizinan & Integrasi Langsung"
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
              Seluruh transaksi perbankan internal (Tambah rekening, transfer, catat mutasi, dan rekonsiliasi manual) sudah berfungsi penuh dan tersinkronisasi di sistem.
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
