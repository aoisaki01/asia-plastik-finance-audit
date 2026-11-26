"use client";

import React, { useState, useMemo, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  CheckSquare,
  Square,
  Check,
  Plus,
  Search,
  Filter,
  Calendar,
  AlertCircle,
  AlertTriangle,
  Clock,
  ArrowUpRight,
  ArrowLeft,
  Trash2,
  Edit3,
  Share2,
  FileText,
  User,
  CheckCircle2,
  SlidersHorizontal,
  Layers,
  Sparkles,
  ExternalLink,
  ChevronRight,
  ChevronLeft,
  ShieldAlert,
  ArrowUpDown,
  X,
  RotateCcw,
  Building2,
  DollarSign,
  ShoppingCart,
  Receipt,
  Landmark,
  BookOpen,
  MessageSquare,
  Send,
  Save,
  Tag,
  Paperclip,
  CheckCheck,
  Printer,
} from "lucide-react";
import {
  PersonalTaskNote,
  TaskSeverity,
  TaskType,
  DEFAULT_TASK_NOTES,
  SALES_DOCS,
  PURCHASE_DOCS,
  EXPENSES,
  GIRO_DOCS,
  WORK_ORDERS,
  BANK_MUTATIONS,
  VENDORS,
  JOURNAL_ENTRIES,
  SalesDoc,
  PurchaseDoc,
  ExpenseItem,
  GiroDoc,
  WorkOrderItem,
  BankMutation,
  VendorItem,
  JournalEntry,
} from "@/data/mock-data";
import { useRtdbState } from "@/lib/useRtdbState";
import { useAppContext } from "@/components/AppShell";
import { formatIDR } from "@/lib/format";
import { DatePicker } from "@/components/ui/Primitives";
import SlashDocumentTextarea, { SlashDocOption } from "@/components/SlashDocumentTextarea";

const SEVERITY_CONFIG: Record<
  TaskSeverity,
  { label: string; badgeClass: string; icon: React.ComponentType<{ className?: string }> }
> = {
  Kritis: {
    label: "Kritis",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    icon: AlertCircle,
  },
  Tinggi: {
    label: "Tinggi",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
    icon: AlertTriangle,
  },
  Sedang: {
    label: "Sedang",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
    icon: Clock,
  },
  Rendah: {
    label: "Rendah",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
    icon: CheckCircle2,
  },
};

const TYPE_CONFIG: Record<
  TaskType,
  { label: string; badgeClass: string; dotClass: string }
> = {
  Persetujuan: {
    label: "Persetujuan",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
    dotClass: "bg-indigo-500",
  },
  Perpajakan: {
    label: "Perpajakan",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dotClass: "bg-emerald-500",
  },
  Pembayaran: {
    label: "Pembayaran",
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
    dotClass: "bg-purple-500",
  },
  Rekonsiliasi: {
    label: "Rekonsiliasi",
    badgeClass: "bg-cyan-50 text-cyan-700 border-cyan-200",
    dotClass: "bg-cyan-500",
  },
  "Operasional Pabrik": {
    label: "Operasional Pabrik",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
    dotClass: "bg-amber-500",
  },
  "Catatan Internal": {
    label: "Catatan Internal",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
    dotClass: "bg-slate-500",
  },
};

const ALL_SEVERITIES: TaskSeverity[] = ["Kritis", "Tinggi", "Sedang", "Rendah"];
const ALL_TYPES: TaskType[] = [
  "Persetujuan",
  "Perpajakan",
  "Pembayaran",
  "Rekonsiliasi",
  "Operasional Pabrik",
  "Catatan Internal",
];

interface UnifiedSystemNote {
  id: string;
  sourceModule: "Tugas & Tim" | "Penjualan" | "Pembelian" | "Biaya" | "Kas & Bank";
  docNumber?: string;
  partyName?: string;
  title: string;
  noteText: string;
  date: string;
  author: string;
  statusBadge?: string;
  severityBadge?: string;
  amount?: number;
  rawTask?: PersonalTaskNote;
}

const DEFAULT_LOGISTICS_DOCS: SlashDocOption[] = [
  {
    code: "SJ-2026-001",
    category: "Logistik",
    title: "Surat Jalan Pengiriman Truk Internal (500 Roll HDPE)",
    party: "PT Yoewono Plastik Sejahtera",
    amount: 83250000,
    status: "Sedang Dikirim",
    note: "Armada Truk Internal B 9821 T - Gudang Cikarang",
  },
  {
    code: "SJ-2026-002",
    category: "Logistik",
    title: "Surat Jalan Ekspedisi Laris Cargo (300 Dus Botol HDPE)",
    party: "CV Makmur Perkasa Plastindo",
    amount: 54000000,
    status: "Sedang Diproses",
    note: "Ekspedisi Laris Cargo (Resi: LC-88912) - Gudang Surabaya",
  },
  {
    code: "DO-2026-001",
    category: "Logistik",
    title: "Delivery Order Penyerahan Barang Jadi Roll Film HDPE",
    party: "PT Yoewono Plastik Sejahtera",
    amount: 83250000,
    status: "Sedang Dikirim",
    note: "Gudang Cikarang ke Pabrik Karawang",
  },
  {
    code: "DO-2026-002",
    category: "Logistik",
    title: "Delivery Order Distribusi Botol Kosmetik 100ml",
    party: "CV Makmur Perkasa Plastindo",
    amount: 54000000,
    status: "Diproses",
    note: "Gudang Surabaya",
  },
  {
    code: "BGR-2026-01",
    category: "Logistik",
    title: "Bukti Penerimaan Gudang Cikarang (Bijih Plastik PP 5 Ton)",
    party: "PT MITRA GLOBAL PLASTINDO",
    amount: 176601000,
    status: "Diterima Sebagian",
    note: "Inbound Receiving Inspection Passed",
  },
  {
    code: "BL-RCL-2025",
    category: "Logistik",
    title: "Bill of Lading Kontainer Mesin Blow Molding MP70D",
    party: "RCL Feeder / Ningbo Qiming",
    amount: 640679000,
    status: "Customs Clearance JICT",
    note: "Pelabuhan Tanjung Priok / EMKL Kea Berkah",
  },
];

function TugasPageContent() {
  const { notify, confirmAction } = useAppContext();
  const searchParams = useSearchParams();
  const router = useRouter();

  // RTDB collections
  const [tasks, setTasks] = useRtdbState<PersonalTaskNote[]>("personal_notes", DEFAULT_TASK_NOTES);
  const [purchaseDocs] = useRtdbState<PurchaseDoc[]>("purchase_docs", PURCHASE_DOCS);
  const [salesDocs] = useRtdbState<SalesDoc[]>("sales_docs", SALES_DOCS);
  const [expenses] = useRtdbState<ExpenseItem[]>("expenses", EXPENSES);
  const [giroDocs] = useRtdbState<GiroDoc[]>("giro_docs", GIRO_DOCS);
  const [workOrders] = useRtdbState<WorkOrderItem[]>("work_orders", WORK_ORDERS);
  const [mutations] = useRtdbState<BankMutation[]>("bank_mutations", BANK_MUTATIONS);
  const [vendors] = useRtdbState<VendorItem[]>("vendors", VENDORS);
  const [journalEntries] = useRtdbState<JournalEntry[]>("journal_entries", JOURNAL_ENTRIES);

  // Top level active tab: "tasks" | "catatan"
  const [activeMainTab, setActiveMainTab] = useState<"tasks" | "catatan">("tasks");

  // Selected note / task for dedicated full page view (NO POP UP)
  const [focusedTask, setFocusedTask] = useState<PersonalTaskNote | null>(null);
  const [isInlineEditing, setIsInlineEditing] = useState(false);

  // Inline Note Creator at top of page (NO POP UP)
  const [showInlineCreator, setShowInlineCreator] = useState(false);

  // Quick follow-up comment thread for focused note
  const [followUpNotes, setFollowUpNotes] = useRtdbState<Record<string, Array<{ text: string; time: string; author: string }>>>(
    "task_followups",
    {}
  );
  const [newFollowUpText, setNewFollowUpText] = useState("");

  // Filter & Search states
  const [statusFilter, setStatusFilter] = useState<"semua" | "tertunda" | "selesai">("semua");
  const [severityFilter, setSeverityFilter] = useState<string>("semua");
  const [typeFilter, setTypeFilter] = useState<string>("semua");
  const [moduleFilter, setModuleFilter] = useState<string>("semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"dueDate" | "severity" | "created">("severity");

  // Form states for creating & inline editing
  const [formTitle, setFormTitle] = useState("");
  const [formContent, setFormContent] = useState("");
  const [formSeverity, setFormSeverity] = useState<TaskSeverity>("Sedang");
  const [formType, setFormType] = useState<TaskType>("Catatan Internal");
  const [formDueDate, setFormDueDate] = useState("");
  const [formAssignee, setFormAssignee] = useState("");
  const [formRelatedDoc, setFormRelatedDoc] = useState("");
  const [formTags, setFormTags] = useState("");

  // Dynamic document index for multiple related docs carousel
  const [activeDocIndex, setActiveDocIndex] = useState(0);

  useEffect(() => {
    setActiveDocIndex(0);
  }, [focusedTask?.id]);

  const safeTasks = Array.isArray(tasks) ? tasks : [];

  // Searchable documents for Slash Autocomplete (/)
  const slashDocOptions: SlashDocOption[] = useMemo(() => {
    const list: SlashDocOption[] = [];

    // 1. Pembelian (Purchase Orders & Purchase Requests)
    (purchaseDocs || []).forEach((p) => {
      list.push({
        code: p.number,
        category: "Pembelian",
        title: `Purchase Order ${p.number} (${p.description || "Pengadaan"})`,
        party: p.vendor,
        amount: p.total,
        status: p.status,
        note: p.paymentNote,
      });
    });

    list.push({
      code: "PR-2026-001",
      category: "Pembelian",
      title: "Pengajuan Pembelian Sparepart Screw Barrel Extruder",
      party: "Divisi Maintenance Pabrik",
      amount: 45000000,
      status: "Menunggu Approval",
      note: "Urgent penggantian lini produksi 2",
    });
    list.push({
      code: "PR-2026-002",
      category: "Pembelian",
      title: "Pengajuan Restock Masterbatch Pewarna Hitam (1 Ton)",
      party: "Gudang Bahan Baku Cikarang",
      amount: 38000000,
      status: "Disetujui",
      note: "Buffer stok bulan depan",
    });

    // 2. Penjualan (Faktur Penjualan & Sales Orders)
    (salesDocs || []).forEach((s) => {
      list.push({
        code: s.number,
        category: "Penjualan",
        title: `Faktur Penjualan ${s.number}`,
        party: s.customer,
        amount: s.total,
        status: s.status,
        note: s.paymentNote,
      });
    });

    list.push({
      code: "SO-2026-001",
      category: "Penjualan",
      title: "Sales Order Mesin Extrusion Blow Molding MP55D-1",
      party: "PT Yoewono Jaya Mandiri",
      amount: 374625000,
      status: "Dikonfirmasi",
      note: "Termin 3x pembayaran",
    });

    // 3. Logistik & Pemenuhan (Surat Jalan, Delivery Orders, BGR, BL)
    DEFAULT_LOGISTICS_DOCS.forEach((log) => list.push(log));

    // 4. Vendor & Pemasok Master
    (vendors || []).forEach((v) => {
      list.push({
        code: v.code || `VND-${v.id.replace("vnd-", "").toUpperCase()}`,
        category: "Vendor",
        title: `Vendor: ${v.name} (${v.category})`,
        party: `${v.name} • ${(v as any).city || v.address || "Cikarang"}`,
        status: v.status || "Aktif",
        note: `Term: ${v.paymentTerm} · Telp: ${v.phone}`,
      });
    });

    // 5. Biaya & Beban Operasional
    (expenses || []).forEach((e) => {
      list.push({
        code: e.number || e.id,
        category: "Biaya",
        title: `Beban ${e.category}`,
        party: e.payee,
        amount: e.amount,
        status: e.status,
        note: (e as any).note || e.category,
      });
    });

    // 6. Kas & Bank (Mutasi & Giro)
    (mutations || []).forEach((m) => {
      list.push({
        code: m.id,
        category: "Kas & Bank",
        title: m.description,
        party: m.accountId,
        amount: m.amount,
        status: m.status,
      });
    });

    (giroDocs || []).forEach((g) => {
      list.push({
        code: g.no,
        category: "Kas & Bank",
        title: `Bilyet Giro ${g.type}`,
        party: g.party,
        amount: g.amount,
        status: g.status,
      });
    });

    // 7. Akuntansi & Jurnal Umum
    (journalEntries || []).forEach((j) => {
      list.push({
        code: j.number,
        category: "Akuntansi",
        title: `Voucher Jurnal: ${j.memo || j.description || "Jurnal Umum"}`,
        party: (j as any).notes || (j as any).memo || "Pembukuan Jurnal",
        amount: j.debitTotal || j.creditTotal,
        status: "Tervalidasi",
      });
    });

    // 8. Produksi & SPK
    (workOrders || []).forEach((w) => {
      list.push({
        code: w.woNumber,
        category: "SPK",
        title: `SPK Produksi ${w.product}`,
        party: `${w.qtyTarget} pcs`,
        status: w.status,
      });
    });

    return list;
  }, [purchaseDocs, salesDocs, expenses, mutations, workOrders, giroDocs, vendors, journalEntries]);

  // Extract all related document references from task fields + content
  const extractRelatedDocNumbers = (task: {
    relatedDoc?: string;
    title?: string;
    content?: string;
  }): string[] => {
    const result: string[] = [];
    const seen = new Set<string>();

    const addDoc = (val: string) => {
      if (!val) return;
      const clean = val.replace(/^[\/\#\(\[\{"']+|[\)\]\}"',.;:]+$/g, "").trim();
      const upper = clean.toUpperCase();
      if (clean && !seen.has(upper) && clean.length >= 3) {
        seen.add(upper);
        result.push(clean);
      }
    };

    // 1. Explicit relatedDoc (support comma, semicolon, space separated)
    if (task.relatedDoc) {
      const parts = task.relatedDoc
        .split(/[,;\s]+/)
        .map((p) => p.trim())
        .filter(Boolean);
      parts.forEach(addDoc);
    }

    // 2. Scan text for document prefixes: PO, PR, INV, EXP, MUT, WO, BG, GIRO, SJ, DO, BGR, JV, VND, SPK, BL
    const text = `${task.title || ""} ${task.content || ""}`;
    const docRegex = /(?:^|[\s\(\[\{/])((?:PO|PR|INV|EXP|MUT|WO|BG|GIRO|SJ|DO|BGR|JV|VND|SPK|BL)[A-Z0-9-]*-\d+[A-Z0-9-]*|(?:PO|PR|INV|EXP|MUT|WO|BG|GIRO|SJ|DO|BGR|JV|VND|SPK|BL)-\d+)\b/gi;
    let match;
    while ((match = docRegex.exec(text)) !== null) {
      addDoc(match[1]);
    }

    return result;
  };

  // Resolve related document details cleanly (with contextual fallback)
  const resolveDocumentDetail = (docNumber: string, contextText?: string) => {
    if (!docNumber) return null;
    const clean = docNumber.trim().toUpperCase();

    // 1. Purchase
    const foundPurchase = (purchaseDocs || []).find(
      (p) =>
        p.number.toUpperCase() === clean ||
        p.id.toUpperCase() === clean ||
        clean.includes(p.number.toUpperCase()) ||
        p.number.toUpperCase().includes(clean)
    );
    if (foundPurchase) {
      return {
        number: foundPurchase.number,
        type: foundPurchase.type || "Pesanan Pembelian (PO)",
        partyName: foundPurchase.vendor,
        partyRole: "Pemasok / Vendor",
        date: foundPurchase.date,
        dueDate: foundPurchase.dueDate,
        total: foundPurchase.total,
        paid: foundPurchase.paid,
        status: foundPurchase.status,
        description: foundPurchase.paymentNote || (foundPurchase as any).notes || "PO pengadaan bahan baku resin plastik & sparepart",
        moduleLink: `/dokumen?id=${encodeURIComponent(foundPurchase.number)}`,
        source: "Pembelian",
        items: foundPurchase.items || [],
      };
    }

    // 2. Sales
    const foundSales = (salesDocs || []).find(
      (s) =>
        s.number.toUpperCase() === clean ||
        s.id.toUpperCase() === clean ||
        clean.includes(s.number.toUpperCase()) ||
        s.number.toUpperCase().includes(clean)
    );
    if (foundSales) {
      return {
        number: foundSales.number,
        type: foundSales.type || "Faktur Penjualan",
        partyName: foundSales.customer,
        partyRole: "Pelanggan",
        date: foundSales.date,
        dueDate: foundSales.dueDate,
        total: foundSales.total,
        paid: foundSales.paid,
        status: foundSales.status,
        description: foundSales.paymentNote || foundSales.tag || "Faktur penjualan produk kemasan & roll plastik",
        moduleLink: `/dokumen?id=${encodeURIComponent(foundSales.number)}`,
        source: "Penjualan",
        items: (foundSales as any).items || [],
      };
    }

    // 3. Expenses
    const foundExpense = (expenses || []).find(
      (e) =>
        e.number?.toUpperCase() === clean ||
        e.id.toUpperCase() === clean ||
        clean.includes(e.number?.toUpperCase() || "")
    );
    if (foundExpense) {
      return {
        number: foundExpense.number || docNumber,
        type: `Beban ${foundExpense.category}`,
        partyName: foundExpense.payee,
        partyRole: "Penerima Dana",
        date: foundExpense.date,
        dueDate: (foundExpense as any).dueDate || foundExpense.date,
        total: foundExpense.amount,
        paid: foundExpense.status === "Lunas" ? foundExpense.amount : 0,
        status: foundExpense.status,
        description: (foundExpense as any).note || foundExpense.tag || foundExpense.category,
        moduleLink: `/dokumen?id=${encodeURIComponent(foundExpense.number || foundExpense.id)}`,
        source: "Biaya",
        items: [],
      };
    }

    // 4. Mutations
    const foundMut = (mutations || []).find(
      (m) => m.id.toUpperCase() === clean || clean.includes(m.id.toUpperCase())
    );
    if (foundMut) {
      return {
        number: foundMut.id,
        type: `Mutasi Kas & Bank (${foundMut.direction})`,
        partyName: foundMut.accountId || "Akun Kas & Bank",
        partyRole: "Akun Bank",
        date: foundMut.date,
        dueDate: foundMut.date,
        total: foundMut.amount,
        paid: foundMut.amount,
        status: foundMut.status,
        description: foundMut.description,
        moduleLink: `/dokumen?id=${encodeURIComponent(foundMut.id)}`,
        source: "Kas & Bank",
        items: [],
      };
    }

    // 5. Giro Docs
    const foundGiro = (giroDocs || []).find((g) => g.no.toUpperCase() === clean);
    if (foundGiro) {
      return {
        number: foundGiro.no,
        type: `Bilyet Giro (${foundGiro.type})`,
        partyName: foundGiro.party,
        partyRole: "Pihak Terkait",
        date: foundGiro.dueDate,
        dueDate: foundGiro.dueDate,
        total: foundGiro.amount,
        paid: foundGiro.status === "Cair" ? foundGiro.amount : 0,
        status: foundGiro.status,
        description: `Bilyet Giro ${foundGiro.doc || foundGiro.no} senilai Rp ${foundGiro.amount.toLocaleString("id-ID")}`,
        moduleLink: `/dokumen?id=${encodeURIComponent(foundGiro.no)}`,
        source: "Giro",
        items: [],
      };
    }

    // 6. Work Orders
    const foundWo = (workOrders || []).find(
      (w) => w.woNumber.toUpperCase() === clean || clean.includes(w.woNumber.toUpperCase())
    );
    if (foundWo) {
      return {
        number: foundWo.woNumber,
        type: "Surat Perintah Kerja (SPK)",
        partyName: foundWo.product,
        partyRole: "Produk Target",
        date: new Date().toISOString().split("T")[0],
        dueDate: new Date().toISOString().split("T")[0],
        total: (foundWo.qtyTarget || 0) * (foundWo.stdCost || 1000),
        paid: 0,
        status: foundWo.status,
        description: `SPK Produksi ${foundWo.product} target ${foundWo.qtyTarget} pcs (Selesai: ${foundWo.qtyDone})`,
        moduleLink: `/dokumen?id=${encodeURIComponent(foundWo.woNumber)}`,
        source: "Inventori",
        items: [],
      };
    }

    // 7. Contextual Fallback for detected document codes
    let partyName = "Pihak Terkait";
    let partyRole = "Pihak Terkait";
    let type = "Dokumen Finansial";
    let source = "Dokumen";
    let moduleLink = "/";
    let amount = 0;
    let status = "Belum Selesai";

    if (contextText) {
      const lines = contextText.split(/\r?\n/);
      const matchLine = lines.find((l) => l.toUpperCase().includes(clean)) || "";
      if (matchLine) {
        // Extract Rp amount if present
        const rpMatch = matchLine.match(/Rp\s*([\d.,]+)/i);
        if (rpMatch) {
          const rawNum = rpMatch[1].replace(/\./g, "").replace(/,/g, ".");
          const parsed = parseFloat(rawNum);
          if (!isNaN(parsed)) amount = parsed;
        }
        // Extract party name
        if (matchLine.toLowerCase().includes("pamerindo")) partyName = "Pamerindo Indonesia";
        else if (matchLine.toLowerCase().includes("telkom")) partyName = "Telkom Indonesia";
        else if (matchLine.toLowerCase().includes("love florist")) partyName = "Love Florist";
        else if (matchLine.toLowerCase().includes("pln")) partyName = "PLN Persero";
        else if (matchLine.toLowerCase().includes("pt asia")) partyName = "PT Asia";
        else if (matchLine.toLowerCase().includes("makmur")) partyName = "CV Makmur Plastik";
      }
    }

    if (clean.startsWith("PO") || clean.startsWith("PR")) {
      source = "Pembelian";
      type = clean.startsWith("PR") ? "Purchase Request (Permintaan Pengadaan)" : "Purchase Order (PO)";
      partyRole = "Pemasok / Vendor";
      moduleLink = `/dokumen?id=${encodeURIComponent(clean)}`;
      status = "Belum Dibayar";
    } else if (clean.startsWith("INV") || clean.startsWith("SO")) {
      source = "Penjualan";
      type = clean.startsWith("SO") ? "Sales Order (SO)" : "Faktur Penjualan";
      partyRole = "Pelanggan";
      moduleLink = `/dokumen?id=${encodeURIComponent(clean)}`;
      status = "Belum Dibayar";
    } else if (clean.startsWith("SJ") || clean.startsWith("DO") || clean.startsWith("BGR") || clean.startsWith("BL")) {
      source = "Logistik & Pemenuhan";
      type = clean.startsWith("SJ")
        ? "Surat Jalan Pengiriman Barang"
        : clean.startsWith("DO")
        ? "Delivery Order (DO)"
        : clean.startsWith("BGR")
        ? "Bukti Penerimaan Gudang (BGR)"
        : "Bill of Lading Ekspedisi";
      partyRole = "Ekspedisi & Gudang";
      partyName = "Armada Logistik Asia Plastik";
      moduleLink = `/dokumen?id=${encodeURIComponent(clean)}`;
      status = "Sedang Dikirim";
    } else if (clean.startsWith("VND") || clean.startsWith("V-")) {
      source = "Vendor & Rekanan";
      type = "Master Profil Vendor Rekanan";
      partyRole = "Pemasok Terdaftar";
      partyName = "PT Duta Polimer Indonesia";
      moduleLink = `/dokumen?id=${encodeURIComponent(clean)}`;
      status = "Aktif";
    } else if (clean.startsWith("JV") || clean.startsWith("JRN")) {
      source = "Akuntansi & CoA";
      type = "Voucher Jurnal Umum Akuntansi";
      partyRole = "Buku Besar Akuntansi";
      partyName = "Pembukuan Double-Entry";
      moduleLink = `/dokumen?id=${encodeURIComponent(clean)}`;
      status = "Tervalidasi";
    } else if (clean.startsWith("EXP") || clean.startsWith("BIAYA")) {
      source = "Biaya";
      type = "Beban Biaya Operasional";
      partyRole = "Penerima Dana / Rekanan";
      moduleLink = `/dokumen?id=${encodeURIComponent(clean)}`;
      status = "Tertunda";
    } else if (clean.startsWith("MUT") || clean.startsWith("TF")) {
      source = "Kas & Bank";
      type = "Mutasi Rekening Bank";
      partyRole = "Akun Bank";
      moduleLink = `/dokumen?id=${encodeURIComponent(clean)}`;
      status = "Terekonsiliasi";
    } else if (clean.startsWith("WO") || clean.startsWith("SPK")) {
      source = "Inventori & Produksi";
      type = "Surat Perintah Kerja (SPK)";
      partyRole = "Divisi Produksi";
      moduleLink = `/dokumen?id=${encodeURIComponent(clean)}`;
      status = "Dalam Proses";
      status = "Dalam Proses";
    } else {
      source = "Transaksi";
      type = `Dokumen ${clean}`;
      partyRole = "Pihak Terkait";
      moduleLink = `/dokumen?id=${encodeURIComponent(clean)}`;
      status = "Tercatat";
    }

    return {
      number: clean,
      type,
      partyName,
      partyRole,
      date: new Date().toISOString().split("T")[0],
      dueDate: new Date().toISOString().split("T")[0],
      total: amount,
      paid: 0,
      status,
      description: `Dokumen referensi finansial ${clean} untuk catatan tugas operasional`,
      moduleLink,
      source,
      items: [],
    };
  };

  // Synchronize URL parameters on page load
  useEffect(() => {
    const idParam = searchParams.get("id");
    const docParam = searchParams.get("doc");
    const tabParam = searchParams.get("tab");

    if (tabParam === "catatan") {
      setActiveMainTab("catatan");
    }

    if (idParam) {
      const match = safeTasks.find((t) => t.id === idParam);
      if (match) {
        setFocusedTask(match);
      }
    } else if (docParam) {
      const match = safeTasks.find(
        (t) => t.relatedDoc?.toUpperCase() === docParam.toUpperCase()
      );
      if (match) {
        setFocusedTask(match);
      } else {
        const detail = resolveDocumentDetail(docParam);
        if (detail) {
          setFocusedTask({
            id: `doc-${docParam}`,
            title: `Catatan Dokumen ${detail.number} (${detail.partyName})`,
            content: detail.description || `Catatan dan instruksi operasional untuk dokumen ${detail.number}`,
            severity: "Sedang",
            type: "Persetujuan",
            completed: detail.status === "Lunas" || detail.status === "Selesai",
            createdAt: detail.date,
            author: "Sistem Finansial",
            assignee: "Carlos Susanto",
            relatedDoc: detail.number,
            tags: [detail.source, detail.status],
          });
        }
      }
    }
  }, [searchParams, safeTasks]);

  // Aggregate ALL system notes that can be recorded
  const allSystemNotes: UnifiedSystemNote[] = useMemo(() => {
    const list: UnifiedSystemNote[] = [];

    // 1. Task notes
    safeTasks.forEach((t) => {
      list.push({
        id: `sys-task-${t.id}`,
        sourceModule: "Tugas & Tim",
        docNumber: t.relatedDoc,
        partyName: t.assignee || "Semua Staf",
        title: t.title,
        noteText: t.content,
        date: t.createdAt,
        author: t.author || "Carlos Susanto",
        statusBadge: t.completed ? "Selesai" : "Tertunda",
        severityBadge: t.severity,
        rawTask: t,
      });
    });

    // 2. Sales notes
    (salesDocs || []).forEach((s) => {
      if (s.paymentNote || s.tag) {
        list.push({
          id: `sys-sales-${s.id}`,
          sourceModule: "Penjualan",
          docNumber: s.number,
          partyName: s.customer,
          title: `Catatan Faktur ${s.number} (${s.customer})`,
          noteText: s.paymentNote || `Tag: ${s.tag}`,
          date: s.date,
          author: (s as any).creator || "Sales Lead",
          statusBadge: s.status,
          amount: s.total,
        });
      }
    });

    // 3. Purchase notes
    (purchaseDocs || []).forEach((p) => {
      const pNotes = p.paymentNote || (p as any).notes;
      if (pNotes) {
        list.push({
          id: `sys-purch-${p.id}`,
          sourceModule: "Pembelian",
          docNumber: p.number,
          partyName: p.vendor,
          title: `Catatan PO ${p.number} (${p.vendor})`,
          noteText: pNotes,
          date: p.date,
          author: (p as any).creator || "Procurement",
          statusBadge: p.status,
          amount: p.total,
        });
      }
    });

    // 4. Expenses notes
    (expenses || []).forEach((e) => {
      const note = (e as any).note || e.tag;
      if (note) {
        list.push({
          id: `sys-exp-${e.id}`,
          sourceModule: "Biaya",
          docNumber: e.number,
          partyName: e.payee,
          title: `Beban ${e.category} - ${e.payee}`,
          noteText: note,
          date: e.date,
          author: "Finance Staff",
          statusBadge: e.status,
          amount: e.amount,
        });
      }
    });

    // 5. Bank Mutation notes
    (mutations || []).forEach((m) => {
      if (m.description) {
        list.push({
          id: `sys-mut-${m.id}`,
          sourceModule: "Kas & Bank",
          docNumber: m.id,
          partyName: m.accountId || "Akun Kas & Bank",
          title: `Mutasi ${m.direction === "CR" ? "Masuk" : "Keluar"} - ${m.accountId || "Kas/Bank"}`,
          noteText: `${m.description} (${formatIDR(m.amount)})`,
          date: m.date,
          author: "Bank Cashlink",
          statusBadge: m.status,
          amount: m.amount,
        });
      }
    });

    return list;
  }, [safeTasks, salesDocs, purchaseDocs, expenses, mutations]);

  // Metrics
  const totalTasks = safeTasks.length;
  const pendingTasks = safeTasks.filter((t) => !t.completed).length;
  const completedTasks = safeTasks.filter((t) => t.completed).length;
  const urgentTasks = safeTasks.filter(
    (t) => !t.completed && (t.severity === "Kritis" || t.severity === "Tinggi")
  ).length;

  // Filtered Tasks
  const filteredTasks = useMemo(() => {
    return safeTasks
      .filter((task) => {
        if (statusFilter === "tertunda" && task.completed) return false;
        if (statusFilter === "selesai" && !task.completed) return false;
        if (severityFilter !== "semua" && task.severity !== severityFilter) return false;
        if (typeFilter !== "semua" && task.type !== typeFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = task.title?.toLowerCase().includes(q);
          const matchContent = task.content?.toLowerCase().includes(q);
          const matchAssignee = task.assignee?.toLowerCase().includes(q);
          const matchDoc = task.relatedDoc?.toLowerCase().includes(q);
          const matchTags = task.tags?.some((tag) => tag.toLowerCase().includes(q));
          if (!matchTitle && !matchContent && !matchAssignee && !matchDoc && !matchTags) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "severity") {
          const weight: Record<TaskSeverity, number> = {
            Kritis: 4,
            Tinggi: 3,
            Sedang: 2,
            Rendah: 1,
          };
          const wA = weight[a.severity] || 0;
          const wB = weight[b.severity] || 0;
          if (wA !== wB) return wB - wA;
          return (a.completed ? 1 : 0) - (b.completed ? 1 : 0);
        }
        if (sortBy === "dueDate") {
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return a.dueDate.localeCompare(b.dueDate);
        }
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [safeTasks, statusFilter, severityFilter, typeFilter, searchQuery, sortBy]);

  // Filtered System Notes
  const filteredSystemNotes = useMemo(() => {
    return allSystemNotes.filter((n) => {
      if (moduleFilter !== "semua" && n.sourceModule !== moduleFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = n.title.toLowerCase().includes(q);
        const matchText = n.noteText.toLowerCase().includes(q);
        const matchDoc = n.docNumber?.toLowerCase().includes(q);
        const matchParty = n.partyName?.toLowerCase().includes(q);
        if (!matchTitle && !matchText && !matchDoc && !matchParty) return false;
      }
      return true;
    });
  }, [allSystemNotes, moduleFilter, searchQuery]);

  // Actions
  const handleToggleTask = (id: string) => {
    const updated = safeTasks.map((t) => {
      if (t.id === id) {
        const nextCompleted = !t.completed;
        const now = new Date();
        const completedAt = nextCompleted
          ? `${now.getDate()} Nov 2026 ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
          : undefined;
        return {
          ...t,
          completed: nextCompleted,
          completedAt,
        };
      }
      return t;
    });
    setTasks(updated);

    if (focusedTask && focusedTask.id === id) {
      setFocusedTask((prev) => (prev ? { ...prev, completed: !prev.completed } : null));
    }

    const target = safeTasks.find((t) => t.id === id);
    if (target?.completed) {
      notify(`Tugas '${target.title}' ditandai tertunda.`);
    } else if (target) {
      notify(`Tugas '${target.title}' selesai dikerjakan! 🎉`);
    }
  };

  const handleDeleteTask = (id: string) => {
    const target = safeTasks.find((t) => t.id === id);
    const title = target?.title || id;
    confirmAction({
      title: "Hapus Catatan Tugas",
      message: `Hapus catatan tugas '${title}' secara permanen? Data yang dihapus tidak dapat dipulihkan.`,
      confirmText: "Hapus Catatan",
      cancelText: "Batal",
      isDanger: true,
      onConfirm: () => {
        setTasks(safeTasks.filter((t) => t.id !== id));
        if (focusedTask && focusedTask.id === id) {
          setFocusedTask(null);
          setIsInlineEditing(false);
        }
        notify(`Tugas '${title}' berhasil dihapus.`);
      },
    });
  };

  const handleOpenInlineCreator = () => {
    setFormTitle("");
    setFormContent("");
    setFormSeverity("Sedang");
    setFormType("Catatan Internal");
    setFormDueDate("");
    setFormAssignee("");
    setFormRelatedDoc("");
    setFormTags("");
    setShowInlineCreator(true);
  };

  const handleSaveCreateInline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      notify("Mohon masukkan judul catatan atau tugas.");
      return;
    }

    const tagsArray = formTags
      .split(",")
      .map((t) => t.trim().replace(/^#/, ""))
      .filter(Boolean);

    const newTask: PersonalTaskNote = {
      id: `task-${Date.now().toString(36)}`,
      title: formTitle.trim(),
      content: formContent.trim(),
      severity: formSeverity,
      type: formType,
      dueDate: formDueDate || undefined,
      completed: false,
      createdAt: `${new Date().getDate()} Nov 2026`,
      author: "Carlos Susanto",
      assignee: formAssignee.trim() || undefined,
      relatedDoc: formRelatedDoc.trim() || undefined,
      tags: tagsArray.length > 0 ? tagsArray : undefined,
    };

    setTasks([newTask, ...safeTasks]);
    setShowInlineCreator(false);
    notify(`Catatan tugas '${newTask.title}' berhasil disimpan.`);
  };

  const handleStartInlineEdit = (task: PersonalTaskNote) => {
    setFormTitle(task.title);
    setFormContent(task.content);
    setFormSeverity(task.severity || "Sedang");
    setFormType(task.type || "Catatan Internal");
    setFormDueDate(task.dueDate || "");
    setFormAssignee(task.assignee || "");
    setFormRelatedDoc(task.relatedDoc || "");
    setFormTags((task.tags || []).join(", "));
    setIsInlineEditing(true);
  };

  const handleSaveInlineEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!focusedTask) return;

    const tagsArray = formTags
      .split(",")
      .map((t) => t.trim().replace(/^#/, ""))
      .filter(Boolean);

    const updatedTask: PersonalTaskNote = {
      ...focusedTask,
      title: formTitle.trim() || focusedTask.title,
      content: formContent.trim(),
      severity: formSeverity,
      type: formType,
      dueDate: formDueDate || undefined,
      assignee: formAssignee.trim() || undefined,
      relatedDoc: formRelatedDoc.trim() || undefined,
      tags: tagsArray.length > 0 ? tagsArray : undefined,
    };

    const nextTasks = safeTasks.map((t) => (t.id === focusedTask.id ? updatedTask : t));
    setTasks(nextTasks);
    setFocusedTask(updatedTask);
    setIsInlineEditing(false);
    notify(`Catatan '${updatedTask.title}' berhasil diperbarui.`);
  };

  const handleAddFollowUpNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!focusedTask || !newFollowUpText.trim()) return;

    const now = new Date();
    const timeStr = `${now.getDate()} Nov 2026, ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

    const currentList = (followUpNotes && followUpNotes[focusedTask.id]) || [];
    const nextList = [
      ...currentList,
      {
        text: newFollowUpText.trim(),
        time: timeStr,
        author: "Carlos Susanto",
      },
    ];

    setFollowUpNotes({
      ...(followUpNotes || {}),
      [focusedTask.id]: nextList,
    });
    setNewFollowUpText("");
    notify("Catatan tindak lanjut berhasil ditambahkan ke riwayat.");
  };

  const copyTaskDetails = (task: PersonalTaskNote) => {
    const text = `[${task.severity.toUpperCase()}] ${task.title}\nTipe: ${task.type}\nPJ: ${task.assignee || "Semua"}\nBatas Waktu: ${task.dueDate || "-"}\nDokumen: ${task.relatedDoc || "-"}\n\nInstruksi:\n${task.content}`;
    navigator.clipboard.writeText(text);
    notify("Rincian catatan tugas disalin ke clipboard.");
  };

  // ==========================================
  // RENDER DEDICATED FULL-PAGE NOTE FOCUS VIEW
  // (NO POP UPS!)
  // ==========================================
  if (focusedTask) {
    const severityCfg = SEVERITY_CONFIG[focusedTask.severity] || SEVERITY_CONFIG.Sedang;
    const typeCfg = TYPE_CONFIG[focusedTask.type] || TYPE_CONFIG["Catatan Internal"];
    const SeverityIcon = severityCfg.icon;

    // Dynamically extract all related document numbers for this task (from field + text)
    const relatedDocNumbers = extractRelatedDocNumbers(focusedTask);

    // Resolve details for each related document
    const resolvedDocList = relatedDocNumbers
      .map((num) => resolveDocumentDetail(num, focusedTask.content))
      .filter((d): d is NonNullable<ReturnType<typeof resolveDocumentDetail>> => d !== null);

    const safeActiveDocIndex = Math.min(
      Math.max(0, activeDocIndex),
      Math.max(0, resolvedDocList.length - 1)
    );
    const activeDocDetail = resolvedDocList[safeActiveDocIndex] || null;

    const handlePrevDoc = () => {
      setActiveDocIndex((prev) => (prev > 0 ? prev - 1 : resolvedDocList.length - 1));
    };

    const handleNextDoc = () => {
      setActiveDocIndex((prev) => (prev < resolvedDocList.length - 1 ? prev + 1 : 0));
    };

    const currentFollowUps =
      (followUpNotes && followUpNotes[focusedTask.id]) || [];

    const isOverdue =
      focusedTask.dueDate &&
      !focusedTask.completed &&
      new Date(focusedTask.dueDate).getTime() < new Date().setHours(0, 0, 0, 0);

    return (
      <div className="space-y-6">
        {/* Dedicated Page Header & Breadcrumb Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setFocusedTask(null);
                setIsInlineEditing(false);
                router.push("/tugas");
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-2xs cursor-pointer group"
            >
              <ArrowLeft className="h-4 w-4 text-slate-400 group-hover:-translate-x-0.5 transition-transform" />
              <span>Kembali ke Semua Catatan</span>
            </button>
            <span className="text-slate-300 hidden sm:inline">/</span>
            <span className="text-xs font-bold text-slate-500 hidden sm:inline truncate max-w-sm">
              {focusedTask.title}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => handleToggleTask(focusedTask.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-bold transition-all shadow-xs cursor-pointer ${
                focusedTask.completed
                  ? "bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300"
                  : "bg-emerald-600 text-white hover:bg-emerald-700"
              }`}
            >
              {focusedTask.completed ? (
                <>
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Buka Kembali Tugas</span>
                </>
              ) : (
                <>
                  <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                  <span>Tandai Selesai</span>
                </>
              )}
            </button>

            {!isInlineEditing && (
              <button
                type="button"
                onClick={() => handleStartInlineEdit(focusedTask)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-2xs cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5 text-blue-600" />
                <span>Edit Catatan</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => copyTaskDetails(focusedTask)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all shadow-2xs cursor-pointer"
              title="Salin Rincian ke Clipboard"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Salin</span>
            </button>

            <button
              type="button"
              onClick={() => handleDeleteTask(focusedTask.id)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl border border-rose-200 bg-rose-50 text-xs font-bold text-rose-700 hover:bg-rose-100 transition-all shadow-2xs cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Hapus</span>
            </button>
          </div>
        </div>

        {/* Dedicated 2-Column Content Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Main Left Column (7 cols): Note Detail & Inline Editor */}
          <div className="lg:col-span-7 space-y-6">
            {/* Note Content Card */}
            <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
              {isInlineEditing ? (
                /* INLINE EDIT MODE (NO POP UP!) */
                <form onSubmit={handleSaveInlineEdit} className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <Edit3 className="h-4 w-4 text-blue-600" />
                      <span>Mode Edit Catatan Langsung di Halaman</span>
                    </h3>
                    <span className="text-[11px] text-slate-400">Tidak ada pop up</span>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Judul Catatan / Tugas <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Prioritas / Severity
                      </label>
                      <select
                        value={formSeverity}
                        onChange={(e) => setFormSeverity(e.target.value as TaskSeverity)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-blue-500"
                      >
                        {ALL_SEVERITIES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Tipe / Kategori
                      </label>
                      <select
                        value={formType}
                        onChange={(e) => setFormType(e.target.value as TaskType)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-blue-500"
                      >
                        {ALL_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Rincian Catatan & Instruksi Lengkap
                    </label>
                    <SlashDocumentTextarea
                      rows={6}
                      value={formContent}
                      onChange={setFormContent}
                      availableDocs={slashDocOptions}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Batas Waktu (Due Date)
                      </label>
                      <DatePicker
                        value={formDueDate}
                        onChange={(val) => setFormDueDate(val)}
                        placeholder="Pilih tanggal..."
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Penanggung Jawab (PIC)
                      </label>
                      <input
                        type="text"
                        value={formAssignee}
                        onChange={(e) => setFormAssignee(e.target.value)}
                        placeholder="Contoh: Direktur Utama"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Dokumen Terkait
                      </label>
                      <input
                        type="text"
                        value={formRelatedDoc}
                        onChange={(e) => setFormRelatedDoc(e.target.value)}
                        placeholder="Contoh: PO-2026-004"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Tag / Label (Pisahkan dengan koma)
                    </label>
                    <input
                      type="text"
                      value={formTags}
                      onChange={(e) => setFormTags(e.target.value)}
                      placeholder="Contoh: Mesin, Investasi, Q4"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsInlineEditing(false)}
                      className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1.5"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>Simpan Perubahan</span>
                    </button>
                  </div>
                </form>
              ) : (
                /* DEDICATED READ-ONLY VIEW */
                <div className="space-y-5">
                  {/* Badges Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${severityCfg.badgeClass}`}>
                        <SeverityIcon className="h-3.5 w-3.5" />
                        <span>Prioritas: {severityCfg.label}</span>
                      </span>

                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${typeCfg.badgeClass}`}>
                        <span className={`h-2 w-2 rounded-full ${typeCfg.dotClass}`} />
                        <span>{typeCfg.label}</span>
                      </span>

                      {focusedTask.completed ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                          <Check className="h-3 w-3 stroke-[2.5]" />
                          <span>Selesai Dikerjakan</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                          <Clock className="h-3 w-3" />
                          <span>Tertunda / Aktif</span>
                        </span>
                      )}
                    </div>

                    <span className="text-[11px] text-slate-400">
                      Dibuat: {focusedTask.createdAt}
                    </span>
                  </div>

                  {/* Title */}
                  <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
                      {focusedTask.title}
                    </h1>
                  </div>

                  {/* Assignee & Due Date Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Penanggung Jawab (PIC)
                      </span>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 text-blue-700 font-bold text-xs">
                          <User className="h-4 w-4" />
                        </div>
                        <span className="text-xs font-bold text-slate-900">
                          {focusedTask.assignee || "Semua Staf Finansial"}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Batas Waktu Target
                      </span>
                      <div className="flex items-center gap-2 mt-1">
                        <Calendar className="h-4 w-4 text-slate-500" />
                        <span className="text-xs font-bold text-slate-900">
                          {focusedTask.dueDate || "Tidak ada batas waktu"}
                        </span>
                        {isOverdue && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-bold">
                            Lewat Tempo
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Shortcut Dokumen Terkait Dynamic Strip */}
                  {resolvedDocList.length > 0 && (
                    <div className="rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50/90 via-indigo-50/40 to-blue-50/90 p-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                          <FileText className="h-4 w-4 text-blue-600" />
                          <span>Pintasan Dokumen Terkait ({resolvedDocList.length}):</span>
                        </span>
                        <span className="text-[11px] text-blue-700 font-medium hidden sm:inline">
                          Klik nomor untuk panel • Klik ↗ untuk buka halaman
                        </span>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        {resolvedDocList.map((doc, idx) => {
                          const isCurrent = idx === safeActiveDocIndex;
                          return (
                            <div
                              key={doc.number}
                              className={`inline-flex items-center gap-1 rounded-xl border text-xs transition-all shadow-2xs ${
                                isCurrent
                                  ? "border-blue-500 bg-white text-blue-950 font-bold ring-2 ring-blue-500/20 shadow-xs"
                                  : "border-blue-200 bg-white/95 hover:bg-white text-slate-800 font-medium hover:border-blue-300"
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => setActiveDocIndex(idx)}
                                className="py-1.5 pl-2.5 pr-1 flex items-center gap-1.5 cursor-pointer text-left"
                                title={`Tampilkan rincian ${doc.number} di panel inspektor`}
                              >
                                <span
                                  className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${
                                    isCurrent
                                      ? "bg-blue-600 text-white"
                                      : "bg-blue-100 text-blue-700"
                                  }`}
                                >
                                  {doc.source}
                                </span>
                                <span>{doc.number}</span>
                                {doc.total > 0 && (
                                  <span className="text-[11px] text-slate-500 font-normal">
                                    ({formatIDR(doc.total)})
                                  </span>
                                )}
                              </button>
                              <Link
                                href={doc.moduleLink}
                                className="py-1.5 px-2 hover:bg-blue-100 text-blue-600 hover:text-blue-800 rounded-r-xl transition-colors flex items-center gap-0.5 font-bold text-[11px]"
                                title={`Buka halaman transaksi ${doc.number} di modul ${doc.source}`}
                              >
                                <span className="hidden sm:inline">Buka</span>
                                <ArrowUpRight className="h-3.5 w-3.5" />
                              </Link>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Note Content (Full Prose with Clickable Document Codes) */}
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-5 space-y-2">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                      <BookOpen className="h-3.5 w-3.5 text-blue-600" />
                      <span>Rincian & Instruksi Catatan:</span>
                    </h4>
                    <div className="text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-line font-normal selection:bg-blue-100">
                      {(() => {
                        const parts = focusedTask.content.split(
                          /((?:[\/\#]?(?:PO|PR|INV|EXP|MUT|WO|BG|GIRO|SJ|PPN)[A-Z0-9-]*-\d+[A-Z0-9-]*|[\/\#]?(?:PO|PR|INV|EXP|MUT|WO|BG|GIRO|SJ)-\d+)\b)/gi
                        );
                        return parts.map((part, idx) => {
                          const cleanPart = part.replace(/^[\/\#]+/, "");
                          const matchedDocIndex = resolvedDocList.findIndex(
                            (d) => d.number.toUpperCase() === cleanPart.toUpperCase()
                          );
                          if (matchedDocIndex !== -1) {
                            const doc = resolvedDocList[matchedDocIndex];
                            const isCurrent = matchedDocIndex === safeActiveDocIndex;
                            return (
                              <span
                                key={idx}
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 mx-0.5 rounded-lg text-xs font-bold transition-all align-middle cursor-pointer ${
                                  isCurrent
                                    ? "bg-blue-600 text-white shadow-2xs"
                                    : "bg-blue-100/90 hover:bg-blue-200 text-blue-900 border border-blue-200/70"
                                }`}
                                onClick={() => setActiveDocIndex(matchedDocIndex)}
                                title={`Klik untuk tampilkan ${doc.number} (${doc.source}) di panel`}
                              >
                                <FileText className="h-3 w-3 inline shrink-0" />
                                <span>{cleanPart}</span>
                                <Link
                                  href={doc.moduleLink}
                                  onClick={(e) => e.stopPropagation()}
                                  className="hover:opacity-75 inline-flex items-center text-current ml-0.5"
                                  title={`Buka Halaman Dokumen ${doc.number}`}
                                >
                                  <ArrowUpRight className="h-3 w-3 inline" />
                                </Link>
                              </span>
                            );
                          }
                          return part;
                        });
                      })()}
                    </div>
                  </div>

                  {/* Tags */}
                  {focusedTask.tags && focusedTask.tags.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap pt-2">
                      <Tag className="h-3.5 w-3.5 text-slate-400" />
                      {focusedTask.tags.map((t) => (
                        <span
                          key={t}
                          className="px-2.5 py-1 bg-slate-100 text-slate-700 text-xs font-mono rounded-lg border border-slate-200/60"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Follow-up Notes Timeline Card */}
            <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-blue-600" />
                  <h3 className="text-sm font-bold text-slate-900">
                    Tindak Lanjut & Riwayat Catatan ({currentFollowUps.length})
                  </h3>
                </div>
                <span className="text-[11px] text-slate-400">Tersinkron otomatis</span>
              </div>

              {/* Existing Follow ups */}
              {currentFollowUps.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-2">
                  Belum ada catatan tindak lanjut tambahan untuk tugas ini.
                </p>
              ) : (
                <div className="space-y-3">
                  {currentFollowUps.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5 space-y-1"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-slate-800 flex items-center gap-1.5">
                          <CheckCheck className="h-3.5 w-3.5 text-blue-600" />
                          <span>{item.author}</span>
                        </span>
                        <span className="text-slate-400">{item.time}</span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line pl-5">
                        {item.text}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Add Follow Up Input */}
              <form onSubmit={handleAddFollowUpNote} className="pt-2">
                <div className="relative">
                  <textarea
                    rows={2}
                    value={newFollowUpText}
                    onChange={(e) => setNewFollowUpText(e.target.value)}
                    placeholder="Tulis catatan perkembangan atau update progres kerja..."
                    className="w-full pl-3 pr-24 py-2.5 rounded-2xl border border-slate-200 text-xs focus:outline-none focus:border-blue-500 bg-slate-50/50 focus:bg-white transition-all leading-relaxed"
                  />
                  <button
                    type="submit"
                    disabled={!newFollowUpText.trim()}
                    className="absolute right-2 bottom-2.5 px-3 py-1.5 rounded-xl bg-blue-600 disabled:bg-slate-300 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1 cursor-pointer"
                  >
                    <Send className="h-3 w-3" />
                    <span>Kirim</span>
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Right Column (5 cols): Embedded Related Document Inspector (NO POP UP!) */}
          <div className="lg:col-span-5 space-y-6">
            {activeDocDetail ? (
              /* LIVE EMBEDDED DOCUMENT CARD (DYNAMIC CAROUSEL) */
              <div className="rounded-3xl border border-blue-200/80 bg-gradient-to-b from-blue-50/40 via-white to-white p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-blue-100">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white shadow-2xs">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider block">
                        Dokumen Finansial Terkait {resolvedDocList.length > 1 ? `(${resolvedDocList.length})` : ""}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900">
                        {activeDocDetail.number}
                      </h4>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800">
                      {activeDocDetail.status}
                    </span>

                    {/* Carousel Prev / Next Controls if multiple docs */}
                    {resolvedDocList.length > 1 && (
                      <div className="flex items-center gap-1 bg-slate-100/90 rounded-xl p-0.5 border border-slate-200/80">
                        <button
                          type="button"
                          onClick={handlePrevDoc}
                          className="p-1 rounded-lg hover:bg-white text-slate-600 hover:text-blue-600 transition-all cursor-pointer shadow-2xs"
                          title="Dokumen Sebelumnya"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <span className="text-[11px] font-bold text-slate-700 px-1.5 num select-none">
                          {safeActiveDocIndex + 1}/{resolvedDocList.length}
                        </span>
                        <button
                          type="button"
                          onClick={handleNextDoc}
                          className="p-1 rounded-lg hover:bg-white text-slate-600 hover:text-blue-600 transition-all cursor-pointer shadow-2xs"
                          title="Dokumen Selanjutnya"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Dynamic Horizontal Selector Tabs if multiple docs */}
                {resolvedDocList.length > 1 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar">
                    {resolvedDocList.map((doc, idx) => {
                      const isActive = idx === safeActiveDocIndex;
                      return (
                        <button
                          key={doc.number}
                          type="button"
                          onClick={() => setActiveDocIndex(idx)}
                          className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 flex items-center gap-1.5 text-xs cursor-pointer ${
                            isActive
                              ? "bg-blue-600 text-white shadow-xs"
                              : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                          }`}
                        >
                          <span>{doc.number}</span>
                          <span
                            className={`text-[10px] px-1.5 py-0.2 rounded-md ${
                              isActive ? "bg-blue-700 text-blue-100" : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            {doc.source}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Metadata Grid */}
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Tipe Dokumen:</span>
                    <span className="font-bold text-slate-800">{activeDocDetail.type}</span>
                  </div>

                  <div className="flex items-center justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">{activeDocDetail.partyRole}:</span>
                    <span className="font-bold text-slate-900">{activeDocDetail.partyName}</span>
                  </div>

                  <div className="flex items-center justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Tanggal Terbit:</span>
                    <span className="font-medium text-slate-800">{activeDocDetail.date}</span>
                  </div>

                  <div className="flex items-center justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Jatuh Tempo:</span>
                    <span className="font-medium text-slate-800">{activeDocDetail.dueDate}</span>
                  </div>

                  <div className="flex items-center justify-between py-1.5 bg-blue-50/70 px-3 rounded-xl">
                    <span className="font-bold text-blue-900">Total Transaksi:</span>
                    <span className="text-base font-black text-blue-700 num">
                      {formatIDR(activeDocDetail.total)}
                    </span>
                  </div>
                </div>

                {/* Items breakdown if any */}
                {activeDocDetail.items && activeDocDetail.items.length > 0 && (
                  <div className="space-y-2 pt-2">
                    <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                      Rincian Barang / Layanan:
                    </span>
                    <div className="rounded-xl border border-slate-200 overflow-hidden text-[11px]">
                      <table className="w-full text-left">
                        <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                          <tr>
                            <th className="p-2">Item</th>
                            <th className="p-2 text-right">Qty</th>
                            <th className="p-2 text-right">Subtotal</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {activeDocDetail.items.map((it: any, idx: number) => (
                            <tr key={idx}>
                              <td className="p-2 font-medium text-slate-800">{it.name}</td>
                              <td className="p-2 text-right text-slate-600 num">{it.quantity}</td>
                              <td className="p-2 text-right font-bold text-slate-900 num">
                                {formatIDR(it.total)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Jump to Printable Document Page Button */}
                <div className="pt-2">
                  <Link
                    href={activeDocDetail.moduleLink}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-xs group"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>Buka Halaman Penuh & Cetak Dokumen ({activeDocDetail.number})</span>
                    <ArrowUpRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </Link>
                </div>
              </div>
            ) : (
              /* No related document card */
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
                <div className="flex items-center gap-2">
                  <Paperclip className="h-4 w-4 text-slate-400" />
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Dokumen Finansial Terkait
                  </h4>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Catatan ini tidak terikat secara otomatis dengan nomor Purchase Order, Faktur, atau Mutasi Bank. Anda dapat menambahkan referensi dokumen kapan saja melalui tombol <strong>Edit Catatan</strong>.
                </p>
              </div>
            )}

            {/* List of ALL related documents when count > 1 */}
            {resolvedDocList.length > 1 && (
              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-blue-600" />
                    <span>Daftar {resolvedDocList.length} Dokumen Terkait:</span>
                  </h4>
                  <span className="text-[10px] font-semibold text-slate-400">Klik untuk navigasi cepat</span>
                </div>

                <div className="space-y-2">
                  {resolvedDocList.map((doc, idx) => {
                    const isCurrent = idx === safeActiveDocIndex;
                    return (
                      <div
                        key={doc.number}
                        className={`p-3 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                          isCurrent
                            ? "border-blue-300 bg-blue-50/50 shadow-2xs"
                            : "border-slate-100 bg-slate-50/60 hover:bg-slate-50 hover:border-slate-200"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setActiveDocIndex(idx)}
                          className="min-w-0 flex-1 text-left flex items-center gap-2.5 cursor-pointer"
                        >
                          <div
                            className={`h-7 w-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                              isCurrent ? "bg-blue-600 text-white" : "bg-slate-200 text-slate-700"
                            }`}
                          >
                            {idx + 1}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-xs text-slate-900 truncate">
                                {doc.number}
                              </span>
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-200/80 text-slate-700 font-semibold shrink-0">
                                {doc.source}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 truncate mt-0.5">
                              {doc.partyName} {doc.total > 0 ? `• ${formatIDR(doc.total)}` : ""}
                            </div>
                          </div>
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {!isCurrent && (
                            <button
                              type="button"
                              onClick={() => setActiveDocIndex(idx)}
                              className="px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-600 hover:text-blue-600 hover:bg-white border border-slate-200 transition-colors cursor-pointer"
                            >
                              Panel
                            </button>
                          )}
                          <Link
                            href={doc.moduleLink}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-600 text-blue-600 hover:text-white transition-colors text-[11px] font-bold"
                            title={`Buka langsung halaman transaksi ${doc.number} di modul ${doc.source}`}
                          >
                            <span>Halaman</span>
                            <ArrowUpRight className="h-3 w-3" />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quick Context Card */}
            <div className="rounded-3xl border border-slate-200/80 bg-slate-50/60 p-5 space-y-2.5 text-xs text-slate-600">
              <h4 className="font-bold text-slate-800 flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 text-amber-600" />
                <span>Tata Kelola Catatan Asia Plastik</span>
              </h4>
              <p className="leading-relaxed text-[11px]">
                Seluruh catatan instruksi dan memo operasional tersimpan secara permanen dalam audit trail sistem. Perubahan status menjadi selesai akan langsung tercatat ke dalam log aktivitas perusahaan.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // RENDER MASTER HUB / LIST VIEW
  // ==========================================
  return (
    <div className="space-y-6">
      {/* Page Title & Context Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Tugas & Catatan Finansial
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Dedicated page untuk mengelola seluruh catatan operasional, instruksi kerja, dan memo keuangan tanpa pop up.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleOpenInlineCreator}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-blue-600 text-white font-semibold text-xs shadow-xs hover:bg-blue-700 transition-all active:scale-[0.98] cursor-pointer"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Buat Catatan / Tugas Baru</span>
          </button>
        </div>
      </div>

      {/* Main Tabs: "Daftar Tugas Tim" vs "Semua Catatan Sistem" */}
      <div className="flex items-center gap-4 border-b border-slate-200 pb-1">
        <button
          type="button"
          onClick={() => setActiveMainTab("tasks")}
          className={`pb-2.5 font-bold text-xs sm:text-sm transition-colors relative cursor-pointer ${
            activeMainTab === "tasks"
              ? "text-blue-600"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckSquare className="h-4 w-4" />
            <span>Daftar Tugas & Memo Tim</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-mono">
              {totalTasks}
            </span>
          </span>
          {activeMainTab === "tasks" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-full" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveMainTab("catatan")}
          className={`pb-2.5 font-bold text-xs sm:text-sm transition-colors relative cursor-pointer ${
            activeMainTab === "catatan"
              ? "text-blue-600"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          <span className="flex items-center gap-2">
            <BookOpen className="h-4 w-4" />
            <span>Semua Catatan Sistem (Integrated Hub)</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-bold">
              {allSystemNotes.length}
            </span>
          </span>
          {activeMainTab === "catatan" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-full" />
          )}
        </button>
      </div>

      {/* INLINE NOTE CREATOR (Direct on page, NO POP UP!) */}
      {showInlineCreator && (
        <div className="rounded-3xl border-2 border-blue-500/30 bg-blue-50/20 p-6 shadow-sm space-y-4 animate-scale-in">
          <div className="flex items-center justify-between pb-3 border-b border-blue-200/60">
            <div className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-900">
                Form Catatan & Tugas Baru (Langsung di Halaman)
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowInlineCreator(false)}
              className="p-1.5 rounded-xl hover:bg-slate-200/60 text-slate-400 hover:text-slate-700 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSaveCreateInline} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Judul Catatan / Tugas <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="Contoh: Verifikasi pembayaran DP mesin blow molding MP70D-2"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Prioritas (Severity)
                </label>
                <select
                  value={formSeverity}
                  onChange={(e) => setFormSeverity(e.target.value as TaskSeverity)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:border-blue-500"
                >
                  {ALL_SEVERITIES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tipe / Kategori Catatan
                </label>
                <select
                  value={formType}
                  onChange={(e) => setFormType(e.target.value as TaskType)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:border-blue-500"
                >
                  {ALL_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Rincian & Instruksi Lengkap
              </label>
              <SlashDocumentTextarea
                rows={4}
                value={formContent}
                onChange={setFormContent}
                availableDocs={slashDocOptions}
                placeholder="Tuliskan detail instruksi kerja, pihak terkait, atau ketik '/' untuk menyisipkan dokumen finansial..."
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Batas Waktu (Due Date)
                </label>
                <DatePicker
                  value={formDueDate}
                  onChange={(val) => setFormDueDate(val)}
                  placeholder="Pilih tanggal..."
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Penanggung Jawab (PIC)
                </label>
                <input
                  type="text"
                  value={formAssignee}
                  onChange={(e) => setFormAssignee(e.target.value)}
                  placeholder="Contoh: Direktur Utama"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Dokumen Terkait (PO/Faktur/Mutasi)
                </label>
                <input
                  type="text"
                  value={formRelatedDoc}
                  onChange={(e) => setFormRelatedDoc(e.target.value)}
                  placeholder="Contoh: PO-2026-004"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowInlineCreator(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1.5"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Simpan Catatan ke Sistem</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* VIEW 1: DAFTAR TUGAS & MEMO TIM */}
      {activeMainTab === "tasks" && (
        <div className="space-y-6">
          {/* KPI Stats Overview Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-3xl border border-slate-100 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Total Tugas
                </span>
                <div className="h-8 w-8 rounded-xl bg-slate-50 flex items-center justify-center text-slate-600">
                  <Layers className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 text-2xl font-black text-slate-900 num">
                {totalTasks}
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                Semua catatan & instruksi kerja
              </p>
            </div>

            <div className="rounded-3xl border border-rose-100 bg-rose-50/40 p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-rose-700 uppercase tracking-wider">
                  Prioritas Kritis
                </span>
                <div className="h-8 w-8 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
                  <ShieldAlert className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 text-2xl font-black text-rose-700 num">
                {urgentTasks}
              </div>
              <p className="mt-1 text-[11px] text-rose-600/80 font-medium">
                Perlu tindakan & persetujuan cepat
              </p>
            </div>

            <div className="rounded-3xl border border-amber-100 bg-amber-50/40 p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-700 uppercase tracking-wider">
                  Tugas Tertunda
                </span>
                <div className="h-8 w-8 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
                  <Clock className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 text-2xl font-black text-amber-700 num">
                {pendingTasks}
              </div>
              <p className="mt-1 text-[11px] text-amber-600/80 font-medium">
                Belum diselesaikan / in progress
              </p>
            </div>

            <div className="rounded-3xl border border-emerald-100 bg-emerald-50/40 p-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
                  Telah Selesai
                </span>
                <div className="h-8 w-8 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 text-2xl font-black text-emerald-700 num">
                {completedTasks}
              </div>
              <p className="mt-1 text-[11px] text-emerald-600/80 font-medium">
                Telah diverifikasi & beres
              </p>
            </div>
          </div>

          {/* Filter and Search Bar */}
          <div className="rounded-3xl border border-slate-100 bg-white p-4 shadow-xs space-y-3">
            <div className="flex flex-col md:flex-row items-center justify-between gap-3">
              {/* Status Tabs */}
              <div className="flex items-center gap-1.5 p-1 bg-slate-50 border border-slate-100 rounded-2xl w-full md:w-auto">
                <button
                  type="button"
                  onClick={() => setStatusFilter("semua")}
                  className={`flex-1 md:flex-initial px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                    statusFilter === "semua"
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Semua ({totalTasks})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter("tertunda")}
                  className={`flex-1 md:flex-initial px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                    statusFilter === "tertunda"
                      ? "bg-amber-500 text-white shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Tertunda ({pendingTasks})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter("selesai")}
                  className={`flex-1 md:flex-initial px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                    statusFilter === "selesai"
                      ? "bg-emerald-600 text-white shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Selesai ({completedTasks})
                </button>
              </div>

              {/* Search Bar */}
              <div className="relative w-full md:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari tugas, PJ, dokumen..."
                  className="w-full pl-9 pr-4 py-2 rounded-2xl border border-slate-200 text-xs bg-slate-50/50 focus:bg-white focus:border-blue-500 focus:outline-none transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Dropdowns Filters */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 mr-1">
                <Filter className="h-3.5 w-3.5 text-slate-400" />
                <span>Filter:</span>
              </div>

              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium bg-white text-slate-700 hover:border-slate-300 focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value="semua">Semua Severity</option>
                {ALL_SEVERITIES.map((s) => (
                  <option key={s} value={s}>
                    Severity: {s}
                  </option>
                ))}
              </select>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium bg-white text-slate-700 hover:border-slate-300 focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value="semua">Semua Tipe Tugas</option>
                {ALL_TYPES.map((t) => (
                  <option key={t} value={t}>
                    Tipe: {t}
                  </option>
                ))}
              </select>

              <div className="ml-auto flex items-center gap-1.5">
                <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium bg-white text-slate-700 hover:border-slate-300 focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="severity">Urutkan: Prioritas / Severity</option>
                  <option value="dueDate">Urutkan: Tanggal Jatuh Tempo</option>
                  <option value="created">Urutkan: Tanggal Dibuat</option>
                </select>
              </div>
            </div>
          </div>

          {/* Task Cards Grid */}
          {filteredTasks.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 mb-3">
                <CheckSquare className="h-6 w-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">
                Tidak ada tugas yang sesuai
              </h3>
              <p className="mt-1 text-xs text-slate-400 max-w-sm mx-auto">
                Coba sesuaikan kata kunci atau ubah pengaturan filter di atas.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredTasks.map((task) => {
                const severityCfg =
                  SEVERITY_CONFIG[task.severity] || SEVERITY_CONFIG.Sedang;
                const typeCfg = TYPE_CONFIG[task.type] || TYPE_CONFIG["Catatan Internal"];
                const SeverityIcon = severityCfg.icon;

                return (
                  <div
                    key={task.id}
                    onClick={() => setFocusedTask(task)}
                    className={`rounded-3xl border p-5 flex flex-col justify-between transition-all duration-200 shadow-xs hover:shadow-md cursor-pointer group/card ${
                      task.completed
                        ? "bg-slate-50/70 border-slate-200/80 opacity-80"
                        : task.severity === "Kritis"
                        ? "bg-white border-rose-200 ring-1 ring-rose-50"
                        : "bg-white border-slate-100 hover:border-slate-200"
                    }`}
                  >
                    <div>
                      {/* Top Badges */}
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${severityCfg.badgeClass}`}
                          >
                            <SeverityIcon className="h-3 w-3" />
                            <span>{severityCfg.label}</span>
                          </span>

                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${typeCfg.badgeClass}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${typeCfg.dotClass}`} />
                            <span>{typeCfg.label}</span>
                          </span>
                        </div>

                        <div
                          className="flex items-center gap-1 opacity-70 group-hover/card:opacity-100 transition-opacity"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setFocusedTask(task);
                              handleStartInlineEdit(task);
                            }}
                            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                            title="Edit Catatan"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTask(task.id)}
                            className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Hapus Catatan"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Title & Checkbox */}
                      <div className="flex items-start gap-2.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleTask(task.id);
                          }}
                          className={`mt-0.5 shrink-0 h-5 w-5 rounded-lg border flex items-center justify-center transition-all ${
                            task.completed
                              ? "bg-emerald-600 border-emerald-600 text-white"
                              : "border-slate-300 hover:border-slate-400 bg-white"
                          }`}
                        >
                          {task.completed && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                        </button>
                        <h4
                          className={`text-sm font-bold text-slate-900 group-hover/card:text-blue-600 transition-colors line-clamp-2 ${
                            task.completed ? "line-through text-slate-400" : ""
                          }`}
                        >
                          {task.title}
                        </h4>
                      </div>

                      {/* Content Preview */}
                      <p className="mt-2 text-xs text-slate-500 line-clamp-3 leading-relaxed pl-7">
                        {task.content}
                      </p>

                      {/* Related Doc Pills (Dynamic for all detected documents) */}
                      {(() => {
                        const docs = extractRelatedDocNumbers(task);
                        if (docs.length === 0) return null;
                        return (
                          <div className="mt-3 pl-7 flex items-center gap-1.5 flex-wrap">
                            {docs.map((d) => (
                              <Link
                                key={d}
                                href={`/dokumen?id=${encodeURIComponent(d)}`}
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-200 text-[10px] font-bold transition-colors group/pill"
                                title={`Buka halaman & cetak dokumen ${d}`}
                              >
                                <FileText className="h-3 w-3" />
                                <span>{d}</span>
                                <ArrowUpRight className="h-2.5 w-2.5 opacity-60 group-hover/pill:opacity-100" />
                              </Link>
                            ))}
                          </div>
                        );
                      })()}
                    </div>

                    {/* Bottom Metadata */}
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        <span>{task.dueDate || task.createdAt}</span>
                      </div>
                      <span className="font-semibold text-slate-600 truncate max-w-[120px]">
                        {task.assignee || "Semua"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: SEMUA CATATAN SISTEM (INTEGRATED HUB) */}
      {activeMainTab === "catatan" && (
        <div className="space-y-6">
          {/* Header Banner */}
          <div className="rounded-3xl border border-blue-200/80 bg-gradient-to-r from-blue-50/70 via-indigo-50/40 to-white p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-600 text-white uppercase tracking-wider">
                  Daftar Catatan
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  Total {allSystemNotes.length} Catatan Terkumpul
                </span>
              </div>
              <h2 className="text-lg font-bold text-slate-900 mt-1">
                Pusat Semua Catatan Operasional Bisnis Asia Plastik
              </h2>
              <p className="text-xs text-slate-600 mt-0.5 max-w-2xl leading-relaxed">
                Menghubungkan catatan instruksi dari Faktur Penjualan, Purchase Order Pembelian, Pengeluaran Beban, Mutasi Bank, serta Memo Tugas Tim ke dalam satu repositori terpadu tanpa pop up.
              </p>
            </div>

            <button
              type="button"
              onClick={handleOpenInlineCreator}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-blue-600 text-white font-bold text-xs shadow-xs hover:bg-blue-700 transition-all shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Tambah Catatan Baru</span>
            </button>
          </div>

          {/* Filter & Search Bar for Notes */}
          <div className="rounded-3xl border border-slate-100 bg-white p-4 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
            {/* Module Filter Tabs */}
            <div className="flex items-center gap-1 p-1 bg-slate-50 border border-slate-100 rounded-2xl overflow-x-auto w-full md:w-auto">
              {[
                { id: "semua", label: "Semua Modul" },
                { id: "Tugas & Tim", label: "Tugas & Tim" },
                { id: "Penjualan", label: "Penjualan" },
                { id: "Pembelian", label: "Pembelian" },
                { id: "Biaya", label: "Biaya" },
                { id: "Kas & Bank", label: "Kas & Bank" },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setModuleFilter(m.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    moduleFilter === m.id
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Search Input */}
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari teks catatan, dokumen, pihak..."
                className="w-full pl-9 pr-4 py-2 rounded-2xl border border-slate-200 text-xs bg-slate-50/50 focus:bg-white focus:border-blue-500 focus:outline-none transition-all"
              />
            </div>
          </div>

          {/* System Notes List */}
          {filteredSystemNotes.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-12 text-center">
              <BookOpen className="h-8 w-8 mx-auto text-slate-300 mb-2" />
              <h4 className="text-sm font-bold text-slate-800">
                Tidak ada catatan yang ditemukan
              </h4>
              <p className="mt-1 text-xs text-slate-400">
                Coba sesuaikan kata kunci pencarian atau ganti filter modul.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredSystemNotes.map((note) => {
                const getModuleBadgeColor = (mod: string) => {
                  switch (mod) {
                    case "Tugas & Tim":
                      return "bg-indigo-50 text-indigo-700 border-indigo-200";
                    case "Penjualan":
                      return "bg-sky-50 text-sky-700 border-sky-200";
                    case "Pembelian":
                      return "bg-purple-50 text-purple-700 border-purple-200";
                    case "Biaya":
                      return "bg-rose-50 text-rose-700 border-rose-200";
                    case "Kas & Bank":
                      return "bg-emerald-50 text-emerald-700 border-emerald-200";
                    default:
                      return "bg-slate-50 text-slate-700 border-slate-200";
                  }
                };

                return (
                  <div
                    key={note.id}
                    onClick={() => {
                      if (note.rawTask) {
                        setFocusedTask(note.rawTask);
                      } else {
                        // Open virtual detail
                        setFocusedTask({
                          id: note.id,
                          title: note.title,
                          content: note.noteText,
                          severity: "Sedang",
                          type: "Catatan Internal",
                          completed: note.statusBadge === "Lunas" || note.statusBadge === "Selesai",
                          createdAt: note.date,
                          author: note.author,
                          assignee: note.partyName,
                          relatedDoc: note.docNumber,
                        });
                      }
                    }}
                    className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs hover:shadow-md hover:border-blue-300 transition-all cursor-pointer group flex flex-col justify-between"
                  >
                    <div>
                      {/* Top Badges */}
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${getModuleBadgeColor(
                              note.sourceModule
                            )}`}
                          >
                            {note.sourceModule}
                          </span>

                          {(() => {
                            const docs = extractRelatedDocNumbers({
                              relatedDoc: note.docNumber,
                              title: note.title,
                              content: note.noteText,
                            });
                            if (docs.length === 0) return null;
                            return (
                              <div className="flex items-center gap-1 flex-wrap">
                                {docs.map((d) => (
                                  <Link
                                    key={d}
                                    href={`/dokumen?id=${encodeURIComponent(d)}`}
                                    onClick={(e) => e.stopPropagation()}
                                    className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-md bg-slate-100 hover:bg-blue-600 text-slate-700 hover:text-white transition-colors inline-flex items-center gap-0.5"
                                    title={`Buka halaman & cetak dokumen ${d}`}
                                  >
                                    <span>{d}</span>
                                    <ArrowUpRight className="h-2.5 w-2.5 opacity-60" />
                                  </Link>
                                ))}
                              </div>
                            );
                          })()}
                        </div>

                        <span className="text-[11px] text-slate-400">
                          {note.date}
                        </span>
                      </div>

                      {/* Title */}
                      <h4 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                        {note.title}
                      </h4>

                      {/* Content Preview */}
                      <div className="mt-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs text-slate-700 leading-relaxed font-normal whitespace-pre-line line-clamp-4">
                        {note.noteText}
                      </div>
                    </div>

                    {/* Footer Info */}
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                      <span className="text-slate-500 font-medium">
                        Pihak: <strong className="text-slate-800">{note.partyName || "-"}</strong>
                      </span>

                      <span className="font-bold text-blue-600 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                        <span>Buka Halaman Dedicated</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function TugasPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-xs text-slate-400">
          Memuat catatan dan tugas finansial...
        </div>
      }
    >
      <TugasPageContent />
    </Suspense>
  );
}
