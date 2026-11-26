"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  Truck,
  Package,
  Search,
  RefreshCw,
  Plus,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  X,
  FileText,
  Building2,
  Calendar,
  ExternalLink,
  ChevronRight,
  Filter,
} from "lucide-react";
import {
  Card,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  Modal,
  DatePicker,
} from "@/components/ui/Primitives";
import { formatIDR } from "@/lib/format";
import { useAppContext } from "@/components/AppShell";
import { useRtdbState } from "@/lib/useRtdbState";
import { SALES_DOCS, PURCHASE_DOCS, SalesDoc, PurchaseDoc } from "@/data/mock-data";
import DocumentDetailModal, { DocumentDetailData } from "@/components/DocumentDetailModal";

export type FulfillmentStatus =
  | "Pesanan Baru"
  | "Sedang Diproses"
  | "Sedang Dikirim"
  | "Selesai"
  | "Dibatalkan";

export interface FulfillmentItem {
  id: string;
  orderNumber: string;
  partyName: string;
  type: "Penjualan" | "Pembelian";
  date: string;
  eta: string;
  courier?: string;
  trackingNumber?: string;
  total: number;
  status: FulfillmentStatus;
  itemsDescription: string;
  warehouse: string;
}

const DEFAULT_FULFILLMENTS: FulfillmentItem[] = [
  {
    id: "ful-001",
    orderNumber: "DO-2026-001",
    partyName: "PT Yoewono Plastik Sejahtera",
    type: "Penjualan",
    date: "2026-11-13",
    eta: "2026-11-15",
    courier: "Armada Truk Internal Asia Plastik (B 9821 T)",
    total: 83250000,
    status: "Sedang Dikirim",
    itemsDescription: "500 Roll Kantong Plastik Roll HDPE 40x60",
    warehouse: "Gudang Cikarang",
  },
  {
    id: "ful-002",
    orderNumber: "DO-2026-002",
    partyName: "CV Makmur Perkasa Plastindo",
    type: "Penjualan",
    date: "2026-11-14",
    eta: "2026-11-16",
    courier: "Dakota Cargo Express",
    trackingNumber: "DKT-99210-JKT",
    total: 138750000,
    status: "Sedang Diproses",
    itemsDescription: "1.000 Roll Plastik Lembaran PP 0.05mm",
    warehouse: "Gudang Surabaya",
  },
  {
    id: "ful-003",
    orderNumber: "PO-RECV-001",
    partyName: "PT Chandra Asri Petrochemical Tbk",
    type: "Pembelian",
    date: "2026-11-12",
    eta: "2026-11-14",
    courier: "Logistik Tangki Pertamina",
    total: 249750000,
    status: "Pesanan Baru",
    itemsDescription: "15 Ton Biji Plastik HDPE Virgin Granules",
    warehouse: "Gudang Cikarang",
  },
  {
    id: "ful-004",
    orderNumber: "DO-2026-003",
    partyName: "PT Surya Mas Packindo",
    type: "Penjualan",
    date: "2026-11-10",
    eta: "2026-11-11",
    courier: "Armada Truk Internal",
    total: 45000000,
    status: "Selesai",
    itemsDescription: "300 Roll Plastik Cor LDPE Rekondisi",
    warehouse: "Gudang Bandung",
  },
];

const KANBAN_COLUMNS: Array<{ status: FulfillmentStatus; label: string; tone: string }> = [
  { status: "Pesanan Baru", label: "Pesanan baru", tone: "bg-blue-50 text-blue-700 border-blue-200" },
  { status: "Sedang Diproses", label: "Sedang diproses", tone: "bg-amber-50 text-amber-700 border-amber-200" },
  { status: "Sedang Dikirim", label: "Sedang dikirim", tone: "bg-purple-50 text-purple-700 border-purple-200" },
  { status: "Selesai", label: "Selesai", tone: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { status: "Dibatalkan", label: "Dibatalkan", tone: "bg-slate-50 text-slate-600 border-slate-200" },
];

export default function PemenuhanPage() {
  const { notify } = useAppContext();
  const [tabType, setTabType] = useState<"Penjualan" | "Pembelian">("Penjualan");
  const [timeFilter, setTimeFilter] = useState("7 hari terakhir");
  const [searchQuery, setSearchQuery] = useState("");
  const [fulfillments, setFulfillments] = useRtdbState<FulfillmentItem[]>(
    "fulfillments",
    DEFAULT_FULFILLMENTS
  );

  // Modal Detail Focus
  const [selectedDocDetail, setSelectedDocDetail] = useState<DocumentDetailData | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Modal Tambah Pemenuhan Baru
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newOrderNumber, setNewOrderNumber] = useState("");
  const [newParty, setNewParty] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newTotal, setNewTotal] = useState<number>(0);
  const [newCourier, setNewCourier] = useState("Armada Truk Internal");
  const [newWarehouse, setNewWarehouse] = useState("Gudang Cikarang");
  const [newEta, setNewEta] = useState("2026-11-18");

  const safeFulfillments = Array.isArray(fulfillments) ? fulfillments : DEFAULT_FULFILLMENTS;

  const filteredItems = useMemo(() => {
    return safeFulfillments.filter((item) => {
      if (item.type !== tabType) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNum = item.orderNumber.toLowerCase().includes(q);
        const matchParty = item.partyName.toLowerCase().includes(q);
        const matchDesc = item.itemsDescription.toLowerCase().includes(q);
        if (!matchNum && !matchParty && !matchDesc) return false;
      }
      return true;
    });
  }, [safeFulfillments, tabType, searchQuery]);

  const handleNextStatus = (id: string) => {
    const order: FulfillmentStatus[] = [
      "Pesanan Baru",
      "Sedang Diproses",
      "Sedang Dikirim",
      "Selesai",
    ];
    setFulfillments((prev) =>
      (prev || DEFAULT_FULFILLMENTS).map((item) => {
        if (item.id === id) {
          const currentIdx = order.indexOf(item.status);
          if (currentIdx !== -1 && currentIdx < order.length - 1) {
            const nextStatus = order[currentIdx + 1];
            notify(`Status ${item.orderNumber} dimajukan ke '${nextStatus}'.`);
            return { ...item, status: nextStatus };
          }
        }
        return item;
      })
    );
  };

  const handlePrevStatus = (id: string) => {
    const order: FulfillmentStatus[] = [
      "Pesanan Baru",
      "Sedang Diproses",
      "Sedang Dikirim",
      "Selesai",
    ];
    setFulfillments((prev) =>
      (prev || DEFAULT_FULFILLMENTS).map((item) => {
        if (item.id === id) {
          const currentIdx = order.indexOf(item.status);
          if (currentIdx > 0) {
            const prevStatus = order[currentIdx - 1];
            notify(`Status ${item.orderNumber} dikembalikan ke '${prevStatus}'.`);
            return { ...item, status: prevStatus };
          }
        }
        return item;
      })
    );
  };

  const handleCreateFulfillment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrderNumber.trim() || !newParty.trim()) {
      notify("Nomor pesanan dan nama rekanan wajib diisi!");
      return;
    }

    const newItem: FulfillmentItem = {
      id: `ful-${Date.now()}`,
      orderNumber: newOrderNumber.trim().toUpperCase(),
      partyName: newParty.trim(),
      type: tabType,
      date: new Date().toISOString().split("T")[0],
      eta: newEta,
      courier: newCourier,
      total: Number(newTotal) || 0,
      status: "Pesanan Baru",
      itemsDescription: newDesc.trim() || "Item pesanan plastik komersial",
      warehouse: newWarehouse,
    };

    setFulfillments([newItem, ...(fulfillments || DEFAULT_FULFILLMENTS)]);
    setIsAddModalOpen(false);
    setNewOrderNumber("");
    setNewParty("");
    setNewDesc("");
    setNewTotal(0);
    notify(`Pesanan pemenuhan ${newItem.orderNumber} berhasil dibuat.`);
  };

  const handleOpenDetail = (item: FulfillmentItem) => {
    setSelectedDocDetail({
      number: item.orderNumber,
      type: item.type === "Penjualan" ? "Surat Jalan & Delivery Order (DO)" : "Penerimaan Barang Pengadaan (GRN)",
      partyName: item.partyName,
      partyRole: item.type === "Penjualan" ? "Pelanggan" : "Vendor / Pemasok",
      date: item.date,
      dueDate: item.eta,
      total: item.total,
      paid: item.total,
      status: item.status,
      description: `Rincian: ${item.itemsDescription}\nKurir / Ekspedisi: ${item.courier || "-"}\nNo. Resi: ${item.trackingNumber || "Armada Sendiri"}`,
      warehouse: item.warehouse,
      source: "Lainnya",
    });
    setIsDetailModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pemenuhan (Fulfillment Pipeline)"
        description="Pelacakan alur pengiriman pesanan penjualan dan penerimaan barang pembelian dalam pipeline visual interaktif."
        actions={
          <PrimaryButton onClick={() => setIsAddModalOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>Buat Surat Jalan / DO</span>
          </PrimaryButton>
        }
      />

      {/* Main Container Card */}
      <Card padding={false}>
        {/* Navigation & Filter Bar */}
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3">
          {/* Sub Navigation (Penjualan vs Pembelian) */}
          <div className="flex items-center gap-1 bg-white p-1 rounded-2xl border border-slate-200 shadow-2xs">
            <button
              type="button"
              onClick={() => setTabType("Penjualan")}
              className={`px-5 py-2 rounded-xl text-xs font-bold transition-all ${
                tabType === "Penjualan"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Penjualan
            </button>
            <button
              type="button"
              onClick={() => setTabType("Pembelian")}
              className={`px-5 py-2 rounded-xl text-xs font-bold transition-all ${
                tabType === "Pembelian"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Pembelian
            </button>
          </div>

          {/* Filters & Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={timeFilter}
              onChange={(e) => setTimeFilter(e.target.value)}
              className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500 shadow-2xs"
            >
              <option value="7 hari terakhir">7 hari terakhir</option>
              <option value="30 hari terakhir">30 hari terakhir</option>
              <option value="Bulan ini">Bulan ini</option>
              <option value="Semua">Semua</option>
            </select>

            <button
              type="button"
              onClick={() => notify("Pipeline data pemenuhan berhasil dimuat ulang.")}
              className="flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
            >
              <RefreshCw className="h-3.5 w-3.5 text-slate-400" />
              <span>Muat ulang</span>
            </button>

            <div className="relative min-w-[200px]">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari transaksi..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 shadow-2xs"
              />
            </div>
          </div>
        </div>

        {/* 5 Column Kanban Pipeline (Mekari Jurnal Style) */}
        <div className="p-4 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3 min-h-[500px] bg-slate-50/30">
          {KANBAN_COLUMNS.map((col) => {
            const colItems = filteredItems.filter((item) => item.status === col.status);
            return (
              <div
                key={col.status}
                className="rounded-2xl border border-slate-200/80 bg-white/80 p-3 flex flex-col flex-1 shadow-2xs"
              >
                {/* Column Header Pill */}
                <div
                  className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between border ${col.tone} mb-3`}
                >
                  <span>{col.label}</span>
                  <span className="h-5 w-5 rounded-full bg-white/80 flex items-center justify-center text-[11px] font-black">
                    {colItems.length}
                  </span>
                </div>

                {/* Column Items */}
                <div className="space-y-2.5 flex-1 overflow-y-auto max-h-[600px] pr-1">
                  {colItems.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                      Tidak ada pesanan
                    </div>
                  ) : (
                    colItems.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs hover:shadow-md hover:border-blue-200 transition-all text-xs space-y-2 group"
                      >
                        <div className="flex items-center justify-between">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(item)}
                            className="font-bold text-blue-600 group-hover:underline flex items-center gap-1 font-mono text-left"
                            title="Klik untuk melihat fokus detail dokumen"
                          >
                            <span>{item.orderNumber}</span>
                            <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                          </button>
                          <span className="text-[10px] text-slate-400">{item.date}</span>
                        </div>

                        <div>
                          <div className="font-bold text-slate-900 line-clamp-1">{item.partyName}</div>
                          <div
                            onClick={() => handleOpenDetail(item)}
                            className="text-[11px] text-slate-500 line-clamp-2 mt-0.5 cursor-pointer hover:text-blue-600 transition-colors"
                            title="Klik catatan untuk membaca lengkap"
                          >
                            {item.itemsDescription}
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[11px]">
                          <span className="text-slate-400">{item.warehouse}</span>
                          <span className="font-bold text-slate-900">{formatIDR(item.total)}</span>
                        </div>

                        {/* Move Status Action Controls */}
                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                          {col.status !== "Pesanan Baru" && col.status !== "Dibatalkan" ? (
                            <button
                              type="button"
                              onClick={() => handlePrevStatus(item.id)}
                              className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700"
                              title="Kembalikan status"
                            >
                              <ArrowLeft className="h-3 w-3" />
                            </button>
                          ) : (
                            <div />
                          )}

                          {col.status !== "Selesai" && col.status !== "Dibatalkan" && (
                            <button
                              type="button"
                              onClick={() => handleNextStatus(item.id)}
                              className="px-2 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold text-[10px] flex items-center gap-1 transition-colors"
                            >
                              <span>Lanjut</span>
                              <ArrowRight className="h-2.5 w-2.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Focus Detail Modal */}
      <DocumentDetailModal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        document={selectedDocDetail}
      />

      {/* Modal: Tambah Pemenuhan / Surat Jalan Baru */}
      <Modal
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title={`Buat Surat Jalan Pemenuhan (${tabType})`}
        subtitle="Daftarkan pengiriman pesanan baru ke dalam pipeline pemenuhan logistik"
      >
        <form onSubmit={handleCreateFulfillment} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Nomor Surat Jalan / DO *
              </label>
              <input
                type="text"
                value={newOrderNumber}
                onChange={(e) => setNewOrderNumber(e.target.value)}
                placeholder="DO-2026-004"
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 font-mono"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                {tabType === "Penjualan" ? "Nama Pelanggan *" : "Nama Vendor *"}
              </label>
              <input
                type="text"
                value={newParty}
                onChange={(e) => setNewParty(e.target.value)}
                placeholder="PT Mitra Plastik Sukses"
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Estimasi Tiba (ETA)</label>
              <DatePicker value={newEta} onChange={setNewEta} />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Total Nilai (IDR)</label>
              <input
                type="number"
                value={newTotal || ""}
                onChange={(e) => setNewTotal(Number(e.target.value))}
                placeholder="50000000"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Gudang Asal / Tujuan</label>
              <select
                value={newWarehouse}
                onChange={(e) => setNewWarehouse(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
              >
                <option value="Gudang Cikarang">Gudang Cikarang</option>
                <option value="Gudang Surabaya">Gudang Surabaya</option>
                <option value="Gudang Bandung">Gudang Bandung</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Armada / Kurir</label>
              <input
                type="text"
                value={newCourier}
                onChange={(e) => setNewCourier(e.target.value)}
                placeholder="Armada Truk Internal Asia Plastik"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Rincian Barang & Catatan Pengiriman
            </label>
            <textarea
              rows={2}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Contoh: 800 Roll Kantong Plastik Roll HDPE 40x60 Transparan..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
            <SecondaryButton onClick={() => setIsAddModalOpen(false)}>Batal</SecondaryButton>
            <PrimaryButton type="submit">Daftarkan Pesanan</PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
