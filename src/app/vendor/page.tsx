"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Building2,
  Plus,
  Search,
  Filter,
  Phone,
  Mail,
  MapPin,
  CreditCard,
  Edit3,
  Trash2,
  Eye,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Save,
  Check,
  RotateCcw,
  Sparkles,
  Layers,
  Tag,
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
import { VENDORS, VendorItem, AuditLogItem } from "@/data/mock-data";
import { useAppContext } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { useRtdbState } from "@/lib/useRtdbState";

function VendorContent() {
  const searchParams = useSearchParams();
  const { notify, confirmAction } = useAppContext();
  const { authorizedRecord } = useAuth();
  const [tab, setTab] = useState<"list" | "add">("list");

  // Read URL query parameter "?new=1" to automatically open add form
  useEffect(() => {
    if (searchParams.get("new") === "1") {
      setTab("add");
    }
  }, [searchParams]);

  // Real-time Firebase RTDB State
  const [vendors, setVendors] = useRtdbState<VendorItem[]>("vendors", VENDORS);
  const [auditLogs, setAuditLogs] = useRtdbState<AuditLogItem[]>("audit_logs", []);
  const safeVendors = Array.isArray(vendors) ? vendors : [];

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("semua");
  const [statusFilter, setStatusFilter] = useState("semua");

  // Drawers & Modals
  const [selectedVendorDetail, setSelectedVendorDetail] = useState<VendorItem | null>(null);
  const [editingVendor, setEditingVendor] = useState<VendorItem | null>(null);

  // Form states for creating new vendor (CUD: Create)
  const [vndName, setVndName] = useState("");
  const [vndCode, setVndCode] = useState("");
  const [vndCategory, setVndCategory] = useState("Bahan Baku Plastik");
  const [vndPhone, setVndPhone] = useState("");
  const [vndEmail, setVndEmail] = useState("");
  const [vndAddress, setVndAddress] = useState("");
  const [vndCity, setVndCity] = useState("Jakarta");
  const [vndNpwp, setVndNpwp] = useState("");
  const [vndBankName, setVndBankName] = useState("BCA");
  const [vndBankAccount, setVndBankAccount] = useState("");
  const [vndBankHolder, setVndBankHolder] = useState("");
  const [vndPaymentTerm, setVndPaymentTerm] = useState("Net 30");
  const [vndIsPkp, setVndIsPkp] = useState(true);
  const [vndDefaultPpn, setVndDefaultPpn] = useState(11);
  const [vndNotes, setVndNotes] = useState("");

  // Edit form states (CUD: Update)
  const [editVndName, setEditVndName] = useState("");
  const [editVndCode, setEditVndCode] = useState("");
  const [editVndCategory, setEditVndCategory] = useState("Bahan Baku Plastik");
  const [editVndPhone, setEditVndPhone] = useState("");
  const [editVndEmail, setEditVndEmail] = useState("");
  const [editVndAddress, setEditVndAddress] = useState("");
  const [editVndNpwp, setEditVndNpwp] = useState("");
  const [editVndBankName, setEditVndBankName] = useState("");
  const [editVndBankAccount, setEditVndBankAccount] = useState("");
  const [editVndBankHolder, setEditVndBankHolder] = useState("");
  const [editVndPaymentTerm, setEditVndPaymentTerm] = useState("Net 30");
  const [editVndIsPkp, setEditVndIsPkp] = useState(true);
  const [editVndDefaultPpn, setEditVndDefaultPpn] = useState(11);

  // Filtered vendors list
  const filteredVendors = safeVendors.filter((v) => {
    const q = searchQuery.toLowerCase().trim();
    const matchQuery =
      !q ||
      v.name.toLowerCase().includes(q) ||
      v.code.toLowerCase().includes(q) ||
      (v.phone && v.phone.toLowerCase().includes(q)) ||
      (v.email && v.email.toLowerCase().includes(q)) ||
      (v.bankName && v.bankName.toLowerCase().includes(q));

    const matchCat = categoryFilter === "semua" || v.category === categoryFilter;
    const matchStatus = statusFilter === "semua" || v.status === statusFilter;

    return matchQuery && matchCat && matchStatus;
  });

  // Handler: Create new vendor
  const handleSaveVendor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vndName.trim()) return;

    const newVnd: VendorItem = {
      id: `vnd-${Date.now()}`,
      code: vndCode.trim() || `VND-${String(safeVendors.length + 1).padStart(3, "0")}`,
      name: vndName.trim(),
      category: vndCategory,
      phone: vndPhone.trim() || undefined,
      email: vndEmail.trim() || undefined,
      address: vndAddress.trim() ? `${vndAddress.trim()}, ${vndCity}` : undefined,
      npwp: vndNpwp.trim() || undefined,
      bankName: vndBankName.trim() || undefined,
      bankAccount: vndBankAccount.trim() || undefined,
      bankHolder: vndBankHolder.trim() || vndName.trim(),
      paymentTerm: vndPaymentTerm,
      status: "Aktif",
      isPkp: vndIsPkp,
      defaultPpn: vndDefaultPpn,
      notes: vndNotes.trim() || undefined,
    };

    setVendors([newVnd, ...safeVendors]);

    // Audit log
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
        action: `TAMBAH VENDOR BARU: Registrasi rekanan ${newVnd.name} (${newVnd.code}) kategori ${newVnd.category}`,
        module: "Vendor & Pemasok",
      },
      ...auditLogs,
    ]);

    // Reset form
    setVndName("");
    setVndCode("");
    setVndPhone("");
    setVndEmail("");
    setVndAddress("");
    setVndNpwp("");
    setVndBankAccount("");
    setVndBankHolder("");
    setVndNotes("");
    setTab("list");
    notify(`Vendor ${newVnd.name} (${newVnd.code}) berhasil didaftarkan.`);
  };

  // Handler: Open edit modal
  const handleOpenEditVendor = (v: VendorItem) => {
    setEditingVendor(v);
    setEditVndName(v.name || "");
    setEditVndCode(v.code || "");
    setEditVndCategory(v.category || "Bahan Baku Plastik");
    setEditVndPhone(v.phone || "");
    setEditVndEmail(v.email || "");
    setEditVndAddress(v.address || "");
    setEditVndNpwp(v.npwp || "");
    setEditVndBankName(v.bankName || "");
    setEditVndBankAccount(v.bankAccount || "");
    setEditVndBankHolder(v.bankHolder || "");
    setEditVndPaymentTerm(v.paymentTerm || "Net 30");
    setEditVndIsPkp(v.isPkp ?? true);
    setEditVndDefaultPpn(v.defaultPpn ?? 11);
  };

  // Handler: Save edit
  const handleUpdateVendor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVendor || !editVndName.trim()) return;

    const updated: VendorItem = {
      ...editingVendor,
      name: editVndName.trim(),
      code: editVndCode.trim() || editingVendor.code,
      category: editVndCategory,
      phone: editVndPhone.trim() || undefined,
      email: editVndEmail.trim() || undefined,
      address: editVndAddress.trim() || undefined,
      npwp: editVndNpwp.trim() || undefined,
      bankName: editVndBankName.trim() || undefined,
      bankAccount: editVndBankAccount.trim() || undefined,
      bankHolder: editVndBankHolder.trim() || undefined,
      paymentTerm: editVndPaymentTerm,
      isPkp: editVndIsPkp,
      defaultPpn: editVndDefaultPpn,
    };

    setVendors((prev) => prev.map((v) => (v.id === editingVendor.id ? updated : v)));

    // Update detail drawer view if open
    if (selectedVendorDetail?.id === editingVendor.id) {
      setSelectedVendorDetail(updated);
    }

    setEditingVendor(null);
    notify(`Perubahan data vendor ${updated.name} berhasil disimpan.`);
  };

  // Handler: Toggle active status
  const handleToggleVendorStatus = (id: string) => {
    const target = safeVendors.find((v) => v.id === id);
    const nextStatus = target?.status === "Aktif" ? "Nonaktif" : "Aktif";
    setVendors((prev) =>
      prev.map((v) => (v.id === id ? { ...v, status: nextStatus } : v))
    );
    notify(`Status vendor ${target?.name} diubah menjadi ${nextStatus}.`);
  };

  // Handler: Delete vendor
  const handleDeleteVendor = (id: string, name: string) => {
    confirmAction({
      title: "Hapus Vendor",
      message: `Yakin ingin menghapus vendor "${name}" dari sistem? Data master vendor akan dihapus.`,
      confirmText: "Hapus Vendor",
      cancelText: "Batal",
      isDanger: true,
      onConfirm: () => {
        setVendors((prev) => prev.filter((v) => v.id !== id));
        if (selectedVendorDetail?.id === id) {
          setSelectedVendorDetail(null);
        }
        notify(`Vendor "${name}" berhasil dihapus dari direktori.`);
      },
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vendor & Pemasok"
        description="Direktori rekanan pemasok bahan baku resin plastik, kemasan, sparepart mesin, utilitas, dan pendaftaran vendor baru."
        actions={
          tab === "list" ? (
            <PrimaryButton onClick={() => setTab("add")}>
              <Plus className="h-4 w-4" />
              <span>+ Daftarkan Vendor Baru</span>
            </PrimaryButton>
          ) : (
            <SecondaryButton onClick={() => setTab("list")}>
              <ArrowLeft className="h-4 w-4" />
              <span>Kembali ke Daftar Vendor</span>
            </SecondaryButton>
          )
        }
      />

      {/* Navigation Tabs */}
      <Tabs
        active={tab}
        onChange={(val) => setTab(val as "list" | "add")}
        items={[
          { id: "list", label: "Daftar & Direktori Vendor", count: safeVendors.length },
          { id: "add", label: "+ Tambah Vendor Baru" },
        ]}
      />

      {/* TAB 1: LIST MANAGEMENT VENDOR */}
      {tab === "list" && (
        <Card padding={false}>
          {/* Header & Filter Toolbar */}
          <div className="border-b border-slate-100 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-blue-600" />
                  <span>Direktori Master Data Vendor & Pemasok</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pusat manajemen rekanan pengadaan bahan baku resin plastik, kemasan, mesin, dan jasa operasional pabrik.
                </p>
              </div>
              <PrimaryButton onClick={() => setTab("add")}>
                <Plus className="h-4 w-4" />
                <span>+ Daftarkan Vendor Baru</span>
              </PrimaryButton>
            </div>

            {/* Vendor Stats Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <div className="text-[11px] font-semibold text-slate-500">Total Rekanan</div>
                <div className="text-lg font-bold text-slate-900 mt-0.5">{safeVendors.length}</div>
              </div>
              <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-3">
                <div className="text-[11px] font-semibold text-blue-700">Bahan Baku Resin</div>
                <div className="text-lg font-bold text-blue-900 mt-0.5">
                  {safeVendors.filter((v) => v.category === "Bahan Baku Plastik").length}
                </div>
              </div>
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3">
                <div className="text-[11px] font-semibold text-emerald-700">Vendor Aktif</div>
                <div className="text-lg font-bold text-emerald-900 mt-0.5">
                  {safeVendors.filter((v) => v.status === "Aktif").length}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="text-[11px] font-semibold text-slate-500">Nonaktif / Pending</div>
                <div className="text-lg font-bold text-slate-600 mt-0.5">
                  {safeVendors.filter((v) => v.status === "Nonaktif").length}
                </div>
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <div className="relative flex-1 min-w-[200px] max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama vendor, kode, telepon, bank..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-4 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <Filter className="h-3.5 w-3.5 text-slate-400" />
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
                >
                  <option value="semua">Semua Kategori</option>
                  <option value="Bahan Baku Plastik">Bahan Baku Plastik</option>
                  <option value="Kemasan & Packaging">Kemasan & Packaging</option>
                  <option value="Sparepart & Mesin">Sparepart & Mesin</option>
                  <option value="Logistik & Ekspedisi">Logistik & Ekspedisi</option>
                  <option value="Utilitas & Listrik">Utilitas & Listrik</option>
                  <option value="Jasa & Konsultan">Jasa & Konsultan</option>
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
                >
                  <option value="semua">Semua Status</option>
                  <option value="Aktif">Aktif</option>
                  <option value="Nonaktif">Nonaktif</option>
                </select>
              </div>
            </div>
          </div>

          {/* Vendors Table */}
          {filteredVendors.length === 0 ? (
            <div className="py-12">
              <EmptyState
                icon={Building2}
                title="Tidak Ada Vendor yang Sesuai"
                description="Coba ubah kata kunci pencarian atau filter kategori vendor Anda."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Vendor / Perusahaan</th>
                    <th className="py-3 px-4">Kategori & Kontak</th>
                    <th className="py-3 px-4">NPWP & Termin</th>
                    <th className="py-3 px-4">Rekening Pembayaran</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredVendors.map((v) => (
                    <tr key={v.id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                          {v.name}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                            {v.code}
                          </span>
                          {v.isPkp && (
                            <span className="text-[9px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-1 rounded">
                              PKP
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-800">
                          {v.category || "Bahan Baku Plastik"}
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500">
                          {v.phone && (
                            <span className="flex items-center gap-1">
                              <Phone className="h-3 w-3 text-slate-400" />
                              {v.phone}
                            </span>
                          )}
                          {v.email && (
                            <span className="flex items-center gap-1">
                              <Mail className="h-3 w-3 text-slate-400" />
                              {v.email}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-mono text-slate-700 text-[11px]">
                          {v.npwp || "-"}
                        </div>
                        <div className="text-[11px] font-semibold text-slate-500 mt-0.5">
                          Termin: <span className="text-slate-800">{v.paymentTerm || "Net 30"}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                          <CreditCard className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                          <span>{v.bankName || "BCA"}</span>
                          <span className="font-mono text-slate-600">{v.bankAccount || "-"}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[160px]">
                          a.n. {v.bankHolder || v.name}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <StatusBadge status={v.status} />
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Detail Button */}
                          <button
                            type="button"
                            onClick={() => setSelectedVendorDetail(v)}
                            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors shadow-2xs"
                            title="Lihat Detail Vendor"
                          >
                            <Eye className="h-3.5 w-3.5 text-slate-400" />
                            <span>Rincian</span>
                          </button>

                          {/* Edit Button (CUD: Update) */}
                          <button
                            type="button"
                            onClick={() => handleOpenEditVendor(v)}
                            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-50 hover:border-amber-300 transition-colors shadow-2xs"
                            title="Edit Data Vendor"
                          >
                            <Edit3 className="h-3.5 w-3.5 text-amber-600" />
                            <span>Edit</span>
                          </button>

                          {/* Toggle Status Button */}
                          <button
                            type="button"
                            onClick={() => handleToggleVendorStatus(v.id)}
                            className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors shadow-2xs ${
                              v.status === "Aktif"
                                ? "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                                : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            }`}
                            title="Ubah Status Aktif/Nonaktif"
                          >
                            {v.status === "Aktif" ? "Nonaktifkan" : "Aktifkan"}
                          </button>

                          {/* Delete Button (CUD: Delete) */}
                          <button
                            type="button"
                            onClick={() => handleDeleteVendor(v.id, v.name)}
                            className="rounded-lg border border-slate-200 p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-300 transition-colors shadow-2xs"
                            title="Hapus Vendor"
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

      {/* TAB 2: TAMBAH VENDOR BARU (FORM CUD: CREATE) */}
      {tab === "add" && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 mb-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setTab("list")}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors shadow-2xs"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Kembali ke Daftar Vendor</span>
              </button>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Formulir Pendaftaran Rekanan Vendor Baru
                </h2>
                <p className="text-xs text-slate-500">
                  Lengkapi data legalitas, kontak, dan rekening bank vendor untuk penerbitan PO & faktur pembelian Asia Plastik.
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveVendor} className="space-y-6 max-w-4xl">
            {/* Bagian 1: Identitas & Legalitas */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 border-b border-slate-200/80 pb-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white text-[10px]">1</span>
                <span>Identitas & Legalitas Perusahaan Vendor</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Vendor / PT / CV *
                  </label>
                  <input
                    type="text"
                    required
                    value={vndName}
                    onChange={(e) => setVndName(e.target.value)}
                    placeholder="Contoh: PT Chandra Asri Petrochemical Tbk"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kode Vendor
                  </label>
                  <input
                    type="text"
                    value={vndCode}
                    onChange={(e) => setVndCode(e.target.value)}
                    placeholder={`Otomatis: VND-${String(safeVendors.length + 1).padStart(3, "0")}`}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">Biarkan kosong untuk penomoran otomatis</span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kategori Pengadaan *
                  </label>
                  <select
                    value={vndCategory}
                    onChange={(e) => setVndCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="Bahan Baku Plastik">Bahan Baku Plastik (Resin HDPE, PP, LDPE)</option>
                    <option value="Kemasan & Packaging">Kemasan & Packaging (Karung, Dus, Label)</option>
                    <option value="Sparepart & Mesin">Sparepart & Mesin (Mata Pisau, Heater, Bearing)</option>
                    <option value="Logistik & Ekspedisi">Logistik & Ekspedisi (Truk Kontainer, Fuso)</option>
                    <option value="Utilitas & Listrik">Utilitas & Listrik (PLN, Solar Genset, Air)</option>
                    <option value="Jasa & Konsultan">Jasa & Konsultan (Maintenance, IT, Legal)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    NPWP Perusahaan Vendor
                  </label>
                  <input
                    type="text"
                    value={vndNpwp}
                    onChange={(e) => setVndNpwp(e.target.value)}
                    placeholder="01.234.567.8-012.000"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Bagian 2: Kontak & Domisili */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 border-b border-slate-200/80 pb-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white text-[10px]">2</span>
                <span>Kontak Person & Alamat Operasional</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    No. Telepon / WhatsApp Operasional *
                  </label>
                  <input
                    type="text"
                    required
                    value={vndPhone}
                    onChange={(e) => setVndPhone(e.target.value)}
                    placeholder="Contoh: 021-5558901 / 0812-3456-7890"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Finance / Sales Vendor
                  </label>
                  <input
                    type="email"
                    value={vndEmail}
                    onChange={(e) => setVndEmail(e.target.value)}
                    placeholder="billing@vendor.co.id"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Alamat Lengkap Kantor / Pabrik Vendor
                  </label>
                  <textarea
                    rows={2}
                    value={vndAddress}
                    onChange={(e) => setVndAddress(e.target.value)}
                    placeholder="Jl. Industri Raya Blok B-4, Kawasan Industri Cikarang..."
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Bagian 3: Pembayaran & Rekening Bank */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 border-b border-slate-200/80 pb-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white text-[10px]">3</span>
                <span>Rekening Bank & Ketentuan Pembayaran</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Bank *
                  </label>
                  <input
                    type="text"
                    required
                    value={vndBankName}
                    onChange={(e) => setVndBankName(e.target.value)}
                    placeholder="BCA / Mandiri / BNI / BRI"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nomor Rekening Bank *
                  </label>
                  <input
                    type="text"
                    required
                    value={vndBankAccount}
                    onChange={(e) => setVndBankAccount(e.target.value)}
                    placeholder="Contoh: 8830-192-881"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Pemilik Rekening
                  </label>
                  <input
                    type="text"
                    value={vndBankHolder}
                    onChange={(e) => setVndBankHolder(e.target.value)}
                    placeholder="Nama pada buku rekening"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Termin Pembayaran (Term of Payment)
                  </label>
                  <select
                    value={vndPaymentTerm}
                    onChange={(e) => setVndPaymentTerm(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="Cash Before Delivery (CBD)">Cash Before Delivery (CBD)</option>
                    <option value="Cash on Delivery (COD)">Cash on Delivery (COD)</option>
                    <option value="Net 7">Net 7 Hari</option>
                    <option value="Net 14">Net 14 Hari</option>
                    <option value="Net 30">Net 30 Hari</option>
                    <option value="Net 45">Net 45 Hari</option>
                    <option value="Net 60">Net 60 Hari</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Bagian 4: Ketentuan Pajak & Catatan */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 border-b border-slate-200/80 pb-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white text-[10px]">4</span>
                <span>Ketentuan Pajak & Catatan Rekanan</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center gap-3 pt-2">
                  <input
                    type="checkbox"
                    id="isPkp"
                    checked={vndIsPkp}
                    onChange={(e) => setVndIsPkp(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="isPkp" className="text-xs font-semibold text-slate-700 cursor-pointer">
                    Perusahaan Kena Pajak (PKP) - Menerbitkan Faktur Pajak PPN
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Catatan Tambahan
                  </label>
                  <input
                    type="text"
                    value={vndNotes}
                    onChange={(e) => setVndNotes(e.target.value)}
                    placeholder="Contoh: Diskon volume 2%, Lead time pengiriman 3 hari kerja"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Tombol Simpan Form */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <SecondaryButton type="button" onClick={() => setTab("list")}>
                Batal
              </SecondaryButton>
              <PrimaryButton type="submit">
                <Save className="h-4 w-4" />
                <span>Simpan Vendor Baru ke Database</span>
              </PrimaryButton>
            </div>
          </form>
        </Card>
      )}

      {/* DRAWER: RINCIAN DETAIL VENDOR */}
      {selectedVendorDetail && (
        <SlideDrawer
          open={Boolean(selectedVendorDetail)}
          onClose={() => setSelectedVendorDetail(null)}
          title={`Profil Vendor: ${selectedVendorDetail.name}`}
          subtitle={`Kode: ${selectedVendorDetail.code} • Status: ${selectedVendorDetail.status}`}
        >
          <div className="space-y-5 text-xs">
            {/* Header Identity Banner */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-blue-700 bg-blue-100/60 px-2 py-0.5 rounded-md">
                  {selectedVendorDetail.code}
                </span>
                <StatusBadge status={selectedVendorDetail.status} />
              </div>
              <h3 className="text-base font-bold text-slate-900">{selectedVendorDetail.name}</h3>
              <p className="text-xs text-slate-500">{selectedVendorDetail.category}</p>
            </div>

            {/* Legalitas & Pajak */}
            <div className="rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="font-bold text-slate-900 text-xs border-b pb-2">Informasi Legalitas & Pajak</div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="text-[11px] text-slate-400">NPWP Perusahaan</div>
                  <div className="font-mono font-semibold text-slate-800 mt-0.5">{selectedVendorDetail.npwp || "-"}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Status PKP</div>
                  <div className="font-semibold text-slate-800 mt-0.5">{selectedVendorDetail.isPkp ? "PKP (PPN 11%)" : "Non-PKP"}</div>
                </div>
              </div>
            </div>

            {/* Kontak & Alamat */}
            <div className="rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="font-bold text-slate-900 text-xs border-b pb-2">Kontak Person & Alamat</div>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-slate-400" />
                  <span className="text-slate-800">{selectedVendorDetail.phone || "-"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-slate-400" />
                  <span className="text-slate-800">{selectedVendorDetail.email || "-"}</span>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                  <span className="text-slate-800">{selectedVendorDetail.address || "-"}</span>
                </div>
              </div>
            </div>

            {/* Rekening Pembayaran */}
            <div className="rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="font-bold text-slate-900 text-xs border-b pb-2">Rekening Pembayaran Bank</div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="text-[11px] text-slate-400">Nama Bank</div>
                  <div className="font-bold text-slate-800 mt-0.5">{selectedVendorDetail.bankName || "BCA"}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Nomor Rekening</div>
                  <div className="font-mono font-bold text-slate-900 mt-0.5">{selectedVendorDetail.bankAccount || "-"}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-[11px] text-slate-400">Atas Nama</div>
                  <div className="font-semibold text-slate-800 mt-0.5">{selectedVendorDetail.bankHolder || selectedVendorDetail.name}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-[11px] text-slate-400">Ketentuan Pembayaran</div>
                  <div className="font-semibold text-blue-600 mt-0.5">{selectedVendorDetail.paymentTerm || "Net 30"}</div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-2 flex justify-end gap-2">
              <SecondaryButton
                onClick={() => {
                  const target = selectedVendorDetail;
                  setSelectedVendorDetail(null);
                  handleOpenEditVendor(target);
                }}
              >
                <Edit3 className="h-3.5 w-3.5 text-amber-600" />
                <span>Edit Vendor</span>
              </SecondaryButton>
              <Link href={`/pembelian?vendor=${encodeURIComponent(selectedVendorDetail.name)}`}>
                <PrimaryButton>
                  <span>Buat PO untuk Vendor Ini</span>
                </PrimaryButton>
              </Link>
            </div>
          </div>
        </SlideDrawer>
      )}

      {/* MODAL: EDIT DATA VENDOR */}
      {editingVendor && (
        <Modal
          open={Boolean(editingVendor)}
          onClose={() => setEditingVendor(null)}
          title={`Edit Master Vendor - ${editingVendor.name}`}
          subtitle={`Kode: ${editingVendor.code}`}
        >
          <form onSubmit={handleUpdateVendor} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Nama Vendor / Perusahaan *</label>
                <input
                  type="text"
                  required
                  value={editVndName}
                  onChange={(e) => setEditVndName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Kode Vendor</label>
                <input
                  type="text"
                  value={editVndCode}
                  onChange={(e) => setEditVndCode(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Kategori Pengadaan</label>
                <select
                  value={editVndCategory}
                  onChange={(e) => setEditVndCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                >
                  <option value="Bahan Baku Plastik">Bahan Baku Plastik</option>
                  <option value="Kemasan & Packaging">Kemasan & Packaging</option>
                  <option value="Sparepart & Mesin">Sparepart & Mesin</option>
                  <option value="Logistik & Ekspedisi">Logistik & Ekspedisi</option>
                  <option value="Utilitas & Listrik">Utilitas & Listrik</option>
                  <option value="Jasa & Konsultan">Jasa & Konsultan</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Termin Pembayaran</label>
                <select
                  value={editVndPaymentTerm}
                  onChange={(e) => setEditVndPaymentTerm(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                >
                  <option value="Cash Before Delivery (CBD)">Cash Before Delivery (CBD)</option>
                  <option value="Cash on Delivery (COD)">Cash on Delivery (COD)</option>
                  <option value="Net 7">Net 7 Hari</option>
                  <option value="Net 14">Net 14 Hari</option>
                  <option value="Net 30">Net 30 Hari</option>
                  <option value="Net 45">Net 45 Hari</option>
                  <option value="Net 60">Net 60 Hari</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Telepon / WhatsApp</label>
                <input
                  type="text"
                  value={editVndPhone}
                  onChange={(e) => setEditVndPhone(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Email Vendor</label>
                <input
                  type="email"
                  value={editVndEmail}
                  onChange={(e) => setEditVndEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">NPWP</label>
                <input
                  type="text"
                  value={editVndNpwp}
                  onChange={(e) => setEditVndNpwp(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Nama Bank</label>
                <input
                  type="text"
                  value={editVndBankName}
                  onChange={(e) => setEditVndBankName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Nomor Rekening</label>
                <input
                  type="text"
                  value={editVndBankAccount}
                  onChange={(e) => setEditVndBankAccount(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Atas Nama Rekening</label>
                <input
                  type="text"
                  value={editVndBankHolder}
                  onChange={(e) => setEditVndBankHolder(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="col-span-2">
                <label className="text-xs font-semibold text-slate-700">Alamat Perusahaan</label>
                <input
                  type="text"
                  value={editVndAddress}
                  onChange={(e) => setEditVndAddress(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <SecondaryButton type="button" onClick={() => setEditingVendor(null)}>
                Batal
              </SecondaryButton>
              <PrimaryButton type="submit">
                Simpan Perubahan
              </PrimaryButton>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

export default function VendorManagementPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full space-y-6 animate-pulse p-4">
          <div className="h-8 w-48 rounded-lg bg-slate-200" />
          <div className="h-24 w-full rounded-2xl bg-slate-100" />
          <div className="h-64 w-full rounded-2xl bg-white border border-slate-100" />
        </div>
      }
    >
      <VendorContent />
    </Suspense>
  );
}
