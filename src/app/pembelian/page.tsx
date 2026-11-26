"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import {
  Check,
  Plus,
  CreditCard,
  Lock,
  Building2,
  Phone,
  Mail,
  MapPin,
  FileText,
  UserCheck,
  CheckCircle2,
  Trash2,
  Search,
  Clock,
  Filter,
  Calendar,
  X,
  Edit3,
  Eye,
  ArrowLeft,
  Save,
  SlidersHorizontal,
  AlertTriangle,
  Package,
  Boxes,
  Layers,
  Tag,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import DocumentDetailModal, { DocumentDetailData } from "@/components/DocumentDetailModal";
import { PaymentModal, PaymentConfirmData } from "@/components/PaymentModal";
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
  PURCHASE_DOCS,
  BANK_ACCOUNTS,
  BANK_MUTATIONS,
  VENDORS,
  DEFAULT_PURCHASE_CATALOG,
  PurchaseDoc,
  PurchaseDocItem,
  PurchaseCatalogItem,
  BankAccount,
  BankMutation,
  VendorItem,
  AuditLogItem,
} from "@/data/mock-data";
import { formatIDR } from "@/lib/format";
import { useAppContext } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { useRtdbState } from "@/lib/useRtdbState";
import { canApproveTransactions } from "@/lib/auth-policy";

export default function PembelianPage() {
  const { notify, confirmAction } = useAppContext();
  const { authorizedRecord } = useAuth();
  const userRole = authorizedRecord?.role ?? "Owner";
  const canApprove = canApproveTransactions(userRole);
  const [tab, setTab] = useState<
    "semua" | "po-pr" | "approval" | "debit" | "vendor" | "vendor-list" | "vendor-add" | "items"
  >("semua");

  // Firebase RTDB States
  const [docs, setDocs] = useRtdbState<PurchaseDoc[]>(
    "purchase_docs",
    PURCHASE_DOCS
  );
  const [accounts, setAccounts] = useRtdbState<BankAccount[]>(
    "bank_accounts",
    BANK_ACCOUNTS
  );
  const [mutations, setMutations] = useRtdbState<BankMutation[]>(
    "bank_mutations",
    BANK_MUTATIONS
  );
  const [vendors, setVendors] = useRtdbState<VendorItem[]>(
    "vendors",
    VENDORS
  );
  const [purchaseCatalog, setPurchaseCatalog] = useRtdbState<PurchaseCatalogItem[]>(
    "purchase_catalog",
    DEFAULT_PURCHASE_CATALOG
  );

  const safeDocs = Array.isArray(docs) ? docs : [];
  const safeAccounts = Array.isArray(accounts) ? accounts : [];
  const safeMutations = Array.isArray(mutations) ? mutations : [];
  const safeVendors = Array.isArray(vendors) ? vendors : [];
  const safeCatalog = Array.isArray(purchaseCatalog) ? purchaseCatalog : [];

  // Modals & Drawers
  const [createOpen, setCreateOpen] = useState(false);
  const [payDoc, setPayDoc] = useState<PurchaseDoc | null>(null);
  const [payAccountId, setPayAccountId] = useState("");
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payNote, setPayNote] = useState("");
  const [addVendorModalOpen, setAddVendorModalOpen] = useState(false);
  const [selectedVendorDetail, setSelectedVendorDetail] = useState<VendorItem | null>(null);
  const [selectedDocDetail, setSelectedDocDetail] = useState<PurchaseDoc | null>(null);

  // Form states for creating purchase
  const [newVendorName, setNewVendorName] = useState("");
  const [vendorSearchQuery, setVendorSearchQuery] = useState("");
  const [vendorDropdownOpen, setVendorDropdownOpen] = useState(false);
  const [isManualVendorInput, setIsManualVendorInput] = useState(false);
  const vendorComboboxRef = useRef<HTMLDivElement>(null);
  const [newType, setNewType] = useState<PurchaseDoc["type"]>("Purchase Order");
  const [poDescription, setPoDescription] = useState("");
  const [saveCustomToCatalog, setSaveCustomToCatalog] = useState(true);
  const [newSubtotal, setNewSubtotal] = useState<number>(0);
  const [poDate, setPoDate] = useState("2026-11-13");
  const [poDueDate, setPoDueDate] = useState("2026-12-13");
  const [ppnRate, setPpnRate] = useState<number>(11); // Default 11% editable
  const [newWarehouse, setNewWarehouse] = useState("Gudang Utama Jakarta");

  // Form line items for creating purchase
  interface FormLineItem {
    id: string;
    catalogId?: string;
    name: string;
    sku?: string;
    category?: string;
    qty: number;
    unit: string;
    price: number;
    notes?: string;
  }

  const [lineItems, setLineItems] = useState<FormLineItem[]>([
    {
      id: "li-1",
      catalogId: "cat-001",
      name: "Resin HDPE Film Grade HF7000",
      sku: "INV-PL-001",
      category: "Bahan Baku Plastik",
      qty: 2500,
      unit: "Kg",
      price: 20000,
      notes: "",
    },
  ]);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("semua");
  const [dateFilter, setDateFilter] = useState("semua");
  const [logDrawerOpen, setLogDrawerOpen] = useState(false);
  const [auditLogs, setAuditLogs] = useRtdbState<AuditLogItem[]>("audit_logs", []);

  // Form states for adding vendor (profile can be completed later)
  const [vndName, setVndName] = useState("");
  const [vndCode, setVndCode] = useState("");
  const [vndCategory, setVndCategory] = useState("Bahan Baku Plastik");
  const [vndPhone, setVndPhone] = useState("");
  const [vndEmail, setVndEmail] = useState("");
  const [vndAddress, setVndAddress] = useState("");
  const [vndNpwp, setVndNpwp] = useState("");
  const [vndBankName, setVndBankName] = useState("");
  const [vndBankAccount, setVndBankAccount] = useState("");
  const [vndBankHolder, setVndBankHolder] = useState("");
  const [vndPaymentTerm, setVndPaymentTerm] = useState("Net 30");
  const [vndNotes, setVndNotes] = useState("");

  // Vendor dedicated tab & CUD states
  const [vendorSearch, setVendorSearch] = useState("");
  const [vendorCategoryFilter, setVendorCategoryFilter] = useState("semua");
  const [vendorStatusFilter, setVendorStatusFilter] = useState("semua");

  // Editing vendor state
  const [editingVendor, setEditingVendor] = useState<VendorItem | null>(null);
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
  const [editVndNotes, setEditVndNotes] = useState("");
  const [editVndStatus, setEditVndStatus] = useState<"Aktif" | "Nonaktif">("Aktif");

  // Catalog dedicated tab & CUD states
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogCategoryFilter, setCatalogCategoryFilter] = useState("semua");
  const [catalogStatusFilter, setCatalogStatusFilter] = useState("semua");

  // Modal Add Catalog Item
  const [addCatalogModalOpen, setAddCatalogModalOpen] = useState(false);
  const [catName, setCatName] = useState("");
  const [catSku, setCatSku] = useState("");
  const [catCategory, setCatCategory] = useState<PurchaseCatalogItem["category"]>("Bahan Baku Plastik");
  const [catUnit, setCatUnit] = useState("Kg");
  const [catStandardPrice, setCatStandardPrice] = useState<number>(0);
  const [catStock, setCatStock] = useState<number>(0);
  const [catMinStock, setCatMinStock] = useState<number>(1000);
  const [catDefaultVendor, setCatDefaultVendor] = useState("");
  const [catDescription, setCatDescription] = useState("");

  // Modal Edit Catalog Item
  const [editingCatalogItem, setEditingCatalogItem] = useState<PurchaseCatalogItem | null>(null);
  const [editCatName, setEditCatName] = useState("");
  const [editCatSku, setEditCatSku] = useState("");
  const [editCatCategory, setEditCatCategory] = useState<PurchaseCatalogItem["category"]>("Bahan Baku Plastik");
  const [editCatUnit, setEditCatUnit] = useState("Kg");
  const [editCatStandardPrice, setEditCatStandardPrice] = useState<number>(0);
  const [editCatStock, setEditCatStock] = useState<number>(0);
  const [editCatMinStock, setEditCatMinStock] = useState<number>(1000);
  const [editCatDefaultVendor, setEditCatDefaultVendor] = useState("");
  const [editCatDescription, setEditCatDescription] = useState("");

  // Calculations for PO creation from line items
  const lineItemsSubtotal = lineItems.reduce(
    (sum, item) => sum + (Number(item.qty) || 0) * (Number(item.price) || 0),
    0
  );
  const effectiveSubtotal = lineItems.length > 0 && lineItemsSubtotal > 0 ? lineItemsSubtotal : newSubtotal;
  const calculatedPpn = Math.round((effectiveSubtotal * ppnRate) / 100);
  const grandTotal = effectiveSubtotal + calculatedPpn;

  // Handle click outside for searchable vendor combobox
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        vendorComboboxRef.current &&
        !vendorComboboxRef.current.contains(e.target as Node)
      ) {
        setVendorDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Filtered vendors for PO creation combobox
  const searchedVendors = useMemo(() => {
    const q = vendorSearchQuery.trim().toLowerCase();
    if (!q) return safeVendors;
    return safeVendors.filter(
      (v) =>
        v.name.toLowerCase().includes(q) ||
        (v.category && v.category.toLowerCase().includes(q)) ||
        (v.code && v.code.toLowerCase().includes(q)) ||
        (v.paymentTerm && v.paymentTerm.toLowerCase().includes(q))
    );
  }, [safeVendors, vendorSearchQuery]);

  // Dynamic KPI Calculations from Real Firebase Data
  const totalApBalance = safeDocs
    .filter((d) => d.status !== "Lunas")
    .reduce((sum, d) => sum + Math.max(0, d.total - d.paid), 0);

  const overdueApBalance = safeDocs
    .filter((d) => d.status === "Jatuh Tempo")
    .reduce((sum, d) => sum + Math.max(0, d.total - d.paid), 0);

  const pendingApprovalCount = safeDocs.filter(
    (d) => d.status === "Menunggu Approval"
  ).length;

  const debitMemoTotal = safeDocs
    .filter((d) => d.type === "Debit Memo" || d.type === "Retur Pembelian")
    .reduce((sum, d) => sum + d.total, 0);

  const filtered = safeDocs.filter((d) => {
    // 1. Tab filter
    if (tab === "po-pr" && !(d.type === "Purchase Order" || d.type === "Purchase Request")) return false;
    if (tab === "approval" && d.status !== "Menunggu Approval") return false;
    if (tab === "debit" && !(d.type === "Debit Memo" || d.type === "Retur Pembelian")) return false;

    // 2. Status filter
    if (statusFilter !== "semua" && d.status !== statusFilter) return false;

    // 3. Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNum = d.number.toLowerCase().includes(q);
      const matchVnd = d.vendor.toLowerCase().includes(q);
      if (!matchNum && !matchVnd) return false;
    }

    // 4. Date filter
    if (dateFilter === "bulan-ini") {
      if (!d.date.startsWith("2026-11")) return false;
    }

    return true;
  });

  const filteredVendors = safeVendors.filter((v) => {
    if (vendorCategoryFilter !== "semua" && v.category !== vendorCategoryFilter) return false;
    if (vendorStatusFilter !== "semua" && v.status !== vendorStatusFilter) return false;
    if (vendorSearch.trim()) {
      const q = vendorSearch.toLowerCase();
      const matchName = v.name.toLowerCase().includes(q);
      const matchCode = v.code.toLowerCase().includes(q);
      const matchCat = (v.category || "").toLowerCase().includes(q);
      const matchPhone = (v.phone || "").toLowerCase().includes(q);
      const matchBank = (v.bankName || "").toLowerCase().includes(q);
      if (!matchName && !matchCode && !matchCat && !matchPhone && !matchBank) return false;
    }
    return true;
  });

  const filteredCatalog = safeCatalog.filter((item) => {
    if (catalogCategoryFilter !== "semua" && item.category !== catalogCategoryFilter) return false;
    if (catalogStatusFilter !== "semua" && item.status !== catalogStatusFilter) return false;
    if (catalogSearch.trim()) {
      const q = catalogSearch.toLowerCase();
      const matchName = item.name.toLowerCase().includes(q);
      const matchSku = item.sku.toLowerCase().includes(q);
      const matchCat = item.category.toLowerCase().includes(q);
      const matchVnd = (item.defaultVendor || "").toLowerCase().includes(q);
      if (!matchName && !matchSku && !matchCat && !matchVnd) return false;
    }
    return true;
  });

  // Line items helper functions for purchase creation
  const handleAddLineItem = () => {
    setLineItems((prev) => [
      ...prev,
      {
        id: `li-${Date.now()}-${prev.length}`,
        catalogId: "",
        name: "",
        sku: "",
        category: "Bahan Baku Plastik",
        qty: 1,
        unit: "Kg",
        price: 0,
        notes: "",
      },
    ]);
  };

  const handleRemoveLineItem = (index: number) => {
    if (lineItems.length <= 1) {
      notify("Minimal 1 baris barang harus dicatat dalam pembelian.");
      return;
    }
    setLineItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSelectCatalogItem = (index: number, catalogId: string) => {
    if (catalogId === "custom") {
      setLineItems((prev) =>
        prev.map((item, i) =>
          i === index
            ? {
                ...item,
                catalogId: "custom",
                sku: "",
                name: "",
                price: 0,
              }
            : item
        )
      );
      return;
    }
    const found = safeCatalog.find((c) => c.id === catalogId);
    if (!found) return;
    setLineItems((prev) =>
      prev.map((item, i) =>
        i === index
          ? {
              ...item,
              catalogId: found.id,
              name: found.name,
              sku: found.sku,
              category: found.category,
              unit: found.unit,
              price: found.standardPrice,
            }
          : item
      )
    );
    if (!newVendorName && found.defaultVendor) {
      setNewVendorName(found.defaultVendor);
    }
  };

  const handleUpdateLineItem = (
    index: number,
    field: keyof FormLineItem,
    value: any
  ) => {
    setLineItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  // Catalog CUD Handlers
  const handleSaveCatalogItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;

    const newItemStock = Number(catStock) || 0;
    const newItemMin = Number(catMinStock) || 0;
    const computedStatus: PurchaseCatalogItem["status"] =
      newItemStock <= 0
        ? "Habis"
        : newItemStock <= newItemMin
        ? "Menipis"
        : "Tersedia";

    const newItem: PurchaseCatalogItem = {
      id: `cat-${Date.now()}`,
      sku:
        catSku.trim() ||
        `INV-${catCategory.substring(0, 2).toUpperCase()}-${String(
          safeCatalog.length + 1
        ).padStart(3, "0")}`,
      name: catName.trim(),
      category: catCategory,
      unit: catUnit,
      standardPrice: Number(catStandardPrice) || 0,
      stock: newItemStock,
      minStock: newItemMin,
      defaultVendor: catDefaultVendor.trim() || undefined,
      description: catDescription.trim() || undefined,
      status: computedStatus,
      updatedAt: new Date().toISOString().split("T")[0],
    };

    setPurchaseCatalog([newItem, ...safeCatalog]);
    setAuditLogs([
      {
        time: "Baru saja",
        user: authorizedRecord?.name || "Carlos Susanto",
        action: `Tambah Barang Master: ${newItem.sku} - ${newItem.name} (${newItem.category})`,
        module: "Pembelian",
      },
      ...auditLogs,
    ]);

    setAddCatalogModalOpen(false);
    setCatName("");
    setCatSku("");
    setCatStandardPrice(0);
    setCatStock(0);
    setCatMinStock(1000);
    setCatDefaultVendor("");
    setCatDescription("");
    notify(`Barang "${newItem.name}" (${newItem.sku}) berhasil ditambahkan ke master inventaris.`);
  };

  const handleOpenEditCatalogItem = (item: PurchaseCatalogItem) => {
    setEditingCatalogItem(item);
    setEditCatName(item.name || "");
    setEditCatSku(item.sku || "");
    setEditCatCategory(item.category || "Bahan Baku Plastik");
    setEditCatUnit(item.unit || "Kg");
    setEditCatStandardPrice(item.standardPrice || 0);
    setEditCatStock(item.stock || 0);
    setEditCatMinStock(item.minStock || 0);
    setEditCatDefaultVendor(item.defaultVendor || "");
    setEditCatDescription(item.description || "");
  };

  const handleUpdateCatalogItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCatalogItem || !editCatName.trim()) return;

    const s = Number(editCatStock) || 0;
    const m = Number(editCatMinStock) || 0;
    const nextStatus: PurchaseCatalogItem["status"] =
      s <= 0 ? "Habis" : s <= m ? "Menipis" : "Tersedia";

    const updated: PurchaseCatalogItem = {
      ...editingCatalogItem,
      name: editCatName.trim(),
      sku: editCatSku.trim() || editingCatalogItem.sku,
      category: editCatCategory,
      unit: editCatUnit,
      standardPrice: Number(editCatStandardPrice) || 0,
      stock: s,
      minStock: m,
      defaultVendor: editCatDefaultVendor.trim() || undefined,
      description: editCatDescription.trim() || undefined,
      status: nextStatus,
      updatedAt: new Date().toISOString().split("T")[0],
    };

    setPurchaseCatalog((prev) =>
      prev.map((c) => (c.id === editingCatalogItem.id ? updated : c))
    );
    setAuditLogs([
      {
        time: "Baru saja",
        user: authorizedRecord?.name || "Carlos Susanto",
        action: `Perbarui Barang Master: ${updated.sku} - ${updated.name}`,
        module: "Pembelian",
      },
      ...auditLogs,
    ]);
    setEditingCatalogItem(null);
    notify(`Data master "${updated.name}" berhasil diperbarui.`);
  };

  const handleDeleteCatalogItem = (id: string, name: string) => {
    confirmAction({
      title: "Hapus Barang Master",
      message: `Yakin ingin menghapus barang "${name}" dari katalog master? Data tidak dapat dipulihkan.`,
      confirmText: "Hapus Barang",
      cancelText: "Batal",
      isDanger: true,
      onConfirm: () => {
        setPurchaseCatalog((prev) => prev.filter((c) => c.id !== id));
        setAuditLogs([
          {
            time: "Baru saja",
            user: authorizedRecord?.name || "Carlos Susanto",
            action: `Hapus Barang Master: ${name}`,
            module: "Pembelian",
          },
          ...auditLogs,
        ]);
        notify(`Barang "${name}" berhasil dihapus dari katalog master.`);
      },
    });
  };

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
      address: vndAddress.trim() || undefined,
      npwp: vndNpwp.trim() || undefined,
      bankName: vndBankName.trim() || undefined,
      bankAccount: vndBankAccount.trim() || undefined,
      bankHolder: vndBankHolder.trim() || undefined,
      paymentTerm: vndPaymentTerm,
      notes: vndNotes.trim() || undefined,
      status: "Aktif",
      createdAt: new Date().toISOString().split("T")[0],
    };

    setVendors([newVnd, ...safeVendors]);
    setAuditLogs([
      {
        time: "Baru saja",
        user: authorizedRecord?.name || "Carlos Susanto",
        action: `Tambah Vendor Baru: ${newVnd.code} - ${newVnd.name} (${newVnd.category})`,
        module: "Pembelian",
      },
      ...auditLogs,
    ]);

    setAddVendorModalOpen(false);

    // If vendor was added while creating purchase order, auto select it
    if (createOpen) {
      setNewVendorName(newVnd.name);
      setVendorSearchQuery("");
      setVendorDropdownOpen(false);
      setIsManualVendorInput(false);
    }

    // Reset vendor form
    setVndName("");
    setVndCode("");
    setVndPhone("");
    setVndEmail("");
    setVndAddress("");
    setVndNpwp("");
    setVndBankName("");
    setVndBankAccount("");
    setVndBankHolder("");
    setVndNotes("");

    // Switch to vendor list tab so user immediately sees the new vendor
    setTab("vendor-list");
    notify(`Vendor "${newVnd.name}" (${newVnd.code}) berhasil didaftarkan ke sistem.`);
  };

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
    setEditVndNotes(v.notes || "");
    setEditVndStatus(v.status || "Aktif");
  };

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
      notes: editVndNotes.trim() || undefined,
      status: editVndStatus,
    };

    setVendors((prev) =>
      prev.map((v) => (v.id === editingVendor.id ? updated : v))
    );
    setAuditLogs([
      {
        time: "Baru saja",
        user: authorizedRecord?.name || "Carlos Susanto",
        action: `Perbarui Vendor: ${updated.code} - ${updated.name}`,
        module: "Pembelian",
      },
      ...auditLogs,
    ]);
    setEditingVendor(null);
    notify(`Data vendor "${updated.name}" berhasil diperbarui.`);
  };

  const handleToggleVendorStatus = (id: string) => {
    const target = safeVendors.find((v) => v.id === id);
    const nextStatus = target?.status === "Aktif" ? "Nonaktif" : "Aktif";
    setVendors((prev) =>
      prev.map((v) =>
        v.id === id
          ? { ...v, status: nextStatus }
          : v
      )
    );
    if (target) {
      setAuditLogs([
        {
          time: "Baru saja",
          user: authorizedRecord?.name || "Carlos Susanto",
          action: `Ubah Status Vendor: ${target.name} menjadi ${nextStatus}`,
          module: "Pembelian",
        },
        ...auditLogs,
      ]);
    }
    notify(`Status vendor diperbarui menjadi ${nextStatus}.`);
  };

  const handleDeleteVendor = (id: string, name: string) => {
    confirmAction({
      title: "Hapus Master Vendor",
      message: `Yakin ingin menghapus vendor "${name}"? Tindakan ini akan menghapus data master vendor secara permanen.`,
      confirmText: "Hapus Vendor",
      cancelText: "Batal",
      isDanger: true,
      onConfirm: () => {
        setVendors((prev) => prev.filter((v) => v.id !== id));
        setAuditLogs([
          {
            time: "Baru saja",
            user: authorizedRecord?.name || "Carlos Susanto",
            action: `Hapus Vendor: ${name}`,
            module: "Pembelian",
          },
          ...auditLogs,
        ]);
        notify(`Vendor "${name}" berhasil dihapus.`);
      },
    });
  };

  const handleDeletePurchase = (id: string, number: string) => {
    confirmAction({
      title: "Hapus Dokumen Pembelian",
      message: `Hapus dokumen pembelian "${number}"? Data yang dihapus tidak dapat dipulihkan.`,
      confirmText: "Hapus Dokumen",
      cancelText: "Batal",
      isDanger: true,
      onConfirm: () => {
        setDocs((prev) => prev.filter((d) => d.id !== id));
        notify(`Dokumen ${number} berhasil dihapus.`);
      },
    });
  };

  const handleApprovePurchase = (id: string) => {
    if (!canApprove) {
      notify("Akses Ditolak: Hanya Finance Manager dan Owner yang berhak menyetujui pengadaan.");
      return;
    }
    const target = safeDocs.find((d) => d.id === id);
    setDocs((prev) =>
      prev.map((x) => (x.id === id ? { ...x, status: "Belum Dibayar" } : x))
    );
    if (target) {
      setAuditLogs([
        {
          time: "Baru saja",
          user: authorizedRecord?.name || "Carlos Susanto",
          action: `Persetujuan PO: ${target.number} (${target.vendor}) senilai ${formatIDR(target.total)} disetujui`,
          module: "Pembelian",
        },
        ...auditLogs,
      ]);
    }
    notify(`Dokumen ${target?.number || id} disetujui.`);
  };

  const handleRejectPurchase = (id: string) => {
    if (!canApprove) {
      notify("Akses Ditolak: Hanya Finance Manager dan Owner yang berhak menolak pengadaan.");
      return;
    }
    const target = safeDocs.find((d) => d.id === id);
    const docNum = target?.number || id;
    confirmAction({
      title: "Tolak Dokumen Pembelian",
      message: `Tolak dokumen pembelian "${docNum}" (${target?.vendor || ""})? Status dokumen akan diubah menjadi 'Dibatalkan'.`,
      confirmText: "Tolak Pengadaan",
      cancelText: "Batal",
      isDanger: true,
      onConfirm: () => {
        setDocs((prev) =>
          prev.map((x) => (x.id === id ? { ...x, status: "Dibatalkan" as any } : x))
        );
        if (target) {
          setAuditLogs([
            {
              time: "Baru saja",
              user: authorizedRecord?.name || "Carlos Susanto",
              action: `Penolakan PO: ${target.number} (${target.vendor}) ditolak`,
              module: "Pembelian",
            },
            ...auditLogs,
          ]);
        }
        notify(`Dokumen ${docNum} telah ditolak.`);
      },
    });
  };

  const handleCreatePurchase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVendorName.trim() || grandTotal <= 0) return;

    // Filter valid line items
    const validItems: PurchaseDocItem[] = lineItems
      .filter((it) => it.name.trim() && it.qty > 0 && it.price > 0)
      .map((it, idx) => ({
        id: `poi-${Date.now()}-${idx}`,
        catalogId: it.catalogId && it.catalogId !== "custom" ? it.catalogId : undefined,
        sku: it.sku || undefined,
        name: it.name.trim(),
        category: it.category,
        qty: Number(it.qty),
        unit: it.unit || "Kg",
        price: Number(it.price),
        total: Number(it.qty) * Number(it.price),
        notes: it.notes?.trim() || undefined,
      }));

    // Auto-save custom items to catalog if opted-in
    if (saveCustomToCatalog) {
      const customItemsToSave = validItems.filter(
        (it) =>
          !it.catalogId &&
          !safeCatalog.some(
            (c) => c.name.toLowerCase() === it.name.toLowerCase()
          )
      );
      if (customItemsToSave.length > 0) {
        const newCatalogEntries: PurchaseCatalogItem[] = customItemsToSave.map(
          (ci, cIdx) => ({
            id: `cat-${Date.now()}-${cIdx}`,
            sku: `INV-CUS-${String(safeCatalog.length + cIdx + 1).padStart(
              3,
              "0"
            )}`,
            name: ci.name,
            category: (ci.category as any) || "Bahan Baku Plastik",
            unit: ci.unit,
            standardPrice: ci.price,
            stock: ci.qty,
            minStock: Math.round(ci.qty * 0.2),
            defaultVendor: newVendorName.trim(),
            description: `Didaftarkan otomatis dari transaksi pengadaan ${newType}`,
            status: "Tersedia",
            updatedAt: new Date().toISOString().split("T")[0],
          })
        );
        setPurchaseCatalog([...newCatalogEntries, ...safeCatalog]);
      }
    }

    const itemsSummary =
      validItems.length > 0
        ? validItems.map((it) => `${it.qty} ${it.unit} ${it.name}`).join(", ")
        : "";

    const created: PurchaseDoc = {
      id: `p-${Date.now()}`,
      number: `PO-2026-${880 + safeDocs.length + 1}`,
      type: newType,
      vendor: newVendorName.trim(),
      date: poDate || new Date().toISOString().split("T")[0],
      dueDate: poDueDate || new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0],
      warehouse: newWarehouse,
      total: grandTotal,
      paid: 0,
      status: newType === "Purchase Request" ? "Menunggu Approval" : "Belum Dibayar",
      description: poDescription.trim() || undefined,
      items: validItems.length > 0 ? validItems : undefined,
    };

    setDocs([created, ...safeDocs]);
    setAuditLogs([
      {
        time: "Baru saja",
        user: authorizedRecord?.name || "Carlos Susanto",
        action: `PO Pembelian Baru: ${created.number} (${created.vendor}) senilai ${formatIDR(
          created.total
        )} [Barang: ${itemsSummary || "Item pengadaan umum"}]`,
        module: "Pembelian",
      },
      ...auditLogs,
    ]);
    setCreateOpen(false);
    setNewVendorName("");
    setVendorSearchQuery("");
    setVendorDropdownOpen(false);
    setIsManualVendorInput(false);
    setPoDescription("");
    setNewSubtotal(0);
    setPpnRate(11);
    setLineItems([
      {
        id: "li-1",
        catalogId: "cat-001",
        name: "Resin HDPE Film Grade HF7000",
        sku: "INV-PL-001",
        category: "Bahan Baku Plastik",
        qty: 2500,
        unit: "Kg",
        price: 20000,
        notes: "",
      },
    ]);
    notify(`${created.number} (${created.vendor}) berhasil disimpan (Tanggal: ${created.date}) ke sistem.`);
  };

  const handlePaymentConfirm = (data: PaymentConfirmData) => {
    if (!payDoc || data.amount <= 0) return;

    const actualPay = data.amount;
    const newPaid = data.newPaid;
    const nextStatus = data.nextStatus;
    const cleanedNote = data.note.trim();

    // Deduct from bank account if selected
    if (data.accountId) {
      const selectedAcc = safeAccounts.find((a) => a.id === data.accountId);
      if (selectedAcc && selectedAcc.balanceBank < actualPay) {
        notify("Saldo rekening tidak mencukupi untuk pembayaran ini.");
        return;
      }

      setAccounts((prev) =>
        prev.map((a) =>
          a.id === data.accountId
            ? {
                ...a,
                balanceBank: a.balanceBank - actualPay,
                balanceBook: a.balanceBook - actualPay,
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
              ? `Pembayaran Lunas ${payDoc.number} kepada ${payDoc.vendor} (${cleanedNote})`
              : `Pembayaran Lunas ${payDoc.number} kepada ${payDoc.vendor}`
            : cleanedNote
            ? `Pembayaran Parsial ${payDoc.number} kepada ${payDoc.vendor} (${cleanedNote})`
            : `Pembayaran Parsial ${payDoc.number} kepada ${payDoc.vendor}`,
        amount: actualPay,
        direction: "DB",
        status: "Terekonsiliasi",
        matchedDoc: payDoc.number,
      };
      setMutations([newMut, ...safeMutations]);
    }

    setDocs((prev) =>
      prev.map((d) =>
        d.id === payDoc.id
          ? {
              ...d,
              paid: newPaid,
              status: nextStatus,
              paymentNote: cleanedNote || d.paymentNote,
            }
          : d
      )
    );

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
        action: `Bayar tagihan ${payDoc.number} (${payDoc.vendor}) senilai ${formatIDR(actualPay)} [${nextStatus}]${cleanedNote ? ` - Catatan: "${cleanedNote}"` : ""}`,
        module: "Pembelian",
      },
      ...auditLogs,
    ]);

    setPayDoc(null);
    notify(
      `Pembayaran ${formatIDR(actualPay)} untuk ${payDoc.number} berhasil dibukukan (${nextStatus}).`
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pembelian & Pengadaan"
        description="Purchase Request, PO, pengelolaan vendor master, faktur pembelian, dan pembayaran ke pemasok."
        actions={
          <div className="flex gap-2">
            <Link href="/vendor?new=1">
              <SecondaryButton>
                <Building2 className="h-4 w-4 text-blue-600" />
                <span>Tambah Vendor Baru</span>
              </SecondaryButton>
            </Link>
            <PrimaryButton onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Buat Pembelian Baru</span>
            </PrimaryButton>
          </div>
        }
      />

      {/* Dynamic KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Total Utang Pemasok (AP)"
          value={formatIDR(totalApBalance)}
          subtext={
            safeDocs.filter((d) => d.status !== "Lunas").length > 0
              ? `${safeDocs.filter((d) => d.status !== "Lunas").length} tagihan belum lunas`
              : "Tidak ada utang aktif"
          }
          tone="sky"
        />
        <StatTile
          label="Tagihan Jatuh Tempo"
          value={formatIDR(overdueApBalance)}
          subtext={
            overdueApBalance > 0
              ? `${safeDocs.filter((d) => d.status === "Jatuh Tempo").length} tagihan lewat tempo`
              : "Tidak ada tagihan jatuh tempo"
          }
          tone="warning"
        />
        <StatTile
          label="Menunggu Persetujuan"
          value={`${pendingApprovalCount} PR / PO`}
          subtext={
            pendingApprovalCount > 0 ? "Perlu approval" : "Semua pengajuan telah disetujui"
          }
          tone="neutral"
        />
        <StatTile
          label="Total Vendor Terdaftar"
          value={`${safeVendors.length} Vendor`}
          subtext="Pemasok bahan baku & jasa aktif"
          tone="positive"
        />
      </div>

      <Tabs
        active={tab === "vendor" ? "vendor-list" : tab}
        onChange={(val) => setTab(val as any)}
        items={[
          { id: "semua", label: "Semua Tagihan", count: safeDocs.length },
          { id: "po-pr", label: "PO & PR" },
          {
            id: "approval",
            label: "Menunggu Approval",
            count: pendingApprovalCount,
          },
          { id: "debit", label: "Debit Memo & Retur" },
          { id: "items", label: "Katalog Barang", count: safeCatalog.length },
          { id: "vendor-list", label: "Daftar Vendor", count: safeVendors.length },
        ]}
      />

      {/* DEDICATED TAB: DAFTAR & MASTER VENDOR (FULL CUD) */}
      {(tab === "vendor" || tab === "vendor-list") && (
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
              <div className="flex items-center gap-2">
                <Link href="/vendor">
                  <SecondaryButton>
                    <Building2 className="h-4 w-4 text-blue-600" />
                    <span>Buka Halaman Vendor</span>
                  </SecondaryButton>
                </Link>
                <PrimaryButton onClick={() => setAddVendorModalOpen(true)}>
                  <Plus className="h-4 w-4" />
                  <span>+ Daftarkan Vendor Baru</span>
                </PrimaryButton>
              </div>
            </div>

            {/* Vendor Stats Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <div className="text-[11px] font-semibold text-slate-500">Total Vendor</div>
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
                  value={vendorSearch}
                  onChange={(e) => setVendorSearch(e.target.value)}
                  placeholder="Cari nama vendor, kode, telepon, bank..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none shadow-2xs"
                />
                {vendorSearch && (
                  <button
                    type="button"
                    onClick={() => setVendorSearch("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <select
                value={vendorCategoryFilter}
                onChange={(e) => setVendorCategoryFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:outline-none shadow-2xs"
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
                value={vendorStatusFilter}
                onChange={(e) => setVendorStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:outline-none shadow-2xs"
              >
                <option value="semua">Semua Status</option>
                <option value="Aktif">Aktif</option>
                <option value="Nonaktif">Nonaktif</option>
              </select>

              {(vendorSearch || vendorCategoryFilter !== "semua" || vendorStatusFilter !== "semua") && (
                <button
                  type="button"
                  onClick={() => {
                    setVendorSearch("");
                    setVendorCategoryFilter("semua");
                    setVendorStatusFilter("semua");
                  }}
                  className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200 hover:text-slate-900 transition-colors"
                >
                  Reset Filter
                </button>
              )}

              <span className="ml-auto text-xs text-slate-400 font-medium">
                Menampilkan {filteredVendors.length} dari {safeVendors.length} vendor
              </span>
            </div>
          </div>

          {/* Vendor Table View */}
          {safeVendors.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={Building2}
                title="Belum ada vendor terdaftar"
                description="Tambahkan vendor atau supplier bahan baku untuk mencatat tagihan dan Purchase Order secara terstruktur."
                action={
                  <PrimaryButton onClick={() => setAddVendorModalOpen(true)}>
                    <Plus className="h-4 w-4" />
                    <span>Daftarkan Vendor Pertama</span>
                  </PrimaryButton>
                }
              />
            </div>
          ) : filteredVendors.length === 0 ? (
            <div className="p-8 text-center">
              <Search className="h-8 w-8 mx-auto text-slate-300 mb-2" />
              <div className="text-sm font-bold text-slate-800">Tidak ada vendor yang cocok</div>
              <p className="mt-1 text-xs text-slate-500">
                Coba sesuaikan kata kunci pencarian atau ubah filter kategori/status di atas.
              </p>
              <button
                type="button"
                onClick={() => {
                  setVendorSearch("");
                  setVendorCategoryFilter("semua");
                  setVendorStatusFilter("semua");
                }}
                className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline"
              >
                <span>Hapus Filter</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">Kode & Nama Vendor</th>
                    <th className="px-6 py-3.5">Kategori</th>
                    <th className="px-6 py-3.5">Kontak & Telepon</th>
                    <th className="px-6 py-3.5">Rekening Bank</th>
                    <th className="px-6 py-3.5">Termin Bayar</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Aksi CUD</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredVendors.map((v) => (
                    <tr key={v.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700 font-bold text-xs">
                            {v.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900">{v.name}</div>
                            <div className="num text-xs font-semibold text-blue-600">{v.code}</div>
                            {v.npwp && (
                              <div className="text-[10px] text-slate-400">NPWP: {v.npwp}</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                          {v.category || "Umum"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-600">
                        <div className="font-medium text-slate-800">{v.phone || "-"}</div>
                        <div className="text-slate-400 truncate max-w-[160px]">{v.email || "-"}</div>
                        {v.address && (
                          <div className="text-[10px] text-slate-400 truncate max-w-[160px]" title={v.address}>
                            {v.address}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-600">
                        {v.bankName ? (
                          <>
                            <div className="font-semibold text-slate-800">{v.bankName}</div>
                            <div className="num text-slate-600 font-mono text-[11px]">{v.bankAccount || "-"}</div>
                            <div className="text-[10px] text-slate-400 truncate max-w-[140px]">a/n {v.bankHolder || v.name}</div>
                          </>
                        ) : (
                          <span className="text-slate-400 italic">Belum diisi</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-xs font-semibold text-slate-700">
                        <span className="rounded-md bg-purple-50 border border-purple-200 px-2 py-0.5 text-purple-700 font-mono text-[11px]">
                          {v.paymentTerm || "Net 30"}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={v.status} />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Detail Button */}
                          <button
                            type="button"
                            onClick={() => setSelectedVendorDetail(v)}
                            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-blue-600 hover:bg-blue-50 transition-colors shadow-2xs"
                            title="Lihat Detail Profil Vendor"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Detail</span>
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

      {/* DEDICATED TAB 2: TAMBAH VENDOR BARU (FORM CUD: CREATE) */}
      {tab === "vendor-add" && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 mb-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setTab("vendor-list")}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors shadow-2xs"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Kembali ke Daftar Vendor</span>
              </button>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Formulir Pendaftaran Vendor Baru
                </h2>
                <p className="text-xs text-slate-500">
                  Lengkapi data legalitas, kontak, dan rekening bank vendor untuk penerbitan PO & faktur pembelian.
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
                    value={vndPhone}
                    onChange={(e) => setVndPhone(e.target.value)}
                    placeholder="Contoh: 0812-9876-5432 / (021) 8980-1234"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Resmi Penagihan & Sales
                  </label>
                  <input
                    type="email"
                    value={vndEmail}
                    onChange={(e) => setVndEmail(e.target.value)}
                    placeholder="finance@vendor.co.id"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Alamat Lengkap Pabrik / Kantor Cabang
                  </label>
                  <input
                    type="text"
                    value={vndAddress}
                    onChange={(e) => setVndAddress(e.target.value)}
                    placeholder="Kawasan Industri MM2100 Blok C-12, Cikarang Barat, Bekasi, Jawa Barat"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Bagian 3: Finansial & Rekening Pembayaran */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 border-b border-slate-200/80 pb-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white text-[10px]">3</span>
                <span>Rekening Bank & Syarat Pembayaran (Term of Payment)</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Bank *
                  </label>
                  <input
                    type="text"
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
                    value={vndBankAccount}
                    onChange={(e) => setVndBankAccount(e.target.value)}
                    placeholder="5012-3456-78"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Atas Nama Rekening (Holder) *
                  </label>
                  <input
                    type="text"
                    value={vndBankHolder}
                    onChange={(e) => setVndBankHolder(e.target.value)}
                    placeholder="PT Chandra Asri Petrochemical"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Termin Pembayaran (Term of Payment / TOP) *
                  </label>
                  <select
                    value={vndPaymentTerm}
                    onChange={(e) => setVndPaymentTerm(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="COD / Tunai">COD (Cash on Delivery) - Bayar Saat Barang Diterima</option>
                    <option value="Net 15">Net 15 Hari (Tempo 15 hari kalender)</option>
                    <option value="Net 30">Net 30 Hari (Tempo 30 hari kalender - Standar Pabrik)</option>
                    <option value="Net 60">Net 60 Hari (Tempo 60 hari kalender)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Bagian 4: Catatan Khusus */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Catatan Kemitraan & Ketentuan Khusus (SOP)
              </label>
              <textarea
                rows={2}
                value={vndNotes}
                onChange={(e) => setVndNotes(e.target.value)}
                placeholder="Contoh: Lead time pengiriman 3 hari kerja, minimal order 10 ton resin, kontak PIC gudang Pak Bambang 0811..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-3">
              <SecondaryButton onClick={() => setTab("vendor-list")}>
                Batal / Kembali
              </SecondaryButton>
              <PrimaryButton type="submit">
                <Save className="h-4 w-4" />
                <span>Simpan Vendor Baru</span>
              </PrimaryButton>
            </div>
          </form>
        </Card>
      )}

      {/* DEDICATED TAB: KATALOG MASTER BARANG & INVENTARIS PENGADAAN (FULL CUD) */}
      {tab === "items" && (
        <Card padding={false}>
          {/* Header & Filter Toolbar */}
          <div className="border-b border-slate-100 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Package className="h-5 w-5 text-emerald-600" />
                  <span>Master Katalog Barang & Inventaris Pengadaan</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Daftar bahan baku biji plastik, masterbatch pewarna, kemasan, sparepart mesin, dan utilitas pabrik dengan harga standar dan stok gudang.
                </p>
              </div>
              <PrimaryButton onClick={() => setAddCatalogModalOpen(true)}>
                <Plus className="h-4 w-4" />
                <span>+ Tambah Barang Inventaris</span>
              </PrimaryButton>
            </div>

            {/* Catalog Stats Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <div className="text-[11px] font-semibold text-slate-500">Total Jenis Barang</div>
                <div className="text-lg font-bold text-slate-900 mt-0.5">{safeCatalog.length} SKU</div>
              </div>
              <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-3">
                <div className="text-[11px] font-semibold text-blue-700">Bahan Baku Resin</div>
                <div className="text-lg font-bold text-blue-900 mt-0.5">
                  {safeCatalog.filter((c) => c.category === "Bahan Baku Plastik").length}
                </div>
              </div>
              <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-3">
                <div className="text-[11px] font-semibold text-amber-700">Stok Menipis / Kritis</div>
                <div className="text-lg font-bold text-amber-900 mt-0.5">
                  {safeCatalog.filter((c) => c.status === "Menipis" || c.status === "Habis").length}
                </div>
              </div>
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3">
                <div className="text-[11px] font-semibold text-emerald-700">Total Nilai Estimasi Stok</div>
                <div className="text-sm font-bold text-emerald-900 mt-1 num">
                  {formatIDR(
                    safeCatalog.reduce(
                      (sum, item) => sum + (item.stock || 0) * (item.standardPrice || 0),
                      0
                    )
                  )}
                </div>
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <div className="relative flex-1 min-w-[200px] max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder="Cari SKU, nama barang, vendor..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none shadow-2xs"
                />
                {catalogSearch && (
                  <button
                    type="button"
                    onClick={() => setCatalogSearch("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <select
                value={catalogCategoryFilter}
                onChange={(e) => setCatalogCategoryFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:outline-none shadow-2xs"
              >
                <option value="semua">Semua Kategori</option>
                <option value="Bahan Baku Plastik">Bahan Baku Plastik</option>
                <option value="Additive & Pewarna">Additive & Pewarna</option>
                <option value="Kemasan & Packaging">Kemasan & Packaging</option>
                <option value="Sparepart & Mesin">Sparepart & Mesin</option>
                <option value="Utilitas & Operasional">Utilitas & Operasional</option>
              </select>

              <select
                value={catalogStatusFilter}
                onChange={(e) => setCatalogStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:outline-none shadow-2xs"
              >
                <option value="semua">Semua Status Stok</option>
                <option value="Tersedia">Tersedia (Aman)</option>
                <option value="Menipis">Menipis (Perlu Restock)</option>
                <option value="Habis">Habis (0 Stok)</option>
              </select>

              {(catalogSearch || catalogCategoryFilter !== "semua" || catalogStatusFilter !== "semua") && (
                <button
                  type="button"
                  onClick={() => {
                    setCatalogSearch("");
                    setCatalogCategoryFilter("semua");
                    setCatalogStatusFilter("semua");
                  }}
                  className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200 hover:text-slate-900 transition-colors"
                >
                  Reset Filter
                </button>
              )}

              <span className="ml-auto text-xs text-slate-400 font-medium">
                Menampilkan {filteredCatalog.length} dari {safeCatalog.length} barang
              </span>
            </div>
          </div>

          {/* Catalog Table */}
          {safeCatalog.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={Package}
                title="Katalog barang masih kosong"
                description="Tambahkan master barang atau bahan baku agar dapat langsung dipilih secara cepat saat membuat Purchase Order."
                action={
                  <PrimaryButton onClick={() => setAddCatalogModalOpen(true)}>
                    <Plus className="h-4 w-4" />
                    <span>+ Tambah Barang Pertama</span>
                  </PrimaryButton>
                }
              />
            </div>
          ) : filteredCatalog.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Tidak ada barang inventaris yang cocok dengan kriteria pencarian / filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">SKU & Nama Barang</th>
                    <th className="px-5 py-3.5">Kategori</th>
                    <th className="px-5 py-3.5">Harga Standar DPP</th>
                    <th className="px-5 py-3.5">Stok Saat Ini</th>
                    <th className="px-5 py-3.5">Status Stok</th>
                    <th className="px-5 py-3.5">Vendor Rekanan</th>
                    <th className="px-5 py-3.5 text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCatalog.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700 border border-slate-200">
                            {item.sku}
                          </span>
                          <span className="font-bold text-slate-900">{item.name}</span>
                        </div>
                        {item.description && (
                          <div className="text-[11px] text-slate-500 mt-1 max-w-sm line-clamp-1">
                            {item.description}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          item.category === "Bahan Baku Plastik"
                            ? "bg-blue-50 text-blue-700 border border-blue-200"
                            : item.category === "Additive & Pewarna"
                            ? "bg-purple-50 text-purple-700 border border-purple-200"
                            : item.category === "Kemasan & Packaging"
                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                            : item.category === "Sparepart & Mesin"
                            ? "bg-rose-50 text-rose-700 border border-rose-200"
                            : "bg-slate-100 text-slate-700 border border-slate-200"
                        }`}>
                          {item.category}
                        </span>
                      </td>
                      <td className="px-5 py-4 num text-xs font-bold text-slate-900">
                        {formatIDR(item.standardPrice)}
                        <span className="text-slate-400 font-normal ml-1">/ {item.unit}</span>
                      </td>
                      <td className="px-5 py-4 num text-xs">
                        <div className="font-bold text-slate-900">
                          {item.stock.toLocaleString("id-ID")} {item.unit}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Min: {item.minStock.toLocaleString("id-ID")} {item.unit}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          item.status === "Tersedia"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : item.status === "Menipis"
                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                            : "bg-rose-50 text-rose-700 border border-rose-200"
                        }`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${
                            item.status === "Tersedia"
                              ? "bg-emerald-500"
                              : item.status === "Menipis"
                              ? "bg-amber-500"
                              : "bg-rose-500"
                          }`} />
                          {item.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs font-medium text-slate-600">
                        {item.defaultVendor || "-"}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEditCatalogItem(item)}
                            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
                            title="Edit Data Barang"
                          >
                            <Edit3 className="h-3 w-3 text-slate-600" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCatalogItem(item.id, item.name)}
                            className="rounded-lg border border-slate-200 p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shadow-2xs"
                            title="Hapus dari Master"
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

      {/* REGULAR VIEW: PURCHASE DOCUMENTS TABLE (SEMUA, PO/PR, APPROVAL, DEBIT) */}
      {tab !== "vendor" && tab !== "vendor-list" && tab !== "vendor-add" && tab !== "items" && (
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
                  placeholder="Cari vendor atau nomor PO..."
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
                <option value="Terbayar Sebagian">Terbayar Sebagian</option>
                <option value="Belum Dibayar">Belum Dibayar</option>
                <option value="Menunggu Approval">Menunggu Approval</option>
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
              <span>Log Aktivitas Pembelian</span>
            </SecondaryButton>
          </div>

          {filtered.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={Plus}
                title="Belum ada transaksi pembelian"
                description="Catat Purchase Request atau Purchase Order untuk mulai mengelola pengadaan bahan baku dan tagihan pemasok."
                action={
                  <PrimaryButton onClick={() => setCreateOpen(true)}>
                    <Plus className="h-4 w-4" />
                    <span>Buat Pembelian Pertama</span>
                  </PrimaryButton>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">Nomor & Dokumen</th>
                    <th className="px-6 py-3.5">Pemasok (Vendor)</th>
                    <th className="px-6 py-3.5">Gudang</th>
                    <th className="px-6 py-3.5">Tanggal / Tempo</th>
                    <th className="px-6 py-3.5 text-right">Total Nilai</th>
                    <th className="px-6 py-3.5 text-right">Sisa Utang</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((doc) => (
                    <tr key={doc.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-6 py-4">
                        <Link
                          href={`/dokumen?id=${encodeURIComponent(doc.number)}`}
                          className="text-left group block"
                          title="Buka halaman penuh & cetak dokumen pembelian"
                        >
                          <div className="num font-bold text-blue-600 group-hover:text-blue-800 group-hover:underline flex items-center gap-1">
                            <span>{doc.number}</span>
                            <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                          <div className="text-[11px] text-slate-400">{doc.type}</div>
                        </Link>
                      </td>
                      <td className="px-6 py-4 font-bold text-slate-900">
                        <div>{doc.vendor}</div>
                        {doc.description && (
                          <Link
                            href={`/dokumen?id=${encodeURIComponent(doc.number)}`}
                            className="mt-1 flex items-center gap-1.5 text-[11px] font-normal text-slate-500 hover:text-blue-600 transition-colors text-left group"
                            title="Buka halaman penuh rincian dokumen"
                          >
                            <FileText className="h-3 w-3 text-slate-400 group-hover:text-blue-500 shrink-0" />
                            <span className="line-clamp-1 max-w-[260px] text-slate-600 group-hover:text-blue-600 group-hover:underline">
                              {doc.description}
                            </span>
                          </Link>
                        )}
                        {doc.items && doc.items.length > 0 && (
                          <Link
                            href={`/dokumen?id=${encodeURIComponent(doc.number)}`}
                            className="mt-1 flex flex-wrap gap-1 cursor-pointer group"
                            title="Klik untuk membuka halaman rincian barang"
                          >
                            {doc.items.slice(0, 2).map((it, idx) => (
                              <span
                                key={idx}
                                className="inline-flex items-center gap-1 rounded bg-slate-100 group-hover:bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-700 group-hover:text-blue-700 border border-slate-200 group-hover:border-blue-200 transition-colors"
                              >
                                <Package className="h-2.5 w-2.5 text-blue-600" />
                                <span>
                                  {it.qty.toLocaleString("id-ID")} {it.unit} {it.name}
                                </span>
                              </span>
                            ))}
                            {doc.items.length > 2 && (
                              <span className="inline-flex items-center rounded bg-slate-100 group-hover:bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 group-hover:text-blue-600 border border-slate-200 group-hover:border-blue-200 transition-colors">
                                +{doc.items.length - 2} barang lain
                              </span>
                            )}
                          </Link>
                        )}
                      </td>
                      <td className="px-6 py-4 text-xs font-medium text-slate-600">
                        {doc.warehouse}
                      </td>
                      <td className="num px-6 py-4 text-xs text-slate-600">
                        <div>{doc.date}</div>
                        <div className="text-slate-400">Tempo: {doc.dueDate}</div>
                      </td>
                      <td className="num px-6 py-4 text-right font-bold text-slate-900">
                        {formatIDR(doc.total)}
                      </td>
                      <td className="num px-6 py-4 text-right font-bold text-slate-900">
                        {formatIDR(Math.max(0, doc.total - doc.paid))}
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={doc.status} />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {doc.status === "Menunggu Approval" ? (
                            canApprove ? (
                              <div className="flex items-center gap-1">
                                <PrimaryButton
                                  className="px-2.5 py-1 text-xs bg-emerald-600 hover:bg-emerald-700"
                                  onClick={() => handleApprovePurchase(doc.id)}
                                >
                                  <Check className="h-3 w-3" />
                                  <span>Setujui</span>
                                </PrimaryButton>
                                <button
                                  type="button"
                                  onClick={() => handleRejectPurchase(doc.id)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
                                  title="Tolak Dokumen"
                                >
                                  <X className="h-3 w-3" />
                                  <span>Tolak</span>
                                </button>
                              </div>
                            ) : (
                              <span
                                title="Peran Anda tidak memiliki hak approval (Staff CUD tanpa approve - hanya Manager & Owner)"
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-400 cursor-not-allowed"
                              >
                                <Lock className="h-3 w-3" />
                                <span>Perlu Approval</span>
                              </span>
                            )
                          ) : doc.status !== "Lunas" ? (
                            <PrimaryButton
                              className="px-2.5 py-1 text-xs"
                              onClick={() => {
                                setPayDoc(doc);
                              }}
                            >
                              <CreditCard className="h-3 w-3" />
                              <span>{doc.paid > 0 ? "Lanjut Bayar" : "Bayar"}</span>
                            </PrimaryButton>
                          ) : (
                            <span className="text-xs font-bold text-emerald-600 px-1">
                              Lunas
                            </span>
                          )}

                          <Link
                            href={`/dokumen?id=${encodeURIComponent(doc.number)}`}
                            className="rounded-lg border border-slate-200 p-1 text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors shadow-2xs inline-flex items-center justify-center"
                            title="Buka Halaman Rincian & Cetak Dokumen"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Link>

                          <button
                            type="button"
                            onClick={() => handleDeletePurchase(doc.id, doc.number)}
                            className="rounded-lg border border-slate-200 p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shadow-2xs"
                            title="Hapus Dokumen"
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

      {/* SlideDrawer: Buat Pembelian Baru dengan Parameter Vendor & PPN Dinamis */}
      <SlideDrawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Buat Pembelian Baru"
        subtitle="Pilih vendor parameter dan atur tarif PPN sesuai kebutuhan"
      >
        <form onSubmit={handleCreatePurchase} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700">
              Tipe Dokumen Pengadaan
            </label>
            <select
              value={newType}
              onChange={(e) =>
                setNewType(e.target.value as PurchaseDoc["type"])
              }
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            >
              <option value="Purchase Order">Purchase Order (PO)</option>
              <option value="Purchase Request">Purchase Request (PR)</option>
              <option value="Faktur Pembelian">Faktur Pembelian Langsung</option>
              <option value="Debit Memo">Debit Memo / Retur</option>
            </select>
          </div>

          {/* Vendor Parameter Selector with Searchable Combobox & Manual Input */}
          <div ref={vendorComboboxRef} className="relative">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <span>Pemasok (Vendor) *</span>
                {newVendorName && (
                  <span className="text-[10px] text-emerald-700 bg-emerald-50 font-semibold px-2 py-0.5 rounded-full border border-emerald-200">
                    Terpilih
                  </span>
                )}
              </label>
              <div className="flex items-center gap-2">
                {!newVendorName && (
                  <div className="flex items-center rounded-lg bg-slate-100 p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        setIsManualVendorInput(false);
                        setVendorDropdownOpen(true);
                      }}
                      className={`px-2 py-0.5 rounded-md font-medium transition-all ${
                        !isManualVendorInput
                          ? "bg-white text-blue-600 shadow-xs font-semibold"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Cari dari Daftar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsManualVendorInput(true);
                        setVendorDropdownOpen(false);
                      }}
                      className={`px-2 py-0.5 rounded-md font-medium transition-all ${
                        isManualVendorInput
                          ? "bg-white text-blue-600 shadow-xs font-semibold"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Ketik Bebas Manual
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (vendorSearchQuery.trim()) {
                      setVndName(vendorSearchQuery.trim());
                    }
                    setAddVendorModalOpen(true);
                  }}
                  className="text-[11px] font-semibold text-blue-600 hover:underline flex items-center gap-1"
                >
                  <Plus className="h-3 w-3" />
                  <span>Tambah Vendor Baru</span>
                </button>
              </div>
            </div>

            {/* Hidden native input for form validation */}
            <input
              type="text"
              className="sr-only"
              tabIndex={-1}
              required
              value={newVendorName}
              onChange={() => {}}
            />

            {/* Case 1: Vendor has been selected */}
            {newVendorName ? (
              <div className="flex items-center justify-between p-2.5 rounded-xl border border-blue-200 bg-blue-50/70 shadow-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-8 w-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Building2 className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-xs text-slate-900 truncate">
                        {newVendorName}
                      </span>
                      {(() => {
                        const matched = safeVendors.find(
                          (v) => v.name.toLowerCase() === newVendorName.toLowerCase()
                        );
                        if (matched) {
                          return (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-blue-100 text-blue-700 font-semibold shrink-0">
                              Master ({matched.category || "Umum"})
                            </span>
                          );
                        }
                        return (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 font-semibold shrink-0">
                            Vendor Manual / Bebas
                          </span>
                        );
                      })()}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {(() => {
                        const matched = safeVendors.find(
                          (v) => v.name.toLowerCase() === newVendorName.toLowerCase()
                        );
                        if (matched) {
                          return `Kode: ${matched.code || "-"} • Termin: ${matched.paymentTerm || "Net 30"}${
                            matched.phone ? ` • Telp: ${matched.phone}` : ""
                          }`;
                        }
                        return "Nama vendor manual pada transaksi ini (tidak tersimpan di master)";
                      })()}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setNewVendorName("");
                    setVendorSearchQuery("");
                    setVendorDropdownOpen(true);
                  }}
                  className="flex items-center gap-1 text-xs text-slate-600 hover:text-rose-600 hover:bg-rose-50 px-2.5 py-1 rounded-lg border border-slate-200 hover:border-rose-200 transition-colors ml-2 shrink-0 font-medium"
                  title="Ganti vendor"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Ganti</span>
                </button>
              </div>
            ) : isManualVendorInput ? (
              /* Case 2: Manual input mode */
              <div>
                <div className="relative">
                  <input
                    type="text"
                    value={newVendorName}
                    onChange={(e) => setNewVendorName(e.target.value)}
                    placeholder="Ketik nama vendor bebas / toko non-rekanan..."
                    autoFocus
                    required
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none shadow-xs"
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                  <span>💡 Vendor manual akan tersimpan langsung di dokumen ini.</span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsManualVendorInput(false);
                      setVendorDropdownOpen(true);
                    }}
                    className="text-blue-600 hover:underline font-medium"
                  >
                    Beralih ke Cari Vendor Master
                  </button>
                </div>
              </div>
            ) : (
              /* Case 3: Searchable Combobox mode */
              <div className="relative">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={vendorSearchQuery}
                    onChange={(e) => {
                      setVendorSearchQuery(e.target.value);
                      setVendorDropdownOpen(true);
                    }}
                    onFocus={() => setVendorDropdownOpen(true)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        if (vendorSearchQuery.trim()) {
                          if (searchedVendors.length === 1) {
                            setNewVendorName(searchedVendors[0].name);
                          } else {
                            setNewVendorName(vendorSearchQuery.trim());
                          }
                          setVendorDropdownOpen(false);
                        }
                      }
                    }}
                    placeholder={
                      safeVendors.length > 0
                        ? `Cari dari ${safeVendors.length} vendor atau ketik nama baru...`
                        : "Ketik nama vendor baru..."
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-20 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none shadow-xs"
                  />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    {vendorSearchQuery && (
                      <button
                        type="button"
                        onClick={() => {
                          setVendorSearchQuery("");
                        }}
                        className="p-1 rounded-md text-slate-400 hover:text-slate-600"
                        title="Hapus pencarian"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setVendorDropdownOpen((prev) => !prev)}
                      className="px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 bg-slate-100 hover:bg-slate-200 rounded"
                    >
                      {vendorDropdownOpen ? "Tutup" : "Daftar"}
                    </button>
                  </div>
                </div>

                {/* Combobox Dropdown Popover */}
                {vendorDropdownOpen && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden animate-scale-in">
                    {/* Header info */}
                    <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-[11px] font-semibold text-slate-500">
                      <span>
                        {vendorSearchQuery.trim()
                          ? `Hasil Pencarian (${searchedVendors.length})`
                          : `Daftar Rekanan Vendor (${safeVendors.length})`}
                      </span>
                      <span className="text-[10px] text-slate-400">Tekan Enter atau klik untuk pilih</span>
                    </div>

                    <div className="max-h-56 overflow-y-auto p-1 divide-y divide-slate-50">
                      {/* Quick action: use typed query as manual vendor */}
                      {vendorSearchQuery.trim() && (
                        <div className="p-2 mb-1 bg-amber-50/80 border border-amber-200/90 rounded-lg flex flex-col gap-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-amber-950">
                              Ketik Manual &ldquo;{vendorSearchQuery.trim()}&rdquo;
                            </span>
                            <span className="text-[10px] bg-amber-200 text-amber-900 px-1.5 py-0.5 rounded font-semibold">
                              Non-Master
                            </span>
                          </div>
                          <p className="text-[10px] text-amber-800 leading-tight">
                            Gunakan nama ini langsung pada transaksi tanpa mendaftarkannya ke database master.
                          </p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                setNewVendorName(vendorSearchQuery.trim());
                                setVendorDropdownOpen(false);
                              }}
                              className="px-2.5 py-1 text-[11px] font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-md transition-colors"
                            >
                              ✓ Gunakan Nama Manual Ini
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setVndName(vendorSearchQuery.trim());
                                setAddVendorModalOpen(true);
                              }}
                              className="px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 rounded-md border border-amber-300 transition-colors"
                            >
                              + Daftarkan Resmi ke Master
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Matching Vendors List */}
                      {searchedVendors.length > 0 ? (
                        searchedVendors.map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => {
                              setNewVendorName(v.name);
                              setVendorSearchQuery("");
                              setVendorDropdownOpen(false);
                            }}
                            className="w-full text-left p-2 hover:bg-blue-50/70 rounded-lg transition-colors flex items-center justify-between group"
                          >
                            <div className="min-w-0 pr-2">
                              <div className="font-semibold text-xs text-slate-900 group-hover:text-blue-600 transition-colors flex items-center gap-1.5">
                                <Building2 className="h-3 w-3 text-slate-400 group-hover:text-blue-500 shrink-0" />
                                <span className="truncate">{v.name}</span>
                              </div>
                              <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-slate-500">
                                <span className="font-mono text-slate-400">{v.code}</span>
                                <span>•</span>
                                <span className="px-1.5 py-0.2 rounded bg-slate-100 text-slate-700 font-medium">
                                  {v.category || "Umum"}
                                </span>
                                <span>•</span>
                                <span className="text-slate-600">
                                  Term: {v.paymentTerm || "Net 30"}
                                </span>
                              </div>
                            </div>
                            <span className="text-[11px] text-blue-600 opacity-0 group-hover:opacity-100 font-semibold shrink-0">
                              Pilih →
                            </span>
                          </button>
                        ))
                      ) : (
                        !vendorSearchQuery.trim() && (
                          <div className="p-4 text-center text-xs text-slate-400">
                            Belum ada master vendor terdaftar.
                          </div>
                        )
                      )}

                      {/* If searched and no vendors matched */}
                      {vendorSearchQuery.trim() && searchedVendors.length === 0 && (
                        <div className="p-3 text-center text-xs text-slate-500">
                          <p className="font-medium text-slate-700">
                            Tidak ada vendor terdaftar dengan kata kunci &ldquo;{vendorSearchQuery}&rdquo;
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Gunakan tombol kuning di atas untuk tetap memakai nama ini secara manual.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Gudang Tujuan Pengiriman
            </label>
            <select
              value={newWarehouse}
              onChange={(e) => setNewWarehouse(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            >
              <option value="Gudang Utama Jakarta">Gudang Utama Jakarta</option>
              <option value="Gudang Surabaya">Gudang Surabaya</option>
              <option value="Gudang Bandung">Gudang Bandung</option>
            </select>
          </div>

          {/* Custom Tanggal PO & Jatuh Tempo */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-purple-100 bg-purple-50/50 p-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold text-slate-700">
                  Tanggal PO *
                </label>
                <span className="text-[9px] text-purple-700 font-semibold bg-purple-100 px-1.5 py-0.5 rounded">
                  Bisa Diatur
                </span>
              </div>
              <DatePicker
                value={poDate}
                onChange={(d) => setPoDate(d)}
                placeholder="Pilih tanggal PO..."
                required
              />
              <span className="mt-1 block text-[10px] text-slate-500">Sesuaikan dengan nota fisik vendor</span>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold text-slate-700">
                  Tanggal Jatuh Tempo *
                </label>
                <span className="text-[10px] text-slate-400">Net 30 Hari</span>
              </div>
              <DatePicker
                value={poDueDate}
                onChange={(d) => setPoDueDate(d)}
                placeholder="Pilih tanggal tempo..."
                required
              />
              <span className="mt-1 block text-[10px] text-slate-500">Batas akhir pembayaran ke vendor</span>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Deskripsi Pengadaan / Keperluan Pembelian
            </label>
            <textarea
              rows={2}
              value={poDescription}
              onChange={(e) => setPoDescription(e.target.value)}
              placeholder="Contoh: Pengadaan bahan baku resin HDPE untuk target produksi kantong kresek batch 2..."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          {/* Rincian Barang yang Dipesan (Line Items) */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Package className="h-4 w-4 text-blue-600" />
                  <span>Daftar Barang yang Dipesan ({lineItems.length} Item)</span>
                </label>
                <p className="text-[11px] text-slate-500">
                  Pilih dari inventaris untuk auto-fill harga & satuan, atau ketik barang kustom secara bebas.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddLineItem}
                className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 transition-colors shadow-2xs"
              >
                <Plus className="h-3 w-3" />
                <span>Tambah Baris</span>
              </button>
            </div>

            <div className="space-y-3">
              {lineItems.map((item, idx) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-white p-3 space-y-2.5 shadow-2xs"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="flex items-center gap-1 text-[11px] font-bold text-slate-700">
                      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-slate-200 text-[10px] text-slate-800">
                        {idx + 1}
                      </span>
                      <span>Item #{idx + 1}</span>
                    </span>
                    {lineItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveLineItem(idx)}
                        className="text-slate-400 hover:text-rose-600 transition-colors p-0.5"
                        title="Hapus baris barang ini"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Dropdown Inventaris / Kustom */}
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                      Pilih dari Inventaris atau Kustom
                    </label>
                    <select
                      value={item.catalogId || (item.name ? "custom" : "")}
                      onChange={(e) => handleSelectCatalogItem(idx, e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                    >
                      <option value="">-- Pilih Barang dari Inventaris --</option>
                      <optgroup label="Katalog Inventaris Bahan & Barang">
                        {safeCatalog.map((c) => (
                          <option key={c.id} value={c.id}>
                            [{c.sku}] {c.name} - {formatIDR(c.standardPrice)}/{c.unit} (Stok: {c.stock} {c.unit})
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Opsi Lain">
                        <option value="custom">✨ Barang Kustom / Di Luar Katalog</option>
                      </optgroup>
                    </select>
                  </div>

                  {/* Name and Category */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div className="sm:col-span-2">
                      <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">
                        Nama Barang *
                      </label>
                      <input
                        type="text"
                        required
                        value={item.name}
                        onChange={(e) => handleUpdateLineItem(idx, "name", e.target.value)}
                        placeholder="Contoh: Biji Plastik HDPE Film Grade"
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">
                        Kategori
                      </label>
                      <select
                        value={item.category || "Bahan Baku Plastik"}
                        onChange={(e) => handleUpdateLineItem(idx, "category", e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                      >
                        <option value="Bahan Baku Plastik">Bahan Baku Plastik</option>
                        <option value="Additive & Pewarna">Additive & Pewarna</option>
                        <option value="Kemasan & Packaging">Kemasan & Packaging</option>
                        <option value="Sparepart & Mesin">Sparepart & Mesin</option>
                        <option value="Utilitas & Operasional">Utilitas & Operasional</option>
                      </select>
                    </div>
                  </div>

                  {/* Qty, Unit, Price, Total */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">
                        Jumlah (Qty) *
                      </label>
                      <input
                        type="number"
                        required
                        min={0.1}
                        step="any"
                        value={item.qty || ""}
                        onChange={(e) => handleUpdateLineItem(idx, "qty", Number(e.target.value))}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">
                        Satuan
                      </label>
                      <select
                        value={item.unit}
                        onChange={(e) => handleUpdateLineItem(idx, "unit", e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                      >
                        <option value="Kg">Kg</option>
                        <option value="Ton">Ton</option>
                        <option value="Sak">Sak (Bag)</option>
                        <option value="Pcs">Pcs</option>
                        <option value="Drum">Drum</option>
                        <option value="Roll">Roll</option>
                        <option value="Liter">Liter</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">
                        Harga Satuan DPP *
                      </label>
                      <input
                        type="number"
                        required
                        min={0}
                        value={item.price || ""}
                        onChange={(e) => handleUpdateLineItem(idx, "price", Number(e.target.value))}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">
                        Subtotal DPP
                      </label>
                      <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-900 num text-right">
                        {formatIDR((Number(item.qty) || 0) * (Number(item.price) || 0))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Checkbox auto save custom to catalog */}
            <div className="pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={saveCustomToCatalog}
                  onChange={(e) => setSaveCustomToCatalog(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Simpan barang kustom baru ke Katalog Inventaris secara otomatis</span>
              </label>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                Subtotal Akumulasi Nilai Pembelian DPP (IDR) *
              </label>
              <span className="text-[11px] text-blue-600 font-bold num">
                {formatIDR(effectiveSubtotal)}
              </span>
            </div>
            <input
              type="number"
              value={effectiveSubtotal || ""}
              readOnly
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none"
            />
            <span className="text-[10px] text-slate-400 mt-0.5 block">
              Dihitung otomatis dari akumulasi perkalian Qty × Harga Satuan pada daftar barang di atas.
            </span>
          </div>

          {/* Parameter PPN Dinamis (Default 11%) */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                Tarif PPN (%)
              </label>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setPpnRate(0)}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                    ppnRate === 0 ? "bg-blue-600 text-white" : "bg-white text-slate-600 border"
                  }`}
                >
                  0% (Non PPN)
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
                Nilai PPN: <b>{formatIDR(calculatedPpn)}</b>
              </span>
            </div>

            <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-xs font-bold text-slate-900">
              <span>Total Tagihan (DPP + PPN):</span>
              <span className="text-blue-600 num text-sm">{formatIDR(grandTotal)}</span>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
            <SecondaryButton onClick={() => setCreateOpen(false)}>
              Batal
            </SecondaryButton>
            <PrimaryButton type="submit">Simpan Pembelian</PrimaryButton>
          </div>
        </form>
      </SlideDrawer>

      {/* Modal: Tambah Vendor Baru (Detail Bisa Dilengkapi Nanti) */}
      <Modal
        open={addVendorModalOpen}
        onClose={() => setAddVendorModalOpen(false)}
        title="Tambah Vendor / Pemasok Baru"
        subtitle="Nama dan kode vendor wajib diisi, rincian profil dapat dilengkapi nanti"
      >
        <form onSubmit={handleSaveVendor} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="text-xs font-semibold text-slate-700">
                Nama Perusahaan Vendor *
              </label>
              <input
                type="text"
                required
                value={vndName}
                onChange={(e) => setVndName(e.target.value)}
                placeholder="Contoh: PT Polychem Indonesia Tbk"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Kode Vendor
              </label>
              <input
                type="text"
                value={vndCode}
                onChange={(e) => setVndCode(e.target.value)}
                placeholder={`VND-${String(safeVendors.length + 1).padStart(3, "0")}`}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Kategori Pengadaan
              </label>
              <select
                value={vndCategory}
                onChange={(e) => setVndCategory(e.target.value)}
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
              <label className="text-xs font-semibold text-slate-700">
                Termin Pembayaran (Term of Payment)
              </label>
              <select
                value={vndPaymentTerm}
                onChange={(e) => setVndPaymentTerm(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="COD / Tunai">COD (Cash on Delivery)</option>
                <option value="Net 15">Net 15 Hari</option>
                <option value="Net 30">Net 30 Hari</option>
                <option value="Net 60">Net 60 Hari</option>
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3 space-y-3">
            <div className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
              <span>Profil Kontak & Rekening Bank (Bisa Dilengkapi Nanti)</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-slate-500">No. Telepon / WA</label>
                <input
                  type="text"
                  value={vndPhone}
                  onChange={(e) => setVndPhone(e.target.value)}
                  placeholder="0812-3456-7890"
                  className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500">Email Vendor</label>
                <input
                  type="email"
                  value={vndEmail}
                  onChange={(e) => setVndEmail(e.target.value)}
                  placeholder="sales@vendor.com"
                  className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] text-slate-500">Nama Bank</label>
                <input
                  type="text"
                  value={vndBankName}
                  onChange={(e) => setVndBankName(e.target.value)}
                  placeholder="BCA / Mandiri"
                  className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500">No. Rekening</label>
                <input
                  type="text"
                  value={vndBankAccount}
                  onChange={(e) => setVndBankAccount(e.target.value)}
                  placeholder="5271-8899-00"
                  className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500">Atas Nama</label>
                <input
                  type="text"
                  value={vndBankHolder}
                  onChange={(e) => setVndBankHolder(e.target.value)}
                  placeholder="PT Vendor"
                  className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] text-slate-500">NPWP / Alamat Kantor</label>
              <input
                type="text"
                value={vndAddress}
                onChange={(e) => setVndAddress(e.target.value)}
                placeholder="Alamat kantor atau NPWP vendor"
                className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={() => setAddVendorModalOpen(false)}>
              Batal
            </SecondaryButton>
            <PrimaryButton type="submit">Simpan Vendor</PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Modal: Lihat Detail Profil Vendor */}
      {selectedVendorDetail && (
        <Modal
          open={Boolean(selectedVendorDetail)}
          onClose={() => setSelectedVendorDetail(null)}
          title={`Profil Vendor: ${selectedVendorDetail.name}`}
          subtitle={`Kode: ${selectedVendorDetail.code} · Kategori: ${selectedVendorDetail.category || "Umum"}`}
        >
          <div className="space-y-3.5 text-xs">
            <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <div className="text-[11px] text-slate-400">Telepon / WhatsApp</div>
                <div className="font-semibold text-slate-900 mt-0.5">{selectedVendorDetail.phone || "Belum diisi"}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Email</div>
                <div className="font-semibold text-slate-900 mt-0.5">{selectedVendorDetail.email || "Belum diisi"}</div>
              </div>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
              <div className="font-bold text-slate-800">Detail Rekening Bank Vendor</div>
              <div className="flex justify-between">
                <span className="text-slate-500">Bank:</span>
                <span className="font-semibold text-slate-900">{selectedVendorDetail.bankName || "-"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Nomor Rekening:</span>
                <span className="font-semibold num text-slate-900">{selectedVendorDetail.bankAccount || "-"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Atas Nama:</span>
                <span className="font-semibold text-slate-900">{selectedVendorDetail.bankHolder || "-"}</span>
              </div>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div className="text-[11px] text-slate-400">Termin Pembayaran</div>
              <div className="font-semibold text-blue-600 mt-0.5">{selectedVendorDetail.paymentTerm || "Net 30"}</div>
            </div>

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
              <PrimaryButton onClick={() => setSelectedVendorDetail(null)}>
                Tutup
              </PrimaryButton>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal: Edit Data Vendor (CUD: Update) */}
      {editingVendor && (
        <Modal
          open={Boolean(editingVendor)}
          onClose={() => setEditingVendor(null)}
          title={`Edit Profil Vendor: ${editingVendor.name}`}
          subtitle={`Kode: ${editingVendor.code} · Perbarui informasi master vendor`}
        >
          <form onSubmit={handleUpdateVendor} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Nama Vendor / Perusahaan *
                </label>
                <input
                  type="text"
                  required
                  value={editVndName}
                  onChange={(e) => setEditVndName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Kode Vendor
                </label>
                <input
                  type="text"
                  value={editVndCode}
                  onChange={(e) => setEditVndCode(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Kategori Pengadaan
                </label>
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
                <label className="text-xs font-semibold text-slate-700">
                  Status Vendor
                </label>
                <select
                  value={editVndStatus}
                  onChange={(e) => setEditVndStatus(e.target.value as any)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Nonaktif">Nonaktif</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Termin Pembayaran (TOP)
                </label>
                <select
                  value={editVndPaymentTerm}
                  onChange={(e) => setEditVndPaymentTerm(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                >
                  <option value="COD / Tunai">COD (Cash on Delivery)</option>
                  <option value="Net 15">Net 15 Hari</option>
                  <option value="Net 30">Net 30 Hari</option>
                  <option value="Net 60">Net 60 Hari</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  NPWP Perusahaan
                </label>
                <input
                  type="text"
                  value={editVndNpwp}
                  onChange={(e) => setEditVndNpwp(e.target.value)}
                  placeholder="01.234.567.8-012.000"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-3">
              <div className="text-[11px] font-bold text-slate-700">
                Kontak & Alamat Operasional
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-slate-500">No. Telepon / WA</label>
                  <input
                    type="text"
                    value={editVndPhone}
                    onChange={(e) => setEditVndPhone(e.target.value)}
                    className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500">Email Vendor</label>
                  <input
                    type="email"
                    value={editVndEmail}
                    onChange={(e) => setEditVndEmail(e.target.value)}
                    className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="text-[11px] text-slate-500">Alamat Kantor / Pabrik</label>
                <input
                  type="text"
                  value={editVndAddress}
                  onChange={(e) => setEditVndAddress(e.target.value)}
                  className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-3">
              <div className="text-[11px] font-bold text-slate-700">
                Rekening Bank Pembayaran
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[11px] text-slate-500">Nama Bank</label>
                  <input
                    type="text"
                    value={editVndBankName}
                    onChange={(e) => setEditVndBankName(e.target.value)}
                    placeholder="BCA / Mandiri"
                    className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500">Nomor Rekening</label>
                  <input
                    type="text"
                    value={editVndBankAccount}
                    onChange={(e) => setEditVndBankAccount(e.target.value)}
                    className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500">Atas Nama</label>
                  <input
                    type="text"
                    value={editVndBankHolder}
                    onChange={(e) => setEditVndBankHolder(e.target.value)}
                    className="mt-0.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">
                Catatan Operasional & SOP
              </label>
              <textarea
                rows={2}
                value={editVndNotes}
                onChange={(e) => setEditVndNotes(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <SecondaryButton onClick={() => setEditingVendor(null)}>
                Batal
              </SecondaryButton>
              <PrimaryButton type="submit">
                <Save className="h-3.5 w-3.5" />
                <span>Simpan Perubahan</span>
              </PrimaryButton>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Bayar Tagihan Pemasok (Mendukung Parsial / DP / Termin / Pelunasan) */}
      {payDoc && (
        <PaymentModal
          open={Boolean(payDoc)}
          onClose={() => setPayDoc(null)}
          docNumber={payDoc.number}
          partyName={payDoc.vendor}
          partyRole="Vendor / Pemasok"
          direction="out"
          total={payDoc.total}
          alreadyPaid={payDoc.paid || 0}
          bankAccounts={safeAccounts}
          initialNote={payDoc.paymentNote || ""}
          onConfirm={handlePaymentConfirm}
        />
      )}

      {/* Modal: Tambah Barang Inventaris Baru (CUD: Create) */}
      <Modal
        open={addCatalogModalOpen}
        onClose={() => setAddCatalogModalOpen(false)}
        title="Tambah Barang / Bahan Baku ke Master Inventaris"
        subtitle="Barang yang ditambahkan akan otomatis tersedia pada opsi pilihan saat membuat PO"
      >
        <form onSubmit={handleSaveCatalogItem} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-700">
                Nama Barang / Bahan Baku *
              </label>
              <input
                type="text"
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Contoh: Resin HDPE Film Grade HF7000"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Kode SKU
              </label>
              <input
                type="text"
                value={catSku}
                onChange={(e) => setCatSku(e.target.value)}
                placeholder="INV-PL-009"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Kategori Barang
              </label>
              <select
                value={catCategory}
                onChange={(e) => setCatCategory(e.target.value as PurchaseCatalogItem["category"])}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="Bahan Baku Plastik">Bahan Baku Plastik</option>
                <option value="Additive & Pewarna">Additive & Pewarna</option>
                <option value="Kemasan & Packaging">Kemasan & Packaging</option>
                <option value="Sparepart & Mesin">Sparepart & Mesin</option>
                <option value="Utilitas & Operasional">Utilitas & Operasional</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Satuan Ukuran
              </label>
              <select
                value={catUnit}
                onChange={(e) => setCatUnit(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="Kg">Kg</option>
                <option value="Ton">Ton</option>
                <option value="Sak">Sak (Bag)</option>
                <option value="Pcs">Pcs</option>
                <option value="Drum">Drum</option>
                <option value="Roll">Roll</option>
                <option value="Liter">Liter</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Harga Standar DPP (Rp) *
              </label>
              <input
                type="number"
                required
                min={0}
                value={catStandardPrice || ""}
                onChange={(e) => setCatStandardPrice(Number(e.target.value))}
                placeholder="20000"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Stok Awal Gudang
              </label>
              <input
                type="number"
                min={0}
                value={catStock || ""}
                onChange={(e) => setCatStock(Number(e.target.value))}
                placeholder="1000"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">
                Batas Minimum Stok
              </label>
              <input
                type="number"
                min={0}
                value={catMinStock || ""}
                onChange={(e) => setCatMinStock(Number(e.target.value))}
                placeholder="500"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Vendor Langganan / Pemasok Rekanan
            </label>
            <select
              value={catDefaultVendor}
              onChange={(e) => setCatDefaultVendor(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            >
              <option value="">-- Tanpa Vendor Khusus --</option>
              {safeVendors.map((v) => (
                <option key={v.id} value={v.name}>
                  {v.name} ({v.category || "Umum"})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Spesifikasi Teknis / Catatan Barang
            </label>
            <textarea
              rows={2}
              value={catDescription}
              onChange={(e) => setCatDescription(e.target.value)}
              placeholder="Contoh: Melt flow index 0.05 g/10min, density 0.952, food grade..."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={() => setAddCatalogModalOpen(false)}>
              Batal
            </SecondaryButton>
            <PrimaryButton type="submit">
              <Save className="h-4 w-4" />
              <span>Simpan ke Master Inventaris</span>
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Modal: Edit Data Barang Inventaris (CUD: Update) */}
      {editingCatalogItem && (
        <Modal
          open={Boolean(editingCatalogItem)}
          onClose={() => setEditingCatalogItem(null)}
          title={`Edit Master Barang: ${editingCatalogItem.name}`}
          subtitle={`Kode SKU: ${editingCatalogItem.sku} · Perbarui harga standar dan stok gudang`}
        >
          <form onSubmit={handleUpdateCatalogItem} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-700">
                  Nama Barang *
                </label>
                <input
                  type="text"
                  required
                  value={editCatName}
                  onChange={(e) => setEditCatName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Kode SKU
                </label>
                <input
                  type="text"
                  value={editCatSku}
                  onChange={(e) => setEditCatSku(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Kategori
                </label>
                <select
                  value={editCatCategory}
                  onChange={(e) => setEditCatCategory(e.target.value as PurchaseCatalogItem["category"])}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                >
                  <option value="Bahan Baku Plastik">Bahan Baku Plastik</option>
                  <option value="Additive & Pewarna">Additive & Pewarna</option>
                  <option value="Kemasan & Packaging">Kemasan & Packaging</option>
                  <option value="Sparepart & Mesin">Sparepart & Mesin</option>
                  <option value="Utilitas & Operasional">Utilitas & Operasional</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Satuan
                </label>
                <select
                  value={editCatUnit}
                  onChange={(e) => setEditCatUnit(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                >
                  <option value="Kg">Kg</option>
                  <option value="Ton">Ton</option>
                  <option value="Sak">Sak (Bag)</option>
                  <option value="Pcs">Pcs</option>
                  <option value="Drum">Drum</option>
                  <option value="Roll">Roll</option>
                  <option value="Liter">Liter</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Harga Standar DPP (Rp) *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={editCatStandardPrice || ""}
                  onChange={(e) => setEditCatStandardPrice(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Stok di Gudang
                </label>
                <input
                  type="number"
                  min={0}
                  value={editCatStock ?? ""}
                  onChange={(e) => setEditCatStock(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">
                  Batas Min. Stok (Reorder)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editCatMinStock ?? ""}
                  onChange={(e) => setEditCatMinStock(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">
                Vendor Langganan
              </label>
              <select
                value={editCatDefaultVendor}
                onChange={(e) => setEditCatDefaultVendor(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="">-- Tanpa Vendor Khusus --</option>
                {safeVendors.map((v) => (
                  <option key={v.id} value={v.name}>
                    {v.name} ({v.category || "Umum"})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">
                Deskripsi / Spesifikasi Teknis
              </label>
              <textarea
                rows={2}
                value={editCatDescription}
                onChange={(e) => setEditCatDescription(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <SecondaryButton onClick={() => setEditingCatalogItem(null)}>
                Batal
              </SecondaryButton>
              <PrimaryButton type="submit">
                <Save className="h-4 w-4" />
                <span>Simpan Perubahan</span>
              </PrimaryButton>
            </div>
          </form>
        </Modal>
      )}



      {/* SlideDrawer: Log Aktivitas Modul Pembelian */}
      <SlideDrawer
        open={logDrawerOpen}
        onClose={() => setLogDrawerOpen(false)}
        title="Riwayat Log Aktivitas Pembelian"
        subtitle="Jejak audit seluruh penerbitan PO, persetujuan pengadaan, dan pelunasan vendor"
      >
        <div className="space-y-3">
          {auditLogs.filter((l) => l.module === "Pembelian").length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              Belum ada riwayat aktivitas yang tercatat untuk modul pembelian.
            </div>
          ) : (
            auditLogs
              .filter((l) => l.module === "Pembelian")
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
