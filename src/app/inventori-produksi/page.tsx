"use client";

import React, { useState } from "react";
import {
  ArrowRightLeft,
  Layers,
  PackageCheck,
  Plus,
  Package,
  Trash2,
  Edit3,
  Warehouse,
  Boxes,
  Search,
  Check,
  AlertTriangle,
  X,
  Sliders,
  ChevronDown,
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
  PRODUCTS,
  WORK_ORDERS,
  ProductItem,
  WorkOrderItem,
  AuditLogItem,
} from "@/data/mock-data";
import { formatIDR } from "@/lib/format";
import { useAppContext } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { useRtdbState } from "@/lib/useRtdbState";

export interface BomComponentItem {
  name: string;
  qty: number;
  unit: string;
  unitCost: number;
}

export interface BomItem {
  id: string;
  name: string;
  code: string;
  category: string;
  costBasis: string; // e.g. "Biaya Standar"
  product: string;
  description: string;
  archived?: boolean;
  components?: BomComponentItem[];
}

const DEFAULT_BOMS: BomItem[] = [
  {
    id: "bom-001",
    name: "BOM Kantong Roll HDPE 40x60",
    code: "BOM-HDPE-4060",
    category: "Blow Film Extrusion",
    costBasis: "Biaya Standar",
    product: "Kantong Plastik HDPE Roll 40x60 Transparan",
    description: "Komposisi biji murni HDPE 95% + Masterbatch anti-UV & slip 5%",
    components: [
      { name: "Biji Plastik HDPE Virgin Grade", qty: 1.02, unit: "Kg", unitCost: 22500 },
      { name: "Masterbatch Anti-UV & Slip Agent", qty: 0.03, unit: "Kg", unitCost: 85000 },
    ],
  },
  {
    id: "bom-002",
    name: "BOM Plastik PP Sheet 0.05mm",
    code: "BOM-PP-005",
    category: "Cast PP Sheet",
    costBasis: "Biaya Standar",
    product: "Plastik Lembaran PP Ketebalan 0.05mm",
    description: "Bahan baku polipropilena murni untuk kemasan blister dan thermoforming",
    components: [
      { name: "Biji Plastik PP Homopolymer", qty: 1.05, unit: "Kg", unitCost: 21000 },
    ],
  },
];

export default function InventoriProduksiPage() {
  const { notify, confirmAction } = useAppContext();
  const { authorizedRecord } = useAuth();
  const [tab, setTab] = useState<
    "produk" | "gudang" | "fulfillment" | "produksi"
  >("produk");

  // Sub-tab produksi Mekari Jurnal style: "bom" vs "wo"
  const [productionSubTab, setProductionSubTab] = useState<"bom" | "wo">("bom");
  const [boms, setBoms] = useRtdbState<BomItem[]>("boms", DEFAULT_BOMS);
  const [showArchivedBom, setShowArchivedBom] = useState(false);
  const [bomSearchQuery, setBomSearchQuery] = useState("");
  const [tindakanDropdownOpen, setTindakanDropdownOpen] = useState(false);
  const [addBomOpen, setAddBomOpen] = useState(false);

  // Form BOM Baru
  const [bomName, setBomName] = useState("");
  const [bomCode, setBomCode] = useState("");
  const [bomCategory, setBomCategory] = useState("Extrusion Blow");
  const [bomProduct, setBomProduct] = useState("");
  const [bomDesc, setBomDesc] = useState("");

  // Firebase RTDB States
  const [products, setProducts] = useRtdbState<ProductItem[]>(
    "products",
    PRODUCTS
  );
  const [workOrders, setWorkOrders] = useRtdbState<WorkOrderItem[]>(
    "work_orders",
    WORK_ORDERS
  );
  const [auditLogs, setAuditLogs] = useRtdbState<AuditLogItem[]>(
    "audit_logs",
    []
  );

  const safeProducts = Array.isArray(products) ? products : [];
  const safeWorkOrders = Array.isArray(workOrders) ? workOrders : [];

  // Search states
  const [productSearch, setProductSearch] = useState("");
  const [warehouseSearch, setWarehouseSearch] = useState("");

  // Modals
  const [addProductOpen, setAddProductOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [addWoOpen, setAddWoOpen] = useState(false);

  // Edit Product Modal State
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [editSku, setEditSku] = useState("");
  const [editName, setEditName] = useState("");
  const [editType, setEditType] = useState("Barang Jadi");
  const [editUnit, setEditUnit] = useState("Pcs");
  const [editPrice, setEditPrice] = useState<number>(0);
  const [editWholesalePrice, setEditWholesalePrice] = useState<number>(0);
  const [editReorderMin, setEditReorderMin] = useState<number>(10);
  const [editRack, setEditRack] = useState("");
  const [editBatch, setEditBatch] = useState("");

  // Edit Multi-Warehouse Stock (Stock Opname) Modal State
  const [editingStockProduct, setEditingStockProduct] = useState<ProductItem | null>(null);
  const [editStockJkt, setEditStockJkt] = useState<number>(0);
  const [editStockSby, setEditStockSby] = useState<number>(0);
  const [editStockBdg, setEditStockBdg] = useState<number>(0);
  const [stockAdjustReason, setStockAdjustReason] = useState("Hasil Stock Opname Fisik Gudang");
  const [stockAdjustNote, setStockAdjustNote] = useState("");

  // Edit Work Order Modal State
  const [editingWo, setEditingWo] = useState<WorkOrderItem | null>(null);
  const [editWoProduct, setEditWoProduct] = useState("");
  const [editWoTargetQty, setEditWoTargetQty] = useState<number>(0);
  const [editWoQtyDone, setEditWoQtyDone] = useState<number>(0);
  const [editWoStdCost, setEditWoStdCost] = useState<number>(0);
  const [editWoStatus, setEditWoStatus] = useState<string>("Dalam Proses");

  // Form: Tambah Produk
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("Pcs");
  const [price, setPrice] = useState<number>(0);
  const [wholesalePrice, setWholesalePrice] = useState<number>(0);
  const [stockJkt, setStockJkt] = useState<number>(0);
  const [reorderMin, setReorderMin] = useState<number>(10);

  // Form: Transfer Gudang
  const [transferSku, setTransferSku] = useState("");
  const [fromWarehouse, setFromWarehouse] = useState<"Jkt" | "Sby" | "Bdg">("Jkt");
  const [toWarehouse, setToWarehouse] = useState<"Jkt" | "Sby" | "Bdg">("Sby");
  const [transferQty, setTransferQty] = useState<number>(0);

  // Form: Work Order
  const [woProduct, setWoProduct] = useState("");
  const [woTargetQty, setWoTargetQty] = useState<number>(100);
  const [woStdCost, setWoStdCost] = useState<number>(0);

  // Dynamic KPI Calculations from Real Firebase Data
  const totalInventoryValue = safeProducts.reduce((sum, p) => {
    const totalStock = (p.stockJkt || 0) + (p.stockSby || 0) + (p.stockBdg || 0);
    return sum + totalStock * (p.wholesalePrice || p.price || 0);
  }, 0);

  const lowStockCount = safeProducts.filter((p) => {
    const totalStock = (p.stockJkt || 0) + (p.stockSby || 0) + (p.stockBdg || 0);
    return totalStock <= (p.reorderMin || 0);
  }).length;

  const activeWorkOrderCount = safeWorkOrders.filter(
    (wo) => wo.status !== "Selesai"
  ).length;

  const completedFulfillmentCount = safeWorkOrders.reduce(
    (sum, wo) => sum + (wo.qtyDone || 0),
    0
  );

  // Filter products by search query
  const filteredProducts = safeProducts.filter((p) => {
    if (!productSearch.trim()) return true;
    const q = productSearch.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      (p.type && p.type.toLowerCase().includes(q)) ||
      (p.rack && p.rack.toLowerCase().includes(q))
    );
  });

  const filteredWarehouseProducts = safeProducts.filter((p) => {
    if (!warehouseSearch.trim()) return true;
    const q = warehouseSearch.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q)
    );
  });

  const logAudit = (action: string) => {
    const now = new Date();
    const timeStr = `${now.getDate()} ${now.toLocaleString("id-ID", {
      month: "short",
    })} ${now.getFullYear()} ${now.getHours().toString().padStart(2, "0")}:${now
      .getMinutes()
      .toString()
      .padStart(2, "0")}`;

    setAuditLogs((prev) => [
      {
        time: timeStr,
        user: authorizedRecord?.email ?? "User",
        action,
        module: "Inventori & Gudang",
      },
      ...(Array.isArray(prev) ? prev : []),
    ]);
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const created: ProductItem = {
      sku: sku.trim() || `SKU-${Date.now().toString().slice(-4)}`,
      name: name.trim(),
      type: "Barang Jadi",
      unit,
      price,
      wholesalePrice: wholesalePrice || price,
      stockJkt: Number(stockJkt) || 0,
      stockSby: 0,
      stockBdg: 0,
      rack: "R-01",
      batch: "B-2026",
      expiry: "-",
      reorderMin: Number(reorderMin) || 10,
      consignment: false,
    };

    setProducts([created, ...safeProducts]);
    setAddProductOpen(false);
    setSku("");
    setName("");
    setPrice(0);
    setWholesalePrice(0);
    setStockJkt(0);
    logAudit(`Tambah Produk Baru: ${created.sku} - ${created.name} (Stok Awal Jkt: ${created.stockJkt} ${created.unit})`);
    notify(`Produk ${created.name} berhasil ditambahkan ke inventori.`);
  };

  const handleDeleteProduct = (sku: string, name: string) => {
    confirmAction({
      title: "Hapus Produk",
      message: `Hapus produk "${name}" (${sku}) dari katalog inventori?`,
      confirmText: "Hapus Produk",
      cancelText: "Batal",
      isDanger: true,
      onConfirm: () => {
        setProducts((prev) => prev.filter((p) => p.sku !== sku));
        logAudit(`Hapus Produk: ${sku} - ${name}`);
        notify(`Produk ${name} berhasil dihapus.`);
      },
    });
  };

  // Open Edit Product Modal
  const handleOpenEditProduct = (p: ProductItem) => {
    setEditingProduct(p);
    setEditSku(p.sku);
    setEditName(p.name);
    setEditType(p.type || "Barang Jadi");
    setEditUnit(p.unit || "Pcs");
    setEditPrice(p.price || 0);
    setEditWholesalePrice(p.wholesalePrice || p.price || 0);
    setEditReorderMin(p.reorderMin || 10);
    setEditRack(p.rack || "R-01");
    setEditBatch(p.batch || "B-2026");
  };

  const handleSaveEditProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct || !editName.trim()) return;

    const originalSku = editingProduct.sku;
    const newSku = editSku.trim() || originalSku;

    setProducts((prev) =>
      prev.map((p) => {
        if (p.sku !== originalSku) return p;
        return {
          ...p,
          sku: newSku,
          name: editName.trim(),
          type: editType,
          unit: editUnit,
          price: Number(editPrice) || 0,
          wholesalePrice: Number(editWholesalePrice) || 0,
          reorderMin: Number(editReorderMin) || 0,
          rack: editRack.trim() || p.rack,
          batch: editBatch.trim() || p.batch,
        };
      })
    );

    logAudit(`Edit Detail Produk: ${newSku} - ${editName.trim()} (Harga: ${formatIDR(Number(editPrice))}, HPP: ${formatIDR(Number(editWholesalePrice))})`);
    notify(`Data produk "${editName}" (${newSku}) berhasil diperbarui.`);
    setEditingProduct(null);
  };

  // Open Edit Stock Multi-Gudang Modal
  const handleOpenEditStock = (p: ProductItem) => {
    setEditingStockProduct(p);
    setEditStockJkt(p.stockJkt || 0);
    setEditStockSby(p.stockSby || 0);
    setEditStockBdg(p.stockBdg || 0);
    setStockAdjustReason("Hasil Stock Opname Fisik Gudang");
    setStockAdjustNote("");
  };

  const handleSaveStockAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStockProduct) return;

    const oldTotal = (editingStockProduct.stockJkt || 0) + (editingStockProduct.stockSby || 0) + (editingStockProduct.stockBdg || 0);
    const newJkt = Math.max(0, Number(editStockJkt) || 0);
    const newSby = Math.max(0, Number(editStockSby) || 0);
    const newBdg = Math.max(0, Number(editStockBdg) || 0);
    const newTotal = newJkt + newSby + newBdg;
    const delta = newTotal - oldTotal;
    const deltaSign = delta > 0 ? `+${delta}` : `${delta}`;

    setProducts((prev) =>
      prev.map((p) => {
        if (p.sku !== editingStockProduct.sku) return p;
        return {
          ...p,
          stockJkt: newJkt,
          stockSby: newSby,
          stockBdg: newBdg,
        };
      })
    );

    logAudit(`Penyesuaian Stok Gudang: ${editingStockProduct.sku} - ${editingStockProduct.name} [Jkt: ${editingStockProduct.stockJkt}->${newJkt}, Sby: ${editingStockProduct.stockSby}->${newSby}, Bdg: ${editingStockProduct.stockBdg}->${newBdg}] (${deltaSign} ${editingStockProduct.unit}) | Alasan: ${stockAdjustReason}${stockAdjustNote ? ` - Note: ${stockAdjustNote}` : ""}`);
    notify(`Stok gudang "${editingStockProduct.name}" berhasil disesuaikan menjadi ${newTotal} ${editingStockProduct.unit} (${deltaSign}).`);
    setEditingStockProduct(null);
  };

  const handleTransferStock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferSku || transferQty <= 0) return;
    if (fromWarehouse === toWarehouse) {
      notify("Gudang asal dan tujuan tidak boleh sama.");
      return;
    }

    const prod = safeProducts.find((p) => p.sku === transferSku);
    if (!prod) return;

    const currentOrigin =
      fromWarehouse === "Jkt"
        ? prod.stockJkt
        : fromWarehouse === "Sby"
        ? prod.stockSby
        : prod.stockBdg;

    if (currentOrigin < transferQty) {
      notify("Kuantitas di gudang asal tidak mencukupi untuk transfer.");
      return;
    }

    setProducts((prev) =>
      prev.map((p) => {
        if (p.sku !== transferSku) return p;
        const copy = { ...p };
        if (fromWarehouse === "Jkt") copy.stockJkt -= transferQty;
        if (fromWarehouse === "Sby") copy.stockSby -= transferQty;
        if (fromWarehouse === "Bdg") copy.stockBdg -= transferQty;

        if (toWarehouse === "Jkt") copy.stockJkt += transferQty;
        if (toWarehouse === "Sby") copy.stockSby += transferQty;
        if (toWarehouse === "Bdg") copy.stockBdg += transferQty;
        return copy;
      })
    );

    setTransferOpen(false);
    setTransferQty(0);
    logAudit(`Transfer Antargudang: ${transferQty} unit ${prod.name} (${prod.sku}) dari Gudang ${fromWarehouse} ke Gudang ${toWarehouse}`);
    notify(
      `Transfer ${transferQty} unit ${prod.name} antar gudang berhasil dibukukan.`
    );
  };

  const handleAddWorkOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!woProduct.trim() || woTargetQty <= 0) return;

    const created: WorkOrderItem = {
      woNumber: `WO-2026-${300 + safeWorkOrders.length + 1}`,
      product: woProduct.trim(),
      bomLevel: "Multi-Level Assembly",
      qtyTarget: woTargetQty,
      qtyDone: 0,
      stdCost: woStdCost,
      actualCost: woStdCost,
      status: "Dalam Proses",
    };

    setWorkOrders([created, ...safeWorkOrders]);
    setAddWoOpen(false);
    setWoProduct("");
    setWoTargetQty(100);
    setWoStdCost(0);
    logAudit(`Terbitkan Work Order: ${created.woNumber} - ${created.product} (Target: ${created.qtyTarget} Unit)`);
    notify(`Work Order ${created.woNumber} berhasil diterbitkan.`);
  };

  const handleToggleWoStatus = (woNumber: string) => {
    setWorkOrders((prev) =>
      prev.map((wo) =>
        wo.woNumber === woNumber
          ? {
              ...wo,
              status: wo.status === "Selesai" ? "Dalam Proses" : "Selesai",
              qtyDone: wo.status === "Selesai" ? 0 : wo.qtyTarget,
            }
          : wo
      )
    );
    logAudit(`Ubah Status Work Order ${woNumber}`);
    notify("Status Work Order berhasil diperbarui.");
  };

  const handleDeleteWorkOrder = (woNumber: string) => {
    confirmAction({
      title: "Hapus Work Order",
      message: `Hapus work order produksi "${woNumber}"?`,
      confirmText: "Hapus Work Order",
      cancelText: "Batal",
      isDanger: true,
      onConfirm: () => {
        setWorkOrders((prev) => prev.filter((wo) => wo.woNumber !== woNumber));
        logAudit(`Hapus Work Order ${woNumber}`);
        notify(`Work order ${woNumber} berhasil dihapus.`);
      },
    });
  };

  // Open Edit Work Order Modal
  const handleOpenEditWo = (wo: WorkOrderItem) => {
    setEditingWo(wo);
    setEditWoProduct(wo.product);
    setEditWoTargetQty(wo.qtyTarget || 0);
    setEditWoQtyDone(wo.qtyDone || 0);
    setEditWoStdCost(wo.stdCost || 0);
    setEditWoStatus(wo.status || "Dalam Proses");
  };

  const handleSaveEditWo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWo || !editWoProduct.trim()) return;

    setWorkOrders((prev) =>
      prev.map((wo) => {
        if (wo.woNumber !== editingWo.woNumber) return wo;
        return {
          ...wo,
          product: editWoProduct.trim(),
          qtyTarget: Number(editWoTargetQty) || 0,
          qtyDone: Number(editWoQtyDone) || 0,
          stdCost: Number(editWoStdCost) || 0,
          status: editWoStatus,
        };
      })
    );

    logAudit(`Edit Work Order ${editingWo.woNumber}: ${editWoProduct.trim()} (Target: ${editWoTargetQty}, Done: ${editWoQtyDone}, Status: ${editWoStatus})`);
    notify(`Work Order ${editingWo.woNumber} berhasil diperbarui.`);
    setEditingWo(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventori, Multi-Gudang & Produksi"
        description="Manajemen SKU, stok lintas gudang Jakarta/Surabaya/Bandung, reorder point, dan perintah kerja produksi (Work Order)."
        actions={
          <>
            <SecondaryButton onClick={() => setTransferOpen(true)}>
              <ArrowRightLeft className="h-4 w-4 text-blue-600" />
              <span>Transfer Gudang</span>
            </SecondaryButton>
            <PrimaryButton onClick={() => setAddProductOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Tambah Produk SKU</span>
            </PrimaryButton>
          </>
        }
      />

      {/* Dynamic KPI Strip (100% Calculated from Real Firebase Data) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Total Nilai Persediaan"
          value={formatIDR(totalInventoryValue)}
          subtext={
            safeProducts.length > 0
              ? `Dari ${safeProducts.length} SKU terdaftar`
              : "Belum ada produk di gudang"
          }
          tone="sky"
        />
        <StatTile
          label="Peringatan Stok Minimum"
          value={`${lowStockCount} SKU`}
          subtext={
            lowStockCount > 0 ? "Perlu reorder segera" : "Stok gudang aman"
          }
          tone={lowStockCount > 0 ? "warning" : "positive"}
        />
        <StatTile
          label="Produksi Selesai (Fulfillment)"
          value={`${completedFulfillmentCount} Unit`}
          subtext="Total output produk jadi"
          tone="neutral"
        />
        <StatTile
          label="Work Order Aktif (WIP)"
          value={`${activeWorkOrderCount} Perintah Kerja`}
          subtext="Sedang berjalan di jalur produksi"
          tone="positive"
        />
      </div>

      <Tabs
        active={tab}
        onChange={setTab}
        items={[
          { id: "produk", label: "Katalog Produk & Harga", count: safeProducts.length },
          { id: "gudang", label: "Multi-Gudang (Jkt/Sby/Bdg)" },
          { id: "produksi", label: "Perintah Kerja (Work Order)", count: safeWorkOrders.length },
        ]}
      />

      {/* Tab: Produk */}
      {tab === "produk" && (
        <Card padding={false}>
          {/* Header with Search & Filter */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari nama produk, SKU, rak..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  className="w-56 sm:w-72 rounded-xl border border-slate-200 bg-slate-50/80 py-2 pl-9 pr-8 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none transition-all placeholder:text-slate-400"
                />
                {productSearch && (
                  <button
                    type="button"
                    onClick={() => setProductSearch("")}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-medium">
                Menampilkan <strong>{filteredProducts.length}</strong> dari {safeProducts.length} SKU
              </span>
              <PrimaryButton onClick={() => setAddProductOpen(true)} className="text-xs">
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah Produk</span>
              </PrimaryButton>
            </div>
          </div>

          {safeProducts.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={Package}
                title="Katalog produk belum terisi"
                description="Tambahkan produk bahan baku atau barang jadi untuk mengelola stok, harga grosir, dan kontrol persediaan."
                action={
                  <PrimaryButton onClick={() => setAddProductOpen(true)}>
                    <Plus className="h-4 w-4" />
                    <span>Tambah Produk Pertama</span>
                  </PrimaryButton>
                }
              />
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Tidak ada produk yang cocok dengan kata kunci &ldquo;{productSearch}&rdquo;.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">SKU & Produk</th>
                    <th className="px-6 py-3.5">Kategori & Rak</th>
                    <th className="px-6 py-3.5">Satuan</th>
                    <th className="px-6 py-3.5 text-right">Harga Jual</th>
                    <th className="px-6 py-3.5 text-right">Harga Pokok (HPP)</th>
                    <th className="px-6 py-3.5 text-right">Total Stok</th>
                    <th className="px-6 py-3.5">Status Stok</th>
                    <th className="px-6 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProducts.map((p) => {
                    const totalQty = (p.stockJkt || 0) + (p.stockSby || 0) + (p.stockBdg || 0);
                    const isLow = totalQty <= p.reorderMin;
                    return (
                      <tr key={p.sku} className="hover:bg-slate-50/60 transition-colors">
                        <td className="px-6 py-4">
                          <div className="font-bold text-slate-900">{p.name}</div>
                          <div className="num text-[11px] text-blue-600 font-bold">{p.sku}</div>
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-600">
                          <div>{p.type || "Barang Jadi"}</div>
                          <div className="text-[11px] text-slate-400">Rak: {p.rack || "-"}</div>
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-600 font-medium">
                          {p.unit}
                        </td>
                        <td className="num px-6 py-4 text-right font-semibold text-slate-900">
                          {formatIDR(p.price)}
                        </td>
                        <td className="num px-6 py-4 text-right font-medium text-slate-500">
                          {formatIDR(p.wholesalePrice)}
                        </td>
                        <td className="num px-6 py-4 text-right font-bold text-slate-900">
                          {totalQty} {p.unit}
                        </td>
                        <td className="px-6 py-4">
                          {isLow ? (
                            <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 border border-rose-200">
                              Stok Menipis
                            </span>
                          ) : (
                            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
                              Tersedia
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEditProduct(p)}
                              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 transition-colors shadow-2xs cursor-pointer"
                              title="Edit Detail Produk"
                            >
                              <Edit3 className="h-3.5 w-3.5 text-blue-600" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p.sku, p.name)}
                              className="rounded-xl border border-rose-200 bg-rose-50/50 p-1.5 text-rose-600 hover:bg-rose-100 transition-colors cursor-pointer"
                              title="Hapus Produk"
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

      {/* Tab: Multi-Gudang */}
      {tab === "gudang" && (
        <Card padding={false}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900">
                  Alokasi Kuantitas per Lokasi Gudang
                </h2>
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-blue-700 border border-blue-200">
                  Stock Opname Aktif
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Sebaran stok produk di Gudang Jakarta, Surabaya, dan Bandung (Klik tombol &ldquo;Edit Stok Gudang&rdquo; untuk menyesuaikan stok fisik).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari SKU / nama di gudang..."
                  value={warehouseSearch}
                  onChange={(e) => setWarehouseSearch(e.target.value)}
                  className="w-56 sm:w-64 rounded-xl border border-slate-200 bg-slate-50/80 py-2 pl-9 pr-8 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none transition-all placeholder:text-slate-400"
                />
                {warehouseSearch && (
                  <button
                    type="button"
                    onClick={() => setWarehouseSearch("")}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <PrimaryButton
                className="px-3.5 py-1.5 text-xs"
                onClick={() => setTransferOpen(true)}
              >
                <ArrowRightLeft className="h-3.5 w-3.5" />
                <span>Transfer Antargudang</span>
              </PrimaryButton>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">SKU & Nama Produk</th>
                  <th className="px-6 py-3.5 text-right">Gudang Jakarta</th>
                  <th className="px-6 py-3.5 text-right">Gudang Surabaya</th>
                  <th className="px-6 py-3.5 text-right">Gudang Bandung</th>
                  <th className="px-6 py-3.5 text-right">Total Kuantitas</th>
                  <th className="px-6 py-3.5 text-center">Status</th>
                  <th className="px-6 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredWarehouseProducts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-8 text-center text-xs text-slate-500">
                      Tidak ada produk gudang yang cocok dengan kata kunci &ldquo;{warehouseSearch}&rdquo;.
                    </td>
                  </tr>
                ) : (
                  filteredWarehouseProducts.map((p) => {
                    const total = (p.stockJkt || 0) + (p.stockSby || 0) + (p.stockBdg || 0);
                    const isLow = total <= (p.reorderMin || 10);
                    return (
                      <tr key={p.sku} className="hover:bg-slate-50/60 transition-colors">
                        <td className="px-6 py-4">
                          <div className="font-bold text-slate-900">{p.name}</div>
                          <div className="num text-[11px] text-slate-400">{p.sku}</div>
                        </td>
                        <td className="num px-6 py-4 text-right font-medium text-slate-900">
                          {p.stockJkt || 0}
                        </td>
                        <td className="num px-6 py-4 text-right font-medium text-slate-900">
                          {p.stockSby || 0}
                        </td>
                        <td className="num px-6 py-4 text-right font-medium text-slate-900">
                          {p.stockBdg || 0}
                        </td>
                        <td className="num px-6 py-4 text-right font-bold text-blue-600">
                          {total} {p.unit}
                        </td>
                        <td className="px-6 py-4 text-center">
                          {isLow ? (
                            <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-700 border border-amber-200">
                              Perlu Reorder
                            </span>
                          ) : (
                            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                              Aman
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleOpenEditStock(p)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100 hover:border-blue-300 transition-all shadow-2xs cursor-pointer"
                            title="Sesuaikan stok fisik gudang (Stock Opname)"
                          >
                            <Edit3 className="h-3.5 w-3.5 text-blue-600" />
                            <span>Edit Stok Gudang</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Tab: Produksi (Mekari Jurnal Style with BOM & Work Orders) */}
      {tab === "produksi" && (
        <div className="space-y-4">
          {/* Sub Navigation Bar & Action Dropdown */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200/80 shadow-2xs">
            <div className="flex items-center gap-2 border-b sm:border-b-0 border-slate-100 pb-2 sm:pb-0">
              <button
                type="button"
                onClick={() => setProductionSubTab("bom")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  productionSubTab === "bom"
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                Daftar bill of material (BOM)
              </button>
              <button
                type="button"
                onClick={() => setProductionSubTab("wo")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  productionSubTab === "wo"
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                Daftar perintah kerja ({safeWorkOrders.length})
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => notify("Atur akun biaya standar telah tersinkron dengan Bagan Akun (CoA).")}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Atur akun biaya & biaya standar
              </button>

              {/* Tindakan Dropdown */}
              <div className="relative">
                <PrimaryButton
                  className="px-3.5 py-1.5 text-xs flex items-center gap-1.5"
                  onClick={() => setTindakanDropdownOpen(!tindakanDropdownOpen)}
                >
                  <span>Tindakan</span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </PrimaryButton>

                {tindakanDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white p-1.5 shadow-xl border border-slate-100 z-30 animate-in fade-in duration-150">
                    <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Bill of Material
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setTindakanDropdownOpen(false);
                        setAddBomOpen(true);
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 rounded-xl transition-colors flex items-center gap-2"
                    >
                      <Plus className="h-3.5 w-3.5 text-blue-600" />
                      <span>Buat bill of material</span>
                    </button>
                    <div className="my-1 border-t border-slate-100" />
                    <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Perintah Kerja
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setTindakanDropdownOpen(false);
                        setAddWoOpen(true);
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 rounded-xl transition-colors flex items-center gap-2"
                    >
                      <Layers className="h-3.5 w-3.5 text-blue-600" />
                      <span>Buat perintah kerja</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Banner Informasi Fitur Baru Biaya Standar */}
          <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-100 flex items-center justify-between text-xs text-blue-900">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-blue-600 animate-pulse" />
              <span>
                <strong>Baru:</strong> Biaya standar untuk bill of material (BOM). Jika Anda ingin menerapkan biaya standar, silakan buat atau sesuaikan data komponen BOM.
              </span>
            </div>
            <button
              type="button"
              onClick={() => notify("Seluruh struktur BOM dan resep biaya telah disinkronkan ke sistem.")}
              className="text-xs font-bold text-blue-700 hover:underline shrink-0"
            >
              Sinkronkan sekarang
            </button>
          </div>

          {/* SUBTAB 1: Bill of Material (BOM) */}
          {productionSubTab === "bom" && (
            <Card padding={false}>
              <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={showArchivedBom}
                      onChange={(e) => setShowArchivedBom(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600 focus:ring-0"
                    />
                    <span>Tampilkan BOM diarsipkan</span>
                  </label>
                </div>

                <div className="flex items-center gap-2 flex-1 max-w-xs justify-end">
                  <div className="relative w-full">
                    <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={bomSearchQuery}
                      onChange={(e) => setBomSearchQuery(e.target.value)}
                      placeholder="Cari kode atau nama BOM..."
                      className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {(boms || DEFAULT_BOMS).length === 0 ? (
                <div className="p-12 text-center">
                  <div className="h-16 w-16 mx-auto mb-3 rounded-3xl bg-blue-50 flex items-center justify-center text-blue-600">
                    <Boxes className="h-8 w-8" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">Daftar bill of material akan muncul di sini</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                    Buat bill of material melalui tombol Tindakan di atas untuk mengatur formula resep produksi plastik.
                  </p>
                  <PrimaryButton className="mt-4 px-4 py-2 text-xs" onClick={() => setAddBomOpen(true)}>
                    Buat Bill of Material Pertama
                  </PrimaryButton>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 font-semibold">
                      <tr>
                        <th className="px-6 py-3.5">Nama BOM</th>
                        <th className="px-6 py-3.5">Kode BOM</th>
                        <th className="px-6 py-3.5">Kategori</th>
                        <th className="px-6 py-3.5">Acuan Perhitungan Biaya</th>
                        <th className="px-6 py-3.5">Produk Jadi</th>
                        <th className="px-6 py-3.5">Komponen / Formula</th>
                        <th className="px-6 py-3.5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(boms || DEFAULT_BOMS)
                        .filter((b) => {
                          if (bomSearchQuery) {
                            const q = bomSearchQuery.toLowerCase();
                            return b.name.toLowerCase().includes(q) || b.code.toLowerCase().includes(q);
                          }
                          return true;
                        })
                        .map((b) => (
                          <tr key={b.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="px-6 py-4 font-bold text-slate-900">{b.name}</td>
                            <td className="px-6 py-4 font-mono font-bold text-blue-600">{b.code}</td>
                            <td className="px-6 py-4 text-slate-600">{b.category}</td>
                            <td className="px-6 py-4">
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                                {b.costBasis}
                              </span>
                            </td>
                            <td className="px-6 py-4 font-medium text-slate-800">{b.product}</td>
                            <td className="px-6 py-4 text-slate-500">
                              {b.components && b.components.length > 0 ? (
                                <div className="space-y-0.5">
                                  {b.components.map((c, i) => (
                                    <div key={i} className="text-[11px]">
                                      &bull; {c.qty} {c.unit} {c.name}
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <span>{b.description || "-"}</span>
                              )}
                            </td>
                            <td className="px-6 py-4 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  confirmAction({
                                    title: "Hapus Formula BOM",
                                    message: `Hapus Bill of Materials ${b.name}?`,
                                    confirmText: "Hapus BOM",
                                    cancelText: "Batal",
                                    isDanger: true,
                                    onConfirm: () => {
                                      setBoms((prev) => (prev || DEFAULT_BOMS).filter((x) => x.id !== b.id));
                                      notify(`BOM '${b.name}' berhasil dihapus.`);
                                    },
                                  });
                                }}
                                className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                                title="Hapus BOM"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}

          {/* SUBTAB 2: Daftar Perintah Kerja (WO) */}
          {productionSubTab === "wo" && (
            <Card padding={false}>
              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Perintah Kerja Produksi (Work Orders)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Proses perakitan dan konversi bahan baku menjadi barang jadi
                  </p>
                </div>
                <PrimaryButton
                  className="px-3.5 py-1.5 text-xs"
                  onClick={() => setAddWoOpen(true)}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Terbitkan Work Order</span>
                </PrimaryButton>
              </div>

              {safeWorkOrders.length === 0 ? (
                <div className="p-8">
                  <EmptyState
                    icon={Layers}
                    title="Belum ada perintah kerja (WO) aktif"
                    description="Terbitkan work order produksi untuk menjadwalkan perakitan produk jadi dan melacak biaya pokok produksi."
                    action={
                      <PrimaryButton onClick={() => setAddWoOpen(true)}>
                        <Plus className="h-4 w-4" />
                        <span>Terbitkan WO Pertama</span>
                      </PrimaryButton>
                    }
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                      <tr>
                        <th className="px-6 py-3.5">Nomor WO</th>
                        <th className="px-6 py-3.5">Produk Jadi</th>
                        <th className="px-6 py-3.5 text-right">Target Qty</th>
                        <th className="px-6 py-3.5 text-right">Selesai</th>
                        <th className="px-6 py-3.5 text-right">Biaya Standar</th>
                        <th className="px-6 py-3.5">Status</th>
                        <th className="px-6 py-3.5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {safeWorkOrders.map((wo) => (
                        <tr key={wo.woNumber} className="hover:bg-slate-50/60 transition-colors">
                          <td className="num px-6 py-4 text-xs font-bold text-blue-600">
                            {wo.woNumber}
                          </td>
                          <td className="px-6 py-4 font-bold text-slate-900">
                            {wo.product}
                          </td>
                          <td className="num px-6 py-4 text-right font-medium text-slate-900">
                            {wo.qtyTarget}
                          </td>
                          <td className="num px-6 py-4 text-right font-bold text-emerald-600">
                            {wo.qtyDone}
                          </td>
                          <td className="num px-6 py-4 text-right font-bold text-slate-900">
                            {formatIDR(wo.stdCost)}
                          </td>
                          <td className="px-6 py-4">
                            <button
                              type="button"
                              onClick={() => handleToggleWoStatus(wo.woNumber)}
                              className="cursor-pointer text-left"
                              title="Klik untuk ubah status"
                            >
                              <StatusBadge status={wo.status} />
                            </button>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenEditWo(wo)}
                                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 transition-colors shadow-2xs cursor-pointer"
                                title="Edit Work Order"
                              >
                                <Edit3 className="h-3.5 w-3.5 text-blue-600" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteWorkOrder(wo.woNumber)}
                                className="rounded-xl border border-rose-200 bg-rose-50/50 p-1.5 text-rose-600 hover:bg-rose-100 transition-colors cursor-pointer"
                                title="Hapus work order"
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
        </div>
      )}

      {/* Modal: Tambah Produk */}
      <Modal
        open={addProductOpen}
        onClose={() => setAddProductOpen(false)}
        title="Tambah Produk SKU Baru"
        subtitle="Simpan data produk ke dalam sistem"
      >
        <form onSubmit={handleAddProduct} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">Kode SKU</label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="SKU-PP-01"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Satuan Unit</label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="Pcs / Roll / Kg"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">Nama Produk *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Plastik Rol HD 40x60 Transparan"
              required
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">Harga Jual (IDR)</label>
              <input
                type="number"
                value={price || ""}
                onChange={(e) => setPrice(Number(e.target.value))}
                placeholder="150000"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Harga Pokok HPP (IDR)</label>
              <input
                type="number"
                value={wholesalePrice || ""}
                onChange={(e) => setWholesalePrice(Number(e.target.value))}
                placeholder="95000"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">Stok Awal Jakarta</label>
              <input
                type="number"
                value={stockJkt || ""}
                onChange={(e) => setStockJkt(Number(e.target.value))}
                placeholder="100"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Batas Stok Minimum</label>
              <input
                type="number"
                value={reorderMin || ""}
                onChange={(e) => setReorderMin(Number(e.target.value))}
                placeholder="10"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={() => setAddProductOpen(false)}>Batal</SecondaryButton>
            <PrimaryButton type="submit">Simpan Produk</PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Modal: Transfer Gudang */}
      <Modal
        open={transferOpen}
        onClose={() => setTransferOpen(false)}
        title="Transfer Kuantitas Antargudang"
        subtitle="Pindahkan stok dari satu gudang ke gudang lainnya"
      >
        <form onSubmit={handleTransferStock} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700">Pilih Produk SKU *</label>
            <select
              value={transferSku}
              onChange={(e) => setTransferSku(e.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            >
              <option value="">-- Pilih Produk --</option>
              {safeProducts.map((p) => (
                <option key={p.sku} value={p.sku}>
                  {p.name} ({p.sku})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">Dari Gudang Asal</label>
              <select
                value={fromWarehouse}
                onChange={(e) => setFromWarehouse(e.target.value as "Jkt" | "Sby" | "Bdg")}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="Jkt">Gudang Jakarta</option>
                <option value="Sby">Gudang Surabaya</option>
                <option value="Bdg">Gudang Bandung</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Ke Gudang Tujuan</label>
              <select
                value={toWarehouse}
                onChange={(e) => setToWarehouse(e.target.value as "Jkt" | "Sby" | "Bdg")}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="Sby">Gudang Surabaya</option>
                <option value="Jkt">Gudang Jakarta</option>
                <option value="Bdg">Gudang Bandung</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">Jumlah Unit Ditransfer *</label>
            <input
              type="number"
              value={transferQty || ""}
              onChange={(e) => setTransferQty(Number(e.target.value))}
              placeholder="50"
              required
              min={1}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={() => setTransferOpen(false)}>Batal</SecondaryButton>
            <PrimaryButton type="submit">Jalankan Transfer</PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Modal: Tambah Work Order */}
      <Modal
        open={addWoOpen}
        onClose={() => setAddWoOpen(false)}
        title="Terbitkan Work Order Produksi"
        subtitle="Jadwalkan perakitan dan target kuantitas produk jadi"
      >
        <form onSubmit={handleAddWorkOrder} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700">Nama Produk Jadi *</label>
            <input
              type="text"
              value={woProduct}
              onChange={(e) => setWoProduct(e.target.value)}
              placeholder="Contoh: Paket Kemasan Plastik 1000 Roll"
              required
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">Target Kuantitas *</label>
              <input
                type="number"
                value={woTargetQty || ""}
                onChange={(e) => setWoTargetQty(Number(e.target.value))}
                required
                min={1}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Estimasi Biaya Pokok (IDR)</label>
              <input
                type="number"
                value={woStdCost || ""}
                onChange={(e) => setWoStdCost(Number(e.target.value))}
                placeholder="25000000"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={() => setAddWoOpen(false)}>Batal</SecondaryButton>
            <PrimaryButton type="submit">Terbitkan WO</PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Modal: Edit Detail Produk (CUD: Update) */}
      {editingProduct && (
        <Modal
          open={!!editingProduct}
          onClose={() => setEditingProduct(null)}
          title={`Edit Produk: ${editingProduct.name}`}
          subtitle={`Kode SKU: ${editingProduct.sku} • Ubah harga, nama, spesifikasi, dan batas stok minimum`}
        >
          <form onSubmit={handleSaveEditProduct} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Kode SKU *</label>
                <input
                  type="text"
                  value={editSku}
                  onChange={(e) => setEditSku(e.target.value)}
                  required
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Tipe / Kategori Produk</label>
                <select
                  value={editType}
                  onChange={(e) => setEditType(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                >
                  <option value="Barang Jadi">Barang Jadi</option>
                  <option value="Bahan Baku">Bahan Baku</option>
                  <option value="Bahan Penolong">Bahan Penolong</option>
                  <option value="Barang Dagangan">Barang Dagangan</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="text-xs font-semibold text-slate-700">Nama Produk *</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                  placeholder="Contoh: Plastik Rol HD 40x60 Transparan"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Satuan Unit</label>
                <input
                  type="text"
                  value={editUnit}
                  onChange={(e) => setEditUnit(e.target.value)}
                  placeholder="Pcs / Roll / Kg"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Harga Jual (IDR)</label>
                <input
                  type="number"
                  value={editPrice === 0 ? "0" : editPrice || ""}
                  onChange={(e) => setEditPrice(Number(e.target.value))}
                  placeholder="150000"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
                <div className="mt-1 text-[11px] font-medium text-blue-600">
                  {formatIDR(editPrice || 0)}
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Harga Pokok HPP (IDR)</label>
                <input
                  type="number"
                  value={editWholesalePrice === 0 ? "0" : editWholesalePrice || ""}
                  onChange={(e) => setEditWholesalePrice(Number(e.target.value))}
                  placeholder="95000"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
                <div className="mt-1 text-[11px] font-medium text-slate-500">
                  {formatIDR(editWholesalePrice || 0)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Batas Stok Minimum</label>
                <input
                  type="number"
                  value={editReorderMin === 0 ? "0" : editReorderMin || ""}
                  onChange={(e) => setEditReorderMin(Number(e.target.value))}
                  placeholder="10"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Lokasi Rak</label>
                <input
                  type="text"
                  value={editRack}
                  onChange={(e) => setEditRack(e.target.value)}
                  placeholder="R-01"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Batch / Lot</label>
                <input
                  type="text"
                  value={editBatch}
                  onChange={(e) => setEditBatch(e.target.value)}
                  placeholder="B-2026"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
              <SecondaryButton onClick={() => setEditingProduct(null)}>Batal</SecondaryButton>
              <PrimaryButton type="submit">Simpan Perubahan Produk</PrimaryButton>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Edit Stok Multi-Gudang (Stock Opname Fisik) */}
      {editingStockProduct && (
        <Modal
          open={!!editingStockProduct}
          onClose={() => setEditingStockProduct(null)}
          title={`Edit Stok Gudang: ${editingStockProduct.name}`}
          subtitle={`Kode SKU: ${editingStockProduct.sku} • Sesuaikan stok fisik persediaan per gudang (Stock Opname)`}
        >
          <form onSubmit={handleSaveStockAdjustment} className="space-y-4">
            {/* Current Stock Banner */}
            <div className="rounded-2xl border border-blue-100 bg-blue-50/50 p-4">
              <div className="text-[11px] font-bold text-blue-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Warehouse className="h-3.5 w-3.5 text-blue-600" />
                <span>Stok Tercatat Saat Ini (Sistem):</span>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="bg-white p-2 rounded-xl border border-blue-100">
                  <div className="text-[10px] text-slate-500 font-medium">Jakarta</div>
                  <div className="text-sm font-bold text-slate-900">{editingStockProduct.stockJkt || 0}</div>
                </div>
                <div className="bg-white p-2 rounded-xl border border-blue-100">
                  <div className="text-[10px] text-slate-500 font-medium">Surabaya</div>
                  <div className="text-sm font-bold text-slate-900">{editingStockProduct.stockSby || 0}</div>
                </div>
                <div className="bg-white p-2 rounded-xl border border-blue-100">
                  <div className="text-[10px] text-slate-500 font-medium">Bandung</div>
                  <div className="text-sm font-bold text-slate-900">{editingStockProduct.stockBdg || 0}</div>
                </div>
                <div className="bg-blue-600 p-2 rounded-xl text-white shadow-xs">
                  <div className="text-[10px] text-blue-100 font-medium">Total Saat Ini</div>
                  <div className="text-sm font-bold">
                    {(editingStockProduct.stockJkt || 0) + (editingStockProduct.stockSby || 0) + (editingStockProduct.stockBdg || 0)} {editingStockProduct.unit}
                  </div>
                </div>
              </div>
            </div>

            {/* Editable Warehouse Stocks */}
            <div>
              <label className="text-xs font-bold text-slate-800 mb-1.5 block">
                Kuantitas Fisik Riil Setelah Dihitung (Edit Stok per Gudang):
              </label>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600">Gudang Jakarta *</label>
                  <input
                    type="number"
                    min={0}
                    value={editStockJkt === 0 ? "0" : editStockJkt || ""}
                    onChange={(e) => setEditStockJkt(Number(e.target.value))}
                    required
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Gudang Surabaya *</label>
                  <input
                    type="number"
                    min={0}
                    value={editStockSby === 0 ? "0" : editStockSby || ""}
                    onChange={(e) => setEditStockSby(Number(e.target.value))}
                    required
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Gudang Bandung *</label>
                  <input
                    type="number"
                    min={0}
                    value={editStockBdg === 0 ? "0" : editStockBdg || ""}
                    onChange={(e) => setEditStockBdg(Number(e.target.value))}
                    required
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Calculated New Total & Delta Preview */}
            {(() => {
              const currentTotal = (editingStockProduct.stockJkt || 0) + (editingStockProduct.stockSby || 0) + (editingStockProduct.stockBdg || 0);
              const newTotal = (Number(editStockJkt) || 0) + (Number(editStockSby) || 0) + (Number(editStockBdg) || 0);
              const delta = newTotal - currentTotal;
              return (
                <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                  <div>
                    <span className="text-slate-500">Total Stok Baru: </span>
                    <span className="font-bold text-slate-900">{newTotal} {editingStockProduct.unit}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-500">Selisih Fisik: </span>
                    <span className={`font-bold px-2 py-0.5 rounded-full text-xs ${
                      delta > 0
                        ? "bg-emerald-100 text-emerald-800"
                        : delta < 0
                        ? "bg-rose-100 text-rose-800"
                        : "bg-slate-200 text-slate-700"
                    }`}>
                      {delta > 0 ? `+${delta}` : delta} {editingStockProduct.unit}
                      {delta > 0 ? " (Bertambah)" : delta < 0 ? " (Berkurang)" : " (Tidak Berubah)"}
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* Reason for adjustment */}
            <div>
              <label className="text-xs font-semibold text-slate-700">Alasan Penyesuaian Stok *</label>
              <select
                value={stockAdjustReason}
                onChange={(e) => setStockAdjustReason(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="Hasil Stock Opname Fisik Gudang">Hasil Stock Opname Fisik Gudang (Periodik)</option>
                <option value="Koreksi Selisih Catatan Sistem">Koreksi Selisih Catatan Sistem / Salah Input</option>
                <option value="Penyesuaian Barang Rusak / Afval">Penyesuaian Barang Rusak / Cacat / Afval Produksi</option>
                <option value="Barang Retur Diterima Kembali">Barang Retur dari Pelanggan Diterima Kembali</option>
                <option value="Barang Hilang / Selisih Hitung">Barang Hilang / Selisih Hitung Ekspedisi</option>
                <option value="Sampel / Uji Mutu Laboratorium">Sampel Penjualan / Uji Mutu Lab</option>
                <option value="Penyesuaian Lainnya">Penyesuaian Lainnya</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">Catatan / Keterangan Dokumen (Opsional)</label>
              <input
                type="text"
                value={stockAdjustNote}
                onChange={(e) => setStockAdjustNote(e.target.value)}
                placeholder="Contoh: Berita Acara Stock Opname Tim Gudang No. BA-04/XI/2026"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
              <SecondaryButton onClick={() => setEditingStockProduct(null)}>Batal</SecondaryButton>
              <PrimaryButton type="submit">Simpan Stok Gudang</PrimaryButton>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Edit Work Order (CUD: Update) */}
      {editingWo && (
        <Modal
          open={!!editingWo}
          onClose={() => setEditingWo(null)}
          title={`Edit Work Order: ${editingWo.woNumber}`}
          subtitle="Perbarui target produksi, kuantitas selesai, dan status pengerjaan"
        >
          <form onSubmit={handleSaveEditWo} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Nomor Work Order</label>
                <input
                  type="text"
                  value={editingWo.woNumber}
                  disabled
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-mono font-bold text-slate-500 cursor-not-allowed"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Status Work Order</label>
                <select
                  value={editWoStatus}
                  onChange={(e) => setEditWoStatus(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                >
                  <option value="Dalam Proses">Dalam Proses</option>
                  <option value="Selesai">Selesai</option>
                  <option value="Tertunda">Tertunda</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">Nama Produk Jadi *</label>
              <input
                type="text"
                value={editWoProduct}
                onChange={(e) => setEditWoProduct(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Target Qty *</label>
                <input
                  type="number"
                  min={1}
                  value={editWoTargetQty || ""}
                  onChange={(e) => setEditWoTargetQty(Number(e.target.value))}
                  required
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Qty Selesai</label>
                <input
                  type="number"
                  min={0}
                  value={editWoQtyDone === 0 ? "0" : editWoQtyDone || ""}
                  onChange={(e) => setEditWoQtyDone(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Estimasi Biaya Pokok (IDR)</label>
                <input
                  type="number"
                  value={editWoStdCost || ""}
                  onChange={(e) => setEditWoStdCost(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
              <SecondaryButton onClick={() => setEditingWo(null)}>Batal</SecondaryButton>
              <PrimaryButton type="submit">Simpan Work Order</PrimaryButton>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Tambah Produk */}
      <Modal
        open={addProductOpen}
        onClose={() => setAddProductOpen(false)}
        title="Tambah Produk SKU Baru"
        subtitle="Simpan data produk ke dalam sistem"
      >
        <form onSubmit={handleAddProduct} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">Kode SKU</label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="SKU-PP-01"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Satuan Unit</label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="Pcs / Roll / Kg"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">Nama Produk *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Plastik Rol HD 40x60 Transparan"
              required
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">Harga Jual (IDR)</label>
              <input
                type="number"
                value={price || ""}
                onChange={(e) => setPrice(Number(e.target.value))}
                placeholder="150000"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Harga Pokok HPP (IDR)</label>
              <input
                type="number"
                value={wholesalePrice || ""}
                onChange={(e) => setWholesalePrice(Number(e.target.value))}
                placeholder="95000"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">Stok Awal Jakarta</label>
              <input
                type="number"
                value={stockJkt || ""}
                onChange={(e) => setStockJkt(Number(e.target.value))}
                placeholder="100"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Batas Stok Minimum</label>
              <input
                type="number"
                value={reorderMin || ""}
                onChange={(e) => setReorderMin(Number(e.target.value))}
                placeholder="10"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={() => setAddProductOpen(false)}>Batal</SecondaryButton>
            <PrimaryButton type="submit">Simpan Produk</PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Modal: Transfer Gudang */}
      <Modal
        open={transferOpen}
        onClose={() => setTransferOpen(false)}
        title="Transfer Kuantitas Antargudang"
        subtitle="Pindahkan stok dari satu gudang ke gudang lainnya"
      >
        <form onSubmit={handleTransferStock} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700">Pilih Produk SKU *</label>
            <select
              value={transferSku}
              onChange={(e) => setTransferSku(e.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            >
              <option value="">-- Pilih Produk --</option>
              {safeProducts.map((p) => (
                <option key={p.sku} value={p.sku}>
                  {p.name} ({p.sku})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">Dari Gudang Asal</label>
              <select
                value={fromWarehouse}
                onChange={(e) => setFromWarehouse(e.target.value as "Jkt" | "Sby" | "Bdg")}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="Jkt">Gudang Jakarta</option>
                <option value="Sby">Gudang Surabaya</option>
                <option value="Bdg">Gudang Bandung</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Ke Gudang Tujuan</label>
              <select
                value={toWarehouse}
                onChange={(e) => setToWarehouse(e.target.value as "Jkt" | "Sby" | "Bdg")}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="Sby">Gudang Surabaya</option>
                <option value="Jkt">Gudang Jakarta</option>
                <option value="Bdg">Gudang Bandung</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">Jumlah Unit Ditransfer *</label>
            <input
              type="number"
              value={transferQty || ""}
              onChange={(e) => setTransferQty(Number(e.target.value))}
              placeholder="50"
              required
              min={1}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={() => setTransferOpen(false)}>Batal</SecondaryButton>
            <PrimaryButton type="submit">Jalankan Transfer</PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Modal: Tambah Work Order */}
      <Modal
        open={addWoOpen}
        onClose={() => setAddWoOpen(false)}
        title="Terbitkan Work Order Produksi"
        subtitle="Jadwalkan perakitan dan target kuantitas produk jadi"
      >
        <form onSubmit={handleAddWorkOrder} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700">Nama Produk Jadi *</label>
            <input
              type="text"
              value={woProduct}
              onChange={(e) => setWoProduct(e.target.value)}
              placeholder="Contoh: Paket Kemasan Plastik 1000 Roll"
              required
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">Target Kuantitas *</label>
              <input
                type="number"
                value={woTargetQty || ""}
                onChange={(e) => setWoTargetQty(Number(e.target.value))}
                required
                min={1}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Estimasi Biaya Pokok (IDR)</label>
              <input
                type="number"
                value={woStdCost || ""}
                onChange={(e) => setWoStdCost(Number(e.target.value))}
                placeholder="25000000"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={() => setAddWoOpen(false)}>Batal</SecondaryButton>
            <PrimaryButton type="submit">Terbitkan WO</PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Modal: Buat Bill of Material (BOM) Baru */}
      <Modal
        open={addBomOpen}
        onClose={() => setAddBomOpen(false)}
        title="Buat Bill of Material (BOM) Baru"
        subtitle="Definisikan formula resep dan kebutuhan bahan baku konversi produksi"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!bomName.trim() || !bomCode.trim() || !bomProduct.trim()) {
              notify("Nama BOM, Kode BOM, dan Produk Jadi wajib diisi!");
              return;
            }
            const newBom: BomItem = {
              id: `bom-${Date.now()}`,
              name: bomName.trim(),
              code: bomCode.trim().toUpperCase(),
              category: bomCategory,
              costBasis: "Biaya Standar",
              product: bomProduct.trim(),
              description: bomDesc.trim() || "Resep formula bill of materials pabrik plastik.",
              components: [
                { name: "Biji Plastik Murni (Resin)", qty: 1.0, unit: "Kg", unitCost: 23000 },
                { name: "Pigmen / Aditif Tambahan", qty: 0.05, unit: "Kg", unitCost: 65000 },
              ],
            };
            setBoms([newBom, ...(boms || DEFAULT_BOMS)]);
            setAddBomOpen(false);
            setBomName("");
            setBomCode("");
            setBomProduct("");
            setBomDesc("");
            notify(`Bill of Material '${newBom.name}' (${newBom.code}) berhasil dibuat ke sistem!`);
          }}
          className="space-y-4 text-xs"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Nama BOM *</label>
              <input
                type="text"
                value={bomName}
                onChange={(e) => setBomName(e.target.value)}
                placeholder="Contoh: BOM Kantong HDPE 50x75"
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Kode BOM *</label>
              <input
                type="text"
                value={bomCode}
                onChange={(e) => setBomCode(e.target.value)}
                placeholder="BOM-HDPE-5075"
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Kategori BOM</label>
              <select
                value={bomCategory}
                onChange={(e) => setBomCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
              >
                <option value="Blow Film Extrusion">Blow Film Extrusion</option>
                <option value="Cast PP Sheet">Cast PP Sheet</option>
                <option value="Injection Molding">Injection Molding</option>
                <option value="Bag Making / Cutting">Bag Making / Cutting</option>
                <option value="Packaging & Assembly">Packaging & Assembly</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Produk Jadi Terkait *</label>
              <input
                type="text"
                value={bomProduct}
                onChange={(e) => setBomProduct(e.target.value)}
                placeholder="Contoh: Kantong Sampah HDPE Hitam Roll"
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Keterangan / Catatan Formulasi</label>
            <textarea
              rows={2}
              value={bomDesc}
              onChange={(e) => setBomDesc(e.target.value)}
              placeholder="Catatan formulasi temperatur mesin, rasio bahan baku, dan target output..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-600">
            <span className="font-semibold block mb-1 text-slate-800">Komponen Bahan Baku Bawaan:</span>
            <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
              <li>Biji Plastik Murni (Resin): 1.00 Kg (@ Rp 23.000)</li>
              <li>Pigmen / Aditif Tambahan: 0.05 Kg (@ Rp 65.000)</li>
            </ul>
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
            <SecondaryButton onClick={() => setAddBomOpen(false)}>Batal</SecondaryButton>
            <PrimaryButton type="submit">Simpan Bill of Material</PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  );
}
