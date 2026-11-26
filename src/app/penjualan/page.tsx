"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Bell,
  Check,
  FilePlus2,
  Printer,
  RotateCcw,
  Plus,
  CreditCard,
  Lock,
  ArrowUpRight,
  Trash2,
  Search,
  Clock,
  Filter,
  Calendar,
  X,
  FileText,
  ExternalLink,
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
  DatePicker,
} from "@/components/ui/Primitives";
import {
  SALES_DOCS,
  BANK_ACCOUNTS,
  BANK_MUTATIONS,
  SalesDoc,
  BankAccount,
  BankMutation,
  AuditLogItem,
} from "@/data/mock-data";
import { formatIDR } from "@/lib/format";
import { useAppContext } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { useRtdbState } from "@/lib/useRtdbState";
import { canApproveTransactions } from "@/lib/auth-policy";
import { PaymentModal, PaymentConfirmData } from "@/components/PaymentModal";

export default function PenjualanPage() {
  const { notify, confirmAction } = useAppContext();
  const { authorizedRecord } = useAuth();
  const userRole = authorizedRecord?.role ?? "Owner";
  const canApprove = canApproveTransactions(userRole);
  const [tab, setTab] = useState<
    "semua" | "faktur" | "pesanan" | "approval" | "retur"
  >("semua");

  // Firebase RTDB States
  const [docs, setDocs] = useRtdbState<SalesDoc[]>("sales_docs", SALES_DOCS);
  const [accounts, setAccounts] = useRtdbState<BankAccount[]>(
    "bank_accounts",
    BANK_ACCOUNTS
  );
  const [mutations, setMutations] = useRtdbState<BankMutation[]>(
    "bank_mutations",
    BANK_MUTATIONS
  );

  const safeDocs = Array.isArray(docs) ? docs : [];
  const safeAccounts = Array.isArray(accounts) ? accounts : [];
  const safeMutations = Array.isArray(mutations) ? mutations : [];

  // Modals & Drawers
  const [createOpen, setCreateOpen] = useState(false);
  const [payModalDoc, setPayModalDoc] = useState<SalesDoc | null>(null);
  const [payAccountId, setPayAccountId] = useState("");
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payNote, setPayNote] = useState("");
  const [comingSoonModal, setComingSoonModal] = useState<string | null>(null);

  // Form states for creating invoice
  const [newCustomer, setNewCustomer] = useState("");
  const [newType, setNewType] = useState<SalesDoc["type"]>("Faktur Penjualan");
  const [newAmount, setNewAmount] = useState<number>(0);
  const [invoiceDate, setInvoiceDate] = useState("2026-11-13");
  const [invoiceDueDate, setInvoiceDueDate] = useState("2026-12-13");
  const [ppnRate, setPpnRate] = useState<number>(11); // Default 11% editable
  const [taxInclusive, setTaxInclusive] = useState(false);
  const [withholdingPct, setWithholdingPct] = useState(0);
  const [depositUsed, setDepositUsed] = useState(0);

  // Search & Filters state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("semua");
  const [dateFilter, setDateFilter] = useState("semua");
  const [logDrawerOpen, setLogDrawerOpen] = useState(false);
  const [auditLogs, setAuditLogs] = useRtdbState<AuditLogItem[]>("audit_logs", []);

  // Dynamic KPI Calculations from Real Firebase Data
  const unpaidTotal = safeDocs
    .filter((d) => d.status !== "Lunas")
    .reduce((sum, d) => sum + Math.max(0, d.total - d.paid), 0);

  const overdueTotal = safeDocs
    .filter((d) => d.status === "Jatuh Tempo")
    .reduce((sum, d) => sum + Math.max(0, d.total - d.paid), 0);

  const paidTotal = safeDocs.reduce((sum, d) => sum + d.paid, 0);

  const pendingApprovalCount = safeDocs.filter(
    (d) => d.status === "Butuh Persetujuan"
  ).length;

  const filtered = safeDocs.filter((d) => {
    // 1. Tab filter
    if (tab === "faktur" && !(d.type === "Faktur Penjualan" || d.type === "Proforma Invoice" || d.type === "Progress Invoice" || d.type === "Join Invoice")) return false;
    if (tab === "pesanan" && !(d.type === "Penawaran" || d.type === "Pesanan Penjualan" || d.type === "Surat Jalan")) return false;
    if (tab === "approval" && d.status !== "Butuh Persetujuan") return false;
    if (tab === "retur") return false;

    // 2. Status filter
    if (statusFilter !== "semua" && d.status !== statusFilter) return false;

    // 3. Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNum = d.number.toLowerCase().includes(q);
      const matchCust = d.customer.toLowerCase().includes(q);
      if (!matchNum && !matchCust) return false;
    }

    // 4. Date filter
    if (dateFilter === "bulan-ini") {
      if (!d.date.startsWith("2026-11")) return false;
    }

    return true;
  });

  const handleApprove = (id: string) => {
    if (!canApprove) {
      notify("Akses Ditolak: Hanya Finance Manager dan Owner yang berhak menyetujui faktur.");
      return;
    }
    const target = safeDocs.find((d) => d.id === id);
    setDocs((prev) =>
      prev.map((d) => (d.id === id ? { ...d, status: "Belum Dibayar" } : d))
    );
    if (target) {
      setAuditLogs([
        {
          time: "Baru saja",
          user: authorizedRecord?.name || "Carlos Susanto",
          action: `Persetujuan Faktur: ${target.number} (${target.customer}) senilai ${formatIDR(target.total)} disetujui`,
          module: "Penjualan",
        },
        ...auditLogs,
      ]);
    }
    notify("Faktur disetujui dan diterbitkan sebagai tagihan aktif.");
  };

  const handleReject = (id: string) => {
    if (!canApprove) {
      notify("Akses Ditolak: Hanya Finance Manager dan Owner yang berhak menolak faktur.");
      return;
    }
    const target = safeDocs.find((d) => d.id === id);
    const num = target?.number || id;
    confirmAction({
      title: "Tolak Faktur Penjualan",
      message: `Tolak faktur penjualan "${num}" (${target?.customer || ""})? Status faktur akan diubah menjadi 'Dibatalkan'.`,
      confirmText: "Tolak Faktur",
      cancelText: "Batal",
      isDanger: true,
      onConfirm: () => {
        setDocs((prev) =>
          prev.map((d) => (d.id === id ? { ...d, status: "Dibatalkan" as any } : d))
        );
        if (target) {
          setAuditLogs([
            {
              time: "Baru saja",
              user: authorizedRecord?.name || "Carlos Susanto",
              action: `Penolakan Faktur: ${target.number} (${target.customer}) senilai ${formatIDR(target.total)} ditolak.`,
              module: "Penjualan",
            },
            ...auditLogs,
          ]);
        }
        notify(`Faktur ${num} berhasil dibatalkan/ditolak.`);
      },
    });
  };

  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomer.trim() || newAmount <= 0) return;

    const dpp = taxInclusive
      ? Math.round(newAmount / (1 + ppnRate / 100))
      : newAmount;
    const ppn = Math.round((dpp * ppnRate) / 100);
    const withholding = Math.round(dpp * (withholdingPct / 100));
    const total = dpp + ppn - withholding;

    const created: SalesDoc = {
      id: `s-${Date.now()}`,
      number: `${newType === "Proforma Invoice" ? "PRO" : "INV"}-2026-${
        1100 + safeDocs.length + 1
      }`,
      type: newType,
      customer: newCustomer.trim(),
      date: invoiceDate || new Date().toISOString().split("T")[0],
      dueDate: invoiceDueDate || new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0],
      tag: "Proyek Utama",
      subtotal: dpp,
      ppn,
      withholding,
      total,
      paid: depositUsed,
      status: depositUsed >= total ? "Lunas" : depositUsed > 0 ? "Terbayar Sebagian" : "Belum Dibayar",
      paymentMethod: "Transfer Bank",
    };

    setDocs([created, ...safeDocs]);
    setAuditLogs([
      {
        time: "Baru saja",
        user: authorizedRecord?.name || "Carlos Susanto",
        action: `Faktur Baru Dibuat: ${created.number} (${created.customer}) senilai ${formatIDR(created.total)} tanggal ${created.date}`,
        module: "Penjualan",
      },
      ...auditLogs,
    ]);
    setCreateOpen(false);
    setNewCustomer("");
    setNewAmount(0);
    setDepositUsed(0);
    notify(`${created.number} berhasil dibuat (Tanggal: ${created.date}) dan tercatat di sistem.`);
  };

  const handleDeleteInvoice = (id: string, number: string) => {
    confirmAction({
      title: "Hapus Faktur Penjualan",
      message: `Hapus faktur penjualan "${number}"? Data yang dihapus tidak dapat dipulihkan.`,
      confirmText: "Hapus Faktur",
      cancelText: "Batal",
      isDanger: true,
      onConfirm: () => {
        setDocs((prev) => prev.filter((d) => d.id !== id));
        notify(`Faktur ${number} berhasil dihapus.`);
      },
    });
  };

  const handlePaymentConfirm = (data: PaymentConfirmData) => {
    if (!payModalDoc || data.amount <= 0) return;

    const actualPay = data.amount;
    const newPaid = data.newPaid;
    const nextStatus = data.nextStatus;
    const cleanedNote = data.note.trim();

    // Update Sales Doc in RTDB
    setDocs((prev) =>
      prev.map((d) =>
        d.id === payModalDoc.id
          ? {
              ...d,
              paid: newPaid,
              status: nextStatus,
              paymentNote: cleanedNote || d.paymentNote,
            }
          : d
      )
    );

    // If bank account selected, credit the bank account
    if (data.accountId) {
      setAccounts((prev) =>
        prev.map((a) =>
          a.id === data.accountId
            ? {
                ...a,
                balanceBank: a.balanceBank + actualPay,
                balanceBook: a.balanceBook + actualPay,
              }
            : a
        )
      );

      // Log bank mutation
      const newMut: BankMutation = {
        id: `mut-${Date.now()}`,
        date: new Date().toISOString().split("T")[0],
        description:
          nextStatus === "Lunas"
            ? cleanedNote
              ? `Pelunasan ${payModalDoc.number} dari ${payModalDoc.customer} (${cleanedNote})`
              : `Pelunasan ${payModalDoc.number} dari ${payModalDoc.customer}`
            : cleanedNote
            ? `Pembayaran Parsial ${payModalDoc.number} dari ${payModalDoc.customer} (${cleanedNote})`
            : `Pembayaran Parsial ${payModalDoc.number} dari ${payModalDoc.customer}`,
        amount: actualPay,
        direction: "CR",
        status: "Terekonsiliasi",
        matchedDoc: payModalDoc.number,
      };
      setMutations([newMut, ...safeMutations]);
    }

    // Log to Audit Trail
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
        user: authorizedRecord?.name || "Carlos Susanto",
        action: `Pembayaran ${payModalDoc.number} senilai ${formatIDR(actualPay)} [${nextStatus}]${cleanedNote ? ` - Catatan: "${cleanedNote}"` : ""}`,
        module: "Penjualan",
      },
      ...auditLogs,
    ]);

    setPayModalDoc(null);
    notify(
      `Pembayaran ${formatIDR(actualPay)} untuk ${payModalDoc.number} berhasil dibukukan (${nextStatus}).`
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Penjualan & Invoicing"
        description="Faktur penjualan, proforma, surat jalan, dan pencatatan pembayaran."
        actions={
          <>
            <SecondaryButton
              onClick={() =>
                setComingSoonModal(
                  "Integrasi WhatsApp & SMS Gateway untuk pengiriman reminder massal membutuhkan API Key Twilio / WhatsApp Business API."
                )
              }
            >
              <Lock className="h-3.5 w-3.5 text-amber-600" />
              <span>Reminder Massal API</span>
              <span className="rounded-md bg-amber-50 text-[10px] font-bold text-amber-700 px-1.5 py-0.5 border border-amber-200">
                Coming Soon
              </span>
            </SecondaryButton>

            <PrimaryButton onClick={() => setCreateOpen(true)}>
              <FilePlus2 className="h-4 w-4" />
              <span>Buat Penjualan Baru</span>
            </PrimaryButton>
          </>
        }
      />

      {/* Dynamic KPI Strip (100% Calculated from system) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Penjualan Belum Dibayar"
          value={formatIDR(unpaidTotal)}
          subtext={
            safeDocs.filter((d) => d.status !== "Lunas").length > 0
              ? `${safeDocs.filter((d) => d.status !== "Lunas").length} faktur aktif`
              : "Tidak ada piutang berjalan"
          }
          tone="sky"
        />
        <StatTile
          label="Penjualan Jatuh Tempo"
          value={formatIDR(overdueTotal)}
          subtext={
            overdueTotal > 0
              ? `${safeDocs.filter((d) => d.status === "Jatuh Tempo").length} faktur jatuh tempo`
              : "Tidak ada faktur lewat tempo"
          }
          tone="warning"
        />
        <StatTile
          label="Total Pelunasan Diterima"
          value={formatIDR(paidTotal)}
          subtext="Realisasi penerimaan dana"
          tone="positive"
        />
        <StatTile
          label="Menunggu Persetujuan"
          value={`${pendingApprovalCount} Dokumen`}
          subtext={
            pendingApprovalCount > 0 ? "Perlu approval" : "Semua faktur telah disetujui"
          }
          tone="neutral"
        />
      </div>

      <Tabs
        active={tab}
        onChange={setTab}
        items={[
          { id: "semua", label: "Semua Transaksi", count: safeDocs.length },
          { id: "faktur", label: "Faktur & Proforma" },
          { id: "pesanan", label: "Penawaran & Pesanan" },
          {
            id: "approval",
            label: "Butuh Persetujuan",
            count: pendingApprovalCount,
          },
          { id: "retur", label: "Kredit Memo & Retur" },
        ]}
      />

      {tab !== "retur" ? (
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
                  placeholder="Cari pelanggan atau nomor faktur..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-1.5 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
              >
                <option value="semua">Semua Status</option>
                <option value="Lunas">Lunas</option>
                <option value="Belum Dibayar">Belum Dibayar</option>
                <option value="Butuh Persetujuan">Butuh Persetujuan</option>
                <option value="Terbayar Sebagian">Terbayar Sebagian</option>
              </select>

              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
              >
                <option value="semua">Semua Waktu</option>
                <option value="bulan-ini">Bulan Ini (Nov 2026)</option>
              </select>

              {(searchQuery || statusFilter !== "semua" || dateFilter !== "semua") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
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
              <span>Log Aktivitas Penjualan</span>
            </SecondaryButton>
          </div>

          {filtered.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={FilePlus2}
                title="Belum ada transaksi penjualan"
                description="Buat faktur penjualan baru untuk mulai menagih pelanggan dan mencatat piutang di sistem."
                action={
                  <PrimaryButton onClick={() => setCreateOpen(true)}>
                    <Plus className="h-4 w-4" />
                    <span>Buat Penjualan Pertama</span>
                  </PrimaryButton>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">Nomor & Tipe</th>
                    <th className="px-6 py-3.5">Pelanggan</th>
                    <th className="px-6 py-3.5">Tanggal / Tempo</th>
                    <th className="px-6 py-3.5 text-right">Total Faktur</th>
                    <th className="px-6 py-3.5 text-right">Sisa Piutang</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((d) => (
                    <tr key={d.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-6 py-4">
                        <Link
                          href={`/dokumen?id=${encodeURIComponent(d.number)}`}
                          className="text-left group block"
                          title="Buka halaman dokumen & cetak"
                        >
                          <div className="num font-bold text-blue-600 group-hover:text-blue-800 group-hover:underline flex items-center gap-1">
                            <span>{d.number}</span>
                            <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                          <div className="text-[11px] text-slate-400">{d.type}</div>
                        </Link>
                      </td>
                      <td className="px-6 py-4 font-bold text-slate-900">
                        <div>{d.customer}</div>
                        <Link
                          href={`/dokumen?id=${encodeURIComponent(d.number)}`}
                          className="mt-1 flex items-center gap-1.5 text-[11px] font-normal text-slate-500 hover:text-blue-600 transition-colors text-left group"
                          title="Klik untuk membuka rincian dokumen lengkap"
                        >
                          <FileText className="h-3 w-3 text-slate-400 group-hover:text-blue-500 shrink-0" />
                          <span className="line-clamp-1 max-w-[200px] text-slate-600 group-hover:text-blue-600 group-hover:underline">
                            {d.paymentNote || d.tag || "Buka rincian dokumen..."}
                          </span>
                        </Link>
                      </td>
                      <td className="num px-6 py-4 text-xs text-slate-600">
                        <div>{d.date}</div>
                        <div className="text-slate-400">Tempo: {d.dueDate}</div>
                      </td>
                      <td className="num px-6 py-4 text-right font-bold text-slate-900">
                        {formatIDR(d.total)}
                      </td>
                      <td className="num px-6 py-4 text-right font-bold text-slate-900">
                        {formatIDR(Math.max(0, d.total - d.paid))}
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={d.status} />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {d.status === "Butuh Persetujuan" ? (
                            canApprove ? (
                              <div className="flex items-center gap-1.5">
                                <PrimaryButton
                                  className="px-3 py-1 text-xs bg-emerald-600 hover:bg-emerald-700"
                                  onClick={() => handleApprove(d.id)}
                                >
                                  <Check className="h-3 w-3" />
                                  <span>Setujui</span>
                                </PrimaryButton>
                                <button
                                  type="button"
                                  onClick={() => handleReject(d.id)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
                                  title="Tolak Faktur"
                                >
                                  <X className="h-3 w-3" />
                                  <span>Tolak</span>
                                </button>
                              </div>
                            ) : (
                              <span
                                title="Peran Anda tidak memiliki hak approval (Staff CUD tanpa approve - hanya Manager & Owner)"
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-400 cursor-not-allowed"
                              >
                                <Lock className="h-3 w-3" />
                                <span>Perlu Approval Manager</span>
                              </span>
                            )
                          ) : d.status !== "Lunas" ? (
                            <PrimaryButton
                              className="px-3 py-1 text-xs"
                              onClick={() => {
                                setPayModalDoc(d);
                              }}
                            >
                              <CreditCard className="h-3 w-3" />
                              <span>{d.paid > 0 ? "Lanjut Bayar" : "Terima Bayar"}</span>
                            </PrimaryButton>
                          ) : (
                            <Link
                              href={`/dokumen?id=${encodeURIComponent(d.number)}`}
                              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 hover:text-blue-600 transition-colors"
                              title="Buka & Cetak Dokumen"
                            >
                              <Printer className="h-3 w-3 text-slate-500" />
                              <span>Cetak</span>
                            </Link>
                          )}

                          <button
                            type="button"
                            onClick={() => handleDeleteInvoice(d.id, d.number)}
                            className="rounded-lg p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Hapus Faktur"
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
      ) : (
        /* Retur Tab */
        <Card>
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Kredit Memo & Retur Penjualan
              </h2>
              <p className="text-xs text-slate-400">
                Saldo kredit dari pengembalian barang atau kelebihan pembayaran
              </p>
            </div>
            <SecondaryButton
              onClick={() => {
                notify("Formulir penerbitan retur siap digunakan.");
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Buat Retur Baru</span>
            </SecondaryButton>
          </div>
          <div className="py-8">
            <EmptyState
              icon={RotateCcw}
              title="Tidak ada retur penjualan aktif"
              description="Retur barang dari pelanggan otomatis mengurangi piutang dan memperbarui stok gudang."
            />
          </div>
        </Card>
      )}

      {/* SlideDrawer: Buat Faktur Penjualan Baru */}
      <SlideDrawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Buat Dokumen Penjualan Baru"
        subtitle="Otomatis menghitung DPP, PPN 11%, dan tersimpan di sistem"
      >
        <form onSubmit={handleCreateInvoice} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700">
              Tipe Dokumen
            </label>
            <select
              value={newType}
              onChange={(e) =>
                setNewType(e.target.value as SalesDoc["type"])
              }
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            >
              <option value="Faktur Penjualan">Faktur Penjualan (Invoice)</option>
              <option value="Proforma Invoice">Proforma Invoice</option>
              <option value="Pesanan Penjualan">Pesanan Penjualan (SO)</option>
              <option value="Penawaran">Penawaran Harga (Quote)</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Nama Pelanggan *
            </label>
            <input
              type="text"
              value={newCustomer}
              onChange={(e) => setNewCustomer(e.target.value)}
              placeholder="Contoh: PT Sinar Mulia Perkasa"
              required
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          {/* Custom Tanggal Faktur & Jatuh Tempo */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-blue-100 bg-blue-50/50 p-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold text-slate-700">
                  Tanggal Faktur *
                </label>
                <span className="text-[9px] text-blue-600 font-semibold bg-blue-100 px-1.5 py-0.5 rounded">
                  Bisa Diatur
                </span>
              </div>
              <DatePicker
                value={invoiceDate}
                onChange={(d) => setInvoiceDate(d)}
                placeholder="Pilih tanggal faktur..."
                required
              />
              <span className="mt-1 block text-[10px] text-slate-500">Sesuaikan dengan nota fisik</span>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold text-slate-700">
                  Tanggal Jatuh Tempo *
                </label>
                <span className="text-[10px] text-slate-400">Net 30 Hari</span>
              </div>
              <DatePicker
                value={invoiceDueDate}
                onChange={(d) => setInvoiceDueDate(d)}
                placeholder="Pilih tanggal tempo..."
                required
              />
              <span className="mt-1 block text-[10px] text-slate-500">Batas akhir pembayaran</span>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Subtotal Nilai Penjualan (DPP) *
            </label>
            <input
              type="number"
              value={newAmount || ""}
              onChange={(e) => setNewAmount(Number(e.target.value))}
              placeholder="Contoh: 50000000"
              required
              min={1}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          {/* Parameter PPN Dinamis (Default 11%, Editable) */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                Tarif Pajak PPN (%)
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPpnRate(0)}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                    ppnRate === 0 ? "bg-blue-600 text-white" : "bg-white text-slate-600 border"
                  }`}
                >
                  0%
                </button>
                <button
                  type="button"
                  onClick={() => setPpnRate(11)}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                    ppnRate === 11 ? "bg-blue-600 text-white" : "bg-white text-slate-600 border"
                  }`}
                >
                  11% (Default)
                </button>
                <button
                  type="button"
                  onClick={() => setPpnRate(12)}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                    ppnRate === 12 ? "bg-blue-600 text-white" : "bg-white text-slate-600 border"
                  }`}
                >
                  12% (UU HPP)
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                max={100}
                value={ppnRate}
                onChange={(e) => setPpnRate(Number(e.target.value))}
                className="w-24 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-900"
              />
              <span className="text-xs text-slate-500">
                Nilai PPN: <b>{formatIDR(Math.round(((taxInclusive ? (newAmount || 0) / (1 + ppnRate / 100) : (newAmount || 0)) * ppnRate) / 100))}</b>
              </span>
            </div>

            <div className="flex items-center gap-2 pt-1 border-t border-slate-200/60">
              <input
                type="checkbox"
                id="taxInc"
                checked={taxInclusive}
                onChange={(e) => setTaxInclusive(e.target.checked)}
                className="rounded text-blue-600 focus:ring-blue-500"
              />
              <label htmlFor="taxInc" className="text-xs text-slate-600 cursor-pointer">
                Harga input sudah termasuk PPN (Tax Inclusive)
              </label>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Pemotongan PPh Pasal 23 / Lainnya (%)
            </label>
            <input
              type="number"
              value={withholdingPct || ""}
              onChange={(e) => setWithholdingPct(Number(e.target.value))}
              placeholder="0 (opsional)"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Uang Muka / Deposit Digunakan (IDR)
            </label>
            <input
              type="number"
              value={depositUsed || ""}
              onChange={(e) => setDepositUsed(Number(e.target.value))}
              placeholder="0"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          {/* Rincian Total Dinamis */}
          <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-3 space-y-1.5 text-xs">
            {(() => {
              const dpp = taxInclusive
                ? Math.round((newAmount || 0) / (1 + ppnRate / 100))
                : (newAmount || 0);
              const ppn = Math.round((dpp * ppnRate) / 100);
              const withholding = Math.round(dpp * (withholdingPct / 100));
              const grand = Math.max(0, dpp + ppn - withholding);
              return (
                <>
                  <div className="flex justify-between text-slate-600">
                    <span>DPP (Dasar Pengenaan Pajak):</span>
                    <span className="font-semibold text-slate-800">{formatIDR(dpp)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>PPN ({ppnRate}%):</span>
                    <span className="font-semibold text-blue-700">+{formatIDR(ppn)}</span>
                  </div>
                  {withholdingPct > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>PPh Dipotong ({withholdingPct}%):</span>
                      <span className="font-semibold text-amber-700">-{formatIDR(withholding)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-blue-200/60 pt-1.5 font-bold text-slate-900 text-sm">
                    <span>Total Tagihan:</span>
                    <span className="text-blue-600">{formatIDR(grand)}</span>
                  </div>
                </>
              );
            })()}
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
            <SecondaryButton onClick={() => setCreateOpen(false)}>
              Batal
            </SecondaryButton>
            <PrimaryButton type="submit">Terbitkan Faktur</PrimaryButton>
          </div>
        </form>
      </SlideDrawer>

      {/* Modal: Terima Pembayaran Faktur (Mendukung Parsial / DP / Pelunasan) */}
      {payModalDoc && (
        <PaymentModal
          open={Boolean(payModalDoc)}
          onClose={() => setPayModalDoc(null)}
          docNumber={payModalDoc.number}
          partyName={payModalDoc.customer}
          partyRole="Pelanggan"
          direction="in"
          total={payModalDoc.total}
          alreadyPaid={payModalDoc.paid || 0}
          bankAccounts={safeAccounts}
          initialNote={payModalDoc.paymentNote || ""}
          onConfirm={handlePaymentConfirm}
        />
      )}



      {/* Coming Soon Modal */}
      {comingSoonModal && (
        <Modal
          open={Boolean(comingSoonModal)}
          onClose={() => setComingSoonModal(null)}
          title="Fitur API Eksternal"
          subtitle="Status Integrasi Pihak Ketiga"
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
      {/* SlideDrawer: Log Aktivitas Modul Penjualan */}
      <SlideDrawer
        open={logDrawerOpen}
        onClose={() => setLogDrawerOpen(false)}
        title="Riwayat Log Aktivitas Penjualan"
        subtitle="Jejak audit seluruh pembuatan faktur, persetujuan, dan transaksi di modul penjualan"
      >
        <div className="space-y-3">
          {auditLogs.filter((l) => l.module === "Penjualan").length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              Belum ada riwayat aktivitas yang tercatat untuk modul penjualan.
            </div>
          ) : (
            auditLogs
              .filter((l) => l.module === "Penjualan")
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
