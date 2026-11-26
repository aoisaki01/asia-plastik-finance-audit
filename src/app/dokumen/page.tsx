"use client";

import React, { useState, useMemo, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Printer,
  ArrowLeft,
  ArrowUpRight,
  Check,
  FileText,
  Building2,
  Calendar,
  CreditCard,
  Copy,
  DollarSign,
  Download,
  Share2,
  ShieldCheck,
  Tag,
  User,
  Clock,
  AlertTriangle,
  Layers,
  BookOpen,
  Edit3,
  Plus,
  Trash2,
  ExternalLink,
  Package,
  CheckCircle2,
  MapPin,
  Phone,
  Mail,
  Send,
  Sparkles,
  ArrowRight,
  ShieldAlert,
} from "lucide-react";
import { useAppContext } from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import { canAccessDocument } from "@/lib/auth-policy";
import { useRtdbState } from "@/lib/useRtdbState";
import {
  PURCHASE_DOCS,
  SALES_DOCS,
  EXPENSES,
  BANK_MUTATIONS,
  GIRO_DOCS,
  WORK_ORDERS,
  DEFAULT_TASK_NOTES,
  BANK_ACCOUNTS,
  VENDORS,
  PurchaseDoc,
  SalesDoc,
  ExpenseItem,
  BankMutation,
  GiroDoc,
  WorkOrderItem,
  PersonalTaskNote,
  BankAccount,
  VendorItem,
} from "@/data/mock-data";
import { formatIDR } from "@/lib/format";
import { StatusBadge, Modal, PrimaryButton, SecondaryButton } from "@/components/ui/Primitives";
import { PaymentModal, PaymentConfirmData } from "@/components/PaymentModal";

interface DocumentDetailItem {
  id: string;
  name: string;
  sku?: string;
  category?: string;
  qty: number;
  unit: string;
  price: number;
  total: number;
  notes?: string;
}

interface UnifiedDocDetail {
  number: string;
  type: string;
  sourceModule:
    | "Pembelian"
    | "Penjualan"
    | "Biaya"
    | "Biaya & Anggaran"
    | "Kas & Bank"
    | "Inventori"
    | "Giro"
    | "Pemenuhan"
    | "Akuntansi";
  backHref: string;
  partyName: string;
  partyRole: string;
  partyPhone?: string;
  partyAddress?: string;
  partyEmail?: string;
  warehouse?: string;
  date: string;
  dueDate: string;
  paymentTerm?: string;
  status: string;
  subtotal: number;
  ppnAmount: number;
  ppnRate: number;
  total: number;
  paid: number;
  remaining: number;
  description?: string;
  paymentNote?: string;
  items: DocumentDetailItem[];
  bankAccountTarget?: string;
  rawDoc?: any;
}

function DokumenDetailPageContent() {
  const { notify } = useAppContext();
  const { authorizedRecord } = useAuth();
  const userRole = authorizedRecord?.role ?? "Owner";
  const searchParams = useSearchParams();
  const router = useRouter();

  const docIdParam =
    searchParams.get("id") ||
    searchParams.get("doc") ||
    searchParams.get("number") ||
    "PO-5703";

  // Deteksi jika parameter adalah ID / Email Pengguna (bukan nomor dokumen transaksi)
  const isUserProfileParam = useMemo(() => {
    const raw = docIdParam.trim();
    return (
      raw.includes("@") ||
      raw.toUpperCase().startsWith("USR-") ||
      raw.toUpperCase().startsWith("USER-")
    );
  }, [docIdParam]);

  React.useEffect(() => {
    if (isUserProfileParam) {
      router.replace(`/pengguna?id=${encodeURIComponent(docIdParam.trim())}`);
    }
  }, [isUserProfileParam, docIdParam, router]);

  // RTDB collections
  const [purchaseDocs, setPurchaseDocs] = useRtdbState<PurchaseDoc[]>("purchase_docs", PURCHASE_DOCS);
  const [salesDocs, setSalesDocs] = useRtdbState<SalesDoc[]>("sales_docs", SALES_DOCS);
  const [expenses, setExpenses] = useRtdbState<ExpenseItem[]>("expenses", EXPENSES);
  const [giroDocs] = useRtdbState<GiroDoc[]>("giro_docs", GIRO_DOCS);
  const [workOrders] = useRtdbState<WorkOrderItem[]>("work_orders", WORK_ORDERS);
  const [bankMutations, setBankMutations] = useRtdbState<BankMutation[]>("bank_mutations", BANK_MUTATIONS);
  const [tasks] = useRtdbState<PersonalTaskNote[]>("personal_notes", DEFAULT_TASK_NOTES);
  const [vendors] = useRtdbState<VendorItem[]>("vendors", VENDORS);
  const [bankAccounts, setBankAccounts] = useRtdbState<BankAccount[]>("bank_accounts", BANK_ACCOUNTS);
  const [docOverrides, setDocOverrides] = useRtdbState<Record<string, Partial<UnifiedDocDetail>>>("document_overrides", {});

  // Payment Recording Modal on Dedicated Page
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payAccountId, setPayAccountId] = useState("");
  const [payNote, setPayNote] = useState("");

  // Edit Document Modal (Full Editing: Party, Dates, Terms, Bank, Items, Prices, PPN, Notes)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editPartyName, setEditPartyName] = useState("");
  const [editType, setEditType] = useState("");
  const [editWarehouse, setEditWarehouse] = useState("");
  const [editStatus, setEditStatus] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editDueDate, setEditDueDate] = useState("");
  const [editPaymentTerm, setEditPaymentTerm] = useState("");
  const [editBankAccountTarget, setEditBankAccountTarget] = useState("");
  const [editPartyAddress, setEditPartyAddress] = useState("");
  const [editPartyPhone, setEditPartyPhone] = useState("");
  const [editNote, setEditNote] = useState("");
  const [editPpnRate, setEditPpnRate] = useState<number>(11);
  const [editItems, setEditItems] = useState<DocumentDetailItem[]>([]);

  // Resolve Document cleanly from all available sources
  const documentDetail: UnifiedDocDetail = useMemo(() => {
    const rawCode = docIdParam.trim();
    const clean = rawCode.toUpperCase();

    const resolveBase = (): UnifiedDocDetail => {

    // 1. Check Purchase Docs
    const foundPurchase = (purchaseDocs || []).find(
      (p) =>
        p.number.toUpperCase() === clean ||
        p.id.toUpperCase() === clean ||
        clean.includes(p.number.toUpperCase()) ||
        p.number.toUpperCase().includes(clean)
    );
    if (foundPurchase) {
      const sub =
        foundPurchase.items && foundPurchase.items.length > 0
          ? foundPurchase.items.reduce((s, it) => s + it.total, 0)
          : Math.round(foundPurchase.total / 1.11);
      const ppn = Math.max(0, foundPurchase.total - sub);
      const itemsFormatted: DocumentDetailItem[] = (foundPurchase.items || []).map((it, idx) => ({
        id: `it-${idx}`,
        name: it.name,
        sku: it.sku || `SKU-${idx + 1}`,
        category: (it as any).category || "Bahan Baku Plastik",
        qty: it.qty,
        unit: it.unit,
        price: it.price,
        total: it.total,
        notes: it.notes,
      }));

      // Fallback single line item if items array empty
      if (itemsFormatted.length === 0) {
        itemsFormatted.push({
          id: "it-0",
          name: foundPurchase.description || "Pengadaan Barang & Operasional Pabrik",
          qty: 1,
          unit: "Paket",
          price: sub,
          total: sub,
        });
      }

      const vndObj = (vendors || []).find(
        (v) => v.name.toLowerCase() === foundPurchase.vendor.toLowerCase()
      );

      return {
        number: foundPurchase.number,
        type: foundPurchase.type || "Purchase Order",
        sourceModule: "Pembelian",
        backHref: "/pembelian",
        partyName: foundPurchase.vendor,
        partyRole: "Pemasok (Vendor)",
        partyPhone: vndObj?.phone || "+62 21-8990-1234",
        partyAddress: vndObj?.address || "Kawasan Industri MM2100, Cikarang Barat",
        partyEmail: vndObj?.email || "sales@rekanan.co.id",
        warehouse: foundPurchase.warehouse || "Gudang Utama Cikarang",
        date: foundPurchase.date,
        dueDate: foundPurchase.dueDate,
        paymentTerm: vndObj?.paymentTerm || "Net 30",
        status: foundPurchase.status,
        subtotal: sub,
        ppnAmount: ppn,
        ppnRate: 11,
        total: foundPurchase.total,
        paid: foundPurchase.paid,
        remaining: Math.max(0, foundPurchase.total - foundPurchase.paid),
        description: foundPurchase.description || foundPurchase.paymentNote,
        paymentNote: foundPurchase.paymentNote,
        items: itemsFormatted,
        bankAccountTarget: "BCA Giro Operasional (IDR) - 8830-192-888",
        rawDoc: foundPurchase,
      };
    }

    // 2. Check Sales Docs
    const foundSales = (salesDocs || []).find(
      (s) =>
        s.number.toUpperCase() === clean ||
        s.id.toUpperCase() === clean ||
        clean.includes(s.number.toUpperCase()) ||
        s.number.toUpperCase().includes(clean)
    );
    if (foundSales) {
      const sub =
        (foundSales as any).items && (foundSales as any).items.length > 0
          ? (foundSales as any).items.reduce((s: number, it: any) => s + it.total, 0)
          : Math.round(foundSales.total / 1.11);
      const ppn = Math.max(0, foundSales.total - sub);
      const itemsFormatted: DocumentDetailItem[] = (
        (foundSales as any).items || []
      ).map((it: any, idx: number) => ({
        id: `it-${idx}`,
        name: it.name,
        sku: it.sku || `SKU-SL-${idx + 1}`,
        category: it.category || "Kemasan Plastik",
        qty: it.qty || (it as any).quantity || 1,
        unit: it.unit || "Pcs",
        price: it.price || Math.round(it.total / (it.qty || 1)),
        total: it.total,
        notes: it.notes,
      }));

      if (itemsFormatted.length === 0) {
        itemsFormatted.push({
          id: "it-0",
          name: (foundSales as any).tag || "Faktur Penjualan Produk Kemasan Plastik Industri",
          qty: 1,
          unit: "Lot",
          price: sub,
          total: sub,
        });
      }

      return {
        number: foundSales.number,
        type: foundSales.type || "Faktur Penjualan",
        sourceModule: "Penjualan",
        backHref: "/penjualan",
        partyName: foundSales.customer,
        partyRole: "Pelanggan (Customer)",
        partyPhone: "+62 21-5501-7788",
        partyAddress: "Kawasan Industri Jatake, Tangerang, Banten",
        partyEmail: "procurement@client.co.id",
        warehouse: "Gudang Distribusi Jakarta",
        date: foundSales.date,
        dueDate: foundSales.dueDate,
        paymentTerm: "Net 30",
        status: foundSales.status,
        subtotal: sub,
        ppnAmount: ppn,
        ppnRate: 11,
        total: foundSales.total,
        paid: foundSales.paid,
        remaining: Math.max(0, foundSales.total - foundSales.paid),
        description: foundSales.paymentNote || (foundSales as any).tag,
        paymentNote: foundSales.paymentNote,
        items: itemsFormatted,
        bankAccountTarget: "BCA Escrow Asia Plastik - 8830-192-001",
        rawDoc: foundSales,
      };
    }

    // 3. Check Expenses
    const foundExpense = (expenses || []).find(
      (e) =>
        e.number?.toUpperCase() === clean ||
        e.id.toUpperCase() === clean ||
        clean.includes(e.number?.toUpperCase() || "") ||
        (e.number && e.number.toUpperCase().includes(clean))
    );
    if (foundExpense) {
      return {
        number: foundExpense.number || rawCode,
        type: `Voucher Pengeluaran Beban (${foundExpense.category})`,
        sourceModule: "Biaya & Anggaran",
        backHref: "/biaya-anggaran",
        partyName: foundExpense.payee,
        partyRole: "Penerima Dana / Vendor",
        partyPhone: "-",
        partyAddress: `Alokasi Tag / Proyek: ${foundExpense.tag || "Operasional Umum"}`,
        warehouse: `Tag Proyek: ${foundExpense.tag || "Operasional"}`,
        date: foundExpense.date,
        dueDate: (foundExpense as any).dueDate || foundExpense.date,
        paymentTerm: foundExpense.recurring ? `Pengeluaran ${foundExpense.recurring}` : "Tunai / Transfer Bank",
        status: foundExpense.status,
        subtotal: foundExpense.amount,
        ppnAmount: 0,
        ppnRate: 0,
        total: foundExpense.amount,
        paid: foundExpense.status === "Lunas" ? foundExpense.amount : 0,
        remaining: foundExpense.status === "Lunas" ? 0 : foundExpense.amount,
        description: (foundExpense as any).note || foundExpense.tag || `Pencatatan pengeluaran beban operasional ${foundExpense.category} untuk ${foundExpense.payee}`,
        items: [
          {
            id: `it-${foundExpense.id || "exp-1"}`,
            name: `${foundExpense.category} - ${foundExpense.payee}`,
            sku: foundExpense.number || `EXP-${foundExpense.id}`,
            category: foundExpense.category,
            qty: 1,
            unit: "Beban",
            price: foundExpense.amount,
            total: foundExpense.amount,
            notes: (foundExpense as any).note || `Alokasi Proyek: ${foundExpense.tag} • Sumber: ${foundExpense.source || "Sistem Keuangan"}`,
          },
        ],
        bankAccountTarget: "BCA Giro Operasional (IDR) - 8830-192-888",
        rawDoc: foundExpense,
      };
    }

    // 4. Check Work Orders
    const foundWo = (workOrders || []).find(
      (w) => w.woNumber.toUpperCase() === clean || clean.includes(w.woNumber.toUpperCase())
    );
    if (foundWo) {
      const estimatedCost = (foundWo.qtyTarget || 0) * (foundWo.stdCost || 25000);
      return {
        number: foundWo.woNumber,
        type: "Surat Perintah Kerja (SPK Produksi)",
        sourceModule: "Inventori",
        backHref: "/inventori-produksi",
        partyName: "Divisi Produksi Extrusion Cikarang",
        partyRole: "Unit Pelaksana Produksi",
        warehouse: "Lantai Pabrik Mesin MP70D Line 2",
        date: new Date().toISOString().split("T")[0],
        dueDate: new Date().toISOString().split("T")[0],
        paymentTerm: "Internal Manufacturing",
        status: foundWo.status,
        subtotal: estimatedCost,
        ppnAmount: 0,
        ppnRate: 0,
        total: estimatedCost,
        paid: estimatedCost,
        remaining: 0,
        description: `Perintah Produksi ${foundWo.product} target ${foundWo.qtyTarget} pcs (BOM Level: ${foundWo.bomLevel || "Level 1"})`,
        items: [
          {
            id: "it-wo-1",
            name: foundWo.product,
            sku: foundWo.woNumber,
            qty: foundWo.qtyTarget,
            unit: "Pcs",
            price: foundWo.stdCost || 25000,
            total: estimatedCost,
            notes: `Progres selesai: ${foundWo.qtyDone} / ${foundWo.qtyTarget} unit`,
          },
        ],
        rawDoc: foundWo,
      };
    }

    // 5. Check Bank Mutations
    const foundMut = (bankMutations || []).find(
      (m) => m.id.toUpperCase() === clean || clean.includes(m.id.toUpperCase())
    );
    if (foundMut) {
      return {
        number: foundMut.id,
        type: `Bukti Mutasi Kas & Bank (${foundMut.direction})`,
        sourceModule: "Kas & Bank",
        backHref: "/kas-bank?tab=mutasi",
        partyName: foundMut.accountId || "Rekening Kas & Bank",
        partyRole: "Akun Perusahaan",
        date: foundMut.date,
        dueDate: foundMut.date,
        paymentTerm: "Rekening Koran",
        status: foundMut.status,
        subtotal: foundMut.amount,
        ppnAmount: 0,
        ppnRate: 0,
        total: foundMut.amount,
        paid: foundMut.amount,
        remaining: 0,
        description: foundMut.description,
        items: [
          {
            id: "it-mut-1",
            name: foundMut.description,
            qty: 1,
            unit: "Transaksi",
            price: foundMut.amount,
            total: foundMut.amount,
            notes: `Arah: ${foundMut.direction === "CR" ? "Kredit / Dana Masuk" : "Debet / Dana Keluar"}`,
          },
        ],
        rawDoc: foundMut,
      };
    }

    // 6. Contextual Synthesized Document (e.g. PO-5703, INV-4746, EXP-2025-002, PO-0892 if dynamic)
    let synthesizedParty = "Pamerindo Indonesia";
    let synthesizedTotal = 99393840;
    let synthesizedType = "Purchase Order";
    let synthesizedModule: UnifiedDocDetail["sourceModule"] = "Pembelian";
    let synthesizedBack = "/pembelian";
    let synthesizedStatus = "Belum Dibayar";
    let synthesizedDate = "2026-11-14";
    let synthesizedDueDate = "2026-12-14";
    let synthesizedAddress = "Jl. Industri Selatan No. 18, Cikarang";
    let synthesizedPhone = "+62 21-8990-8888";
    let synthesizedNotes = `Dokumen ${rawCode} transaksi operasional ${synthesizedParty}`;
    let synthesizedItems: DocumentDetailItem[] = [];

    if (clean.includes("0892") || clean.includes("MITRA")) {
      synthesizedParty = "PT MITRA GLOBAL PLASTINDO";
      synthesizedTotal = 176601000;
      synthesizedType = "Purchase Order";
      synthesizedModule = "Pembelian";
      synthesizedBack = "/pembelian";
      synthesizedStatus = "Belum Dibayar";
      synthesizedDate = "2026-11-12";
      synthesizedDueDate = "2026-12-12";
      synthesizedAddress = "Jl. Industri Raya No. 45, Kawasan Industri Jababeka, Cikarang, Bekasi";
      synthesizedPhone = "+62 21-8933-2752";
      synthesizedNotes = "Ref Invoice Fisik: INV/2026/11/0892. Transfer Rekening Bank Mandiri 123-00-9876543-2 a/n PT MITRA GLOBAL PLASTINDO (Net 30)";
      synthesizedItems = [
        {
          id: "it-mgp-1",
          name: "Bijih Plastik PP (Polypropylene) Natural - Grade A",
          sku: "PP-NAT-A",
          category: "Bahan Baku Biji Plastik",
          qty: 5000,
          unit: "Kg",
          price: 18500,
          total: 92500000,
          notes: "Kawasan Industri Jababeka, Cikarang",
        },
        {
          id: "it-mgp-2",
          name: "Bahan Baku HDPE (High-Density Polyethylene) Red",
          sku: "HDPE-RED",
          category: "Bahan Baku Biji Plastik",
          qty: 3000,
          unit: "Kg",
          price: 19200,
          total: 57600000,
          notes: "Grade Blow Molding Red",
        },
        {
          id: "it-mgp-3",
          name: "Masterbatch Pewarna Plastik Blue (MB-BL01)",
          sku: "MB-BL01",
          category: "Aditif & Pewarna",
          qty: 200,
          unit: "Kg",
          price: 45000,
          total: 9000000,
          notes: "Pigment Blue Konsentrat",
        },
      ];
    } else if (clean.startsWith("SJ") || clean.startsWith("DO")) {
      synthesizedParty = "Armada Truk Internal Asia Plastik (B 9821 T)";
      synthesizedTotal = 83250000;
      synthesizedType = clean.startsWith("SJ") ? "Surat Jalan Pengiriman Barang" : "Delivery Order (DO)";
      synthesizedModule = "Pemenuhan";
      synthesizedBack = "/pemenuhan";
      synthesizedStatus = "Sedang Dikirim";
      synthesizedAddress = "Gudang Utama Cikarang ke Pabrik Customer";
      synthesizedNotes = `Surat Jalan Pengiriman ${rawCode} produk plastik roll HDPE & botol plastik`;
      synthesizedItems = [
        {
          id: "it-sj-1",
          name: "Kantong Plastik Roll HDPE 40x60 Transparan",
          sku: "ROLL-HDPE-4060",
          category: "Barang Jadi Logistik",
          qty: 500,
          unit: "Roll",
          price: 150000,
          total: 75000000,
          notes: "Kualitas food grade packing",
        },
        {
          id: "it-sj-2",
          name: "Jasa Ekspedisi & Handling Logistik Antar Pabrik",
          sku: "LOG-EXP-01",
          category: "Jasa Logistik",
          qty: 1,
          unit: "Trip",
          price: 8250000,
          total: 8250000,
          notes: "Truk B 9821 T Supir: Pak Bambang",
        },
      ];
    } else if (clean.startsWith("BGR")) {
      synthesizedParty = "Gudang Utama Cikarang (Inbound Receiving)";
      synthesizedTotal = 176601000;
      synthesizedType = "Bukti Penerimaan Gudang (BGR)";
      synthesizedModule = "Pemenuhan";
      synthesizedBack = "/pemenuhan";
      synthesizedStatus = "Diterima Sebagian";
      synthesizedNotes = `Bukti Penerimaan Fisik Gudang ${rawCode} untuk bahan baku plastik`;
      synthesizedItems = [
        {
          id: "it-bgr-1",
          name: "Penerimaan Bahan Baku Biji Plastik PP & HDPE",
          sku: "BGR-REC-01",
          category: "Inbound Gudang",
          qty: 8200,
          unit: "Kg",
          price: 18800,
          total: 154160000,
          notes: "Lolos uji QC jembatan timbang",
        },
      ];
    } else if (clean.startsWith("VND") || clean.startsWith("V-")) {
      synthesizedParty = "PT Duta Polimer Indonesia";
      synthesizedTotal = 250000000;
      synthesizedType = "Master Profil & Rekening Vendor Rekanan";
      synthesizedModule = "Pembelian";
      synthesizedBack = "/vendor";
      synthesizedStatus = "Aktif";
      synthesizedNotes = "Master data pemasok resmi resin plastik kualitas ekspor";
      synthesizedItems = [
        {
          id: "it-vnd-1",
          name: "Plafon Kredit Pengadaan Bahan Baku Resin",
          sku: "VND-CREDIT-LINE",
          category: "Kredit Vendor",
          qty: 1,
          unit: "Akun",
          price: 250000000,
          total: 250000000,
          notes: "Term Pembayaran Net 30",
        },
      ];
    } else if (clean.startsWith("JV")) {
      synthesizedParty = "Buku Besar & Pembukuan Double-Entry";
      synthesizedTotal = 125000000;
      synthesizedType = "Voucher Jurnal Umum Akuntansi";
      synthesizedModule = "Akuntansi";
      synthesizedBack = "/akuntansi";
      synthesizedStatus = "Tervalidasi";
      synthesizedNotes = `Voucher Jurnal ${rawCode} pembukuan berpasangan seimbang`;
      synthesizedItems = [
        {
          id: "it-jv-1",
          name: "Debet: Persediaan Bahan Baku / Aset Mesin",
          sku: "COA-11300",
          category: "Akun Debet",
          qty: 1,
          unit: "Voucher",
          price: 125000000,
          total: 125000000,
          notes: "Buku Besar Akuntansi",
        },
        {
          id: "it-jv-2",
          name: "Kredit: Hutang Usaha / Rekening Bank",
          sku: "COA-21100",
          category: "Akun Kredit",
          qty: 1,
          unit: "Voucher",
          price: 125000000,
          total: 125000000,
          notes: "Penyeimbang double-entry",
        },
      ];
    } else if (clean.startsWith("PR")) {
      synthesizedParty = "Divisi Maintenance & Produksi Pabrik";
      synthesizedTotal = 45000000;
      synthesizedType = "Purchase Request (Permintaan Pengadaan)";
      synthesizedModule = "Pembelian";
      synthesizedBack = "/pembelian";
      synthesizedStatus = "Menunggu Persetujuan";
      synthesizedNotes = "Pengajuan pengadaan suku cadang mesin extrusion blow molding";
      synthesizedItems = [
        {
          id: "it-pr-1",
          name: "Screw Barrel & Nozzle Extrusion Sparepart",
          sku: "SP-EXT-01",
          category: "Sparepart Mesin",
          qty: 2,
          unit: "Set",
          price: 22500000,
          total: 45000000,
          notes: "Penggantian rutin lini produksi 2",
        },
      ];
    } else if (clean.startsWith("INV") || clean.includes("4746") || clean.includes("3310")) {
      synthesizedParty = clean.includes("3310") ? "PT Yoewono Jaya Mandiri" : "PT Asia";
      synthesizedTotal = clean.includes("3310") ? 374625000 : 1906835700;
      synthesizedType = "Faktur Penjualan";
      synthesizedModule = "Penjualan";
      synthesizedBack = "/penjualan";
      synthesizedStatus = "Belum Dibayar";
    } else if (clean.startsWith("EXP") || clean.includes("2025-002")) {
      synthesizedParty = "Pamerindo Indonesia";
      synthesizedTotal = 99393840;
      synthesizedType = "Beban Operasional Sewa & Partisipasi";
      synthesizedModule = "Biaya & Anggaran";
      synthesizedBack = "/biaya-anggaran";
      synthesizedStatus = "Tertunda";
    } else if (clean.startsWith("PO") || clean.includes("5703")) {
      synthesizedParty = "Pamerindo Indonesia";
      synthesizedTotal = 99393840;
      synthesizedType = "Purchase Order";
      synthesizedModule = "Pembelian";
      synthesizedBack = "/pembelian";
      synthesizedStatus = "Belum Dibayar";
    }

    const sub = clean.includes("0892") || clean.includes("MITRA") ? 159100000 : Math.round(synthesizedTotal / 1.11);
    const ppn = clean.includes("0892") || clean.includes("MITRA") ? 17501000 : synthesizedTotal - sub;

    if (synthesizedItems.length === 0) {
      synthesizedItems.push({
        id: "it-syn-1",
        name: `Pengadaan / Penyerahan Barang Terkait ${rawCode}`,
        sku: `SKU-${rawCode}`,
        qty: 1,
        unit: "Lot",
        price: sub,
        total: sub,
        notes: "Spesifikasi komersial terverifikasi di sistem finansial",
      });
    }

    return {
      number: rawCode,
      type: synthesizedType,
      sourceModule: synthesizedModule,
      backHref: synthesizedBack,
      partyName: synthesizedParty,
      partyRole: synthesizedModule === "Pembelian" ? "Pemasok (Vendor)" : "Pelanggan",
      partyPhone: synthesizedPhone,
      partyAddress: synthesizedAddress,
      warehouse: "Gudang Utama Cikarang",
      date: synthesizedDate,
      dueDate: synthesizedDueDate,
      paymentTerm: "Net 30",
      status: synthesizedStatus,
      subtotal: sub,
      ppnAmount: ppn,
      ppnRate: 11,
      total: synthesizedTotal,
      paid: 0,
      remaining: synthesizedTotal,
      description: synthesizedNotes,
      items: synthesizedItems,
      bankAccountTarget: "BCA Giro Operasional Asia Plastik - 8830-192-888",
    };
  };

  const base = resolveBase();
  const override =
    docOverrides[clean] ||
    docOverrides[rawCode] ||
    docOverrides[rawCode.toUpperCase()] ||
    docOverrides[base.number.toUpperCase()];

  if (override) {
    return {
      ...base,
      ...override,
      items: override.items && override.items.length > 0 ? override.items : base.items,
    };
  }
  return base;
}, [
  docIdParam,
  purchaseDocs,
  salesDocs,
  expenses,
  workOrders,
  bankMutations,
  vendors,
  docOverrides,
]);

  // Find linked tasks/memos that reference this document
  const linkedTasks = useMemo(() => {
    const cleanNum = documentDetail.number.toUpperCase();
    return (tasks || []).filter((t) => {
      const related = (t.relatedDoc || "").toUpperCase();
      const content = (t.content || "").toUpperCase();
      const title = (t.title || "").toUpperCase();
      return (
        related === cleanNum ||
        content.includes(cleanNum) ||
        title.includes(cleanNum)
      );
    });
  }, [tasks, documentDetail.number]);

  const handlePrint = () => {
    window.print();
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    notify(`${label} disalin ke clipboard.`);
  };

  const handlePaymentConfirm = (data: PaymentConfirmData) => {
    if (data.amount <= 0) return;

    const actualPay = data.amount;
    const newPaid = data.newPaid;
    const remainingAfter = data.remainingAfter;
    const nextStatus = data.nextStatus;
    const cleanedNote = data.note.trim();
    const cleanDocKey = documentDetail.number.toUpperCase();

    // 1. Update module source doc
    if (documentDetail.sourceModule === "Pembelian") {
      setPurchaseDocs((prev) =>
        (prev || []).map((p) => {
          if (p.number.toUpperCase() === cleanDocKey) {
            return {
              ...p,
              paid: newPaid,
              status: nextStatus,
              paymentNote: cleanedNote || p.paymentNote,
            };
          }
          return p;
        })
      );
    } else if (documentDetail.sourceModule === "Penjualan") {
      setSalesDocs((prev) =>
        (prev || []).map((s) => {
          if (s.number.toUpperCase() === cleanDocKey) {
            return {
              ...s,
              paid: newPaid,
              status: nextStatus,
              paymentNote: cleanedNote || s.paymentNote,
            };
          }
          return s;
        })
      );
    } else if (documentDetail.sourceModule === "Biaya" || documentDetail.sourceModule === "Biaya & Anggaran") {
      setExpenses((prev) =>
        (prev || []).map((e) => {
          if (
            e.number?.toUpperCase() === cleanDocKey ||
            e.id.toUpperCase() === cleanDocKey
          ) {
            return {
              ...e,
              status: nextStatus === "Lunas" ? "Lunas" : "Belum Dibayar",
            };
          }
          return e;
        })
      );
    }

    // 2. Always persist to docOverrides so synthesized & detail views sync instantaneously
    setDocOverrides((prev) => ({
      ...prev,
      [cleanDocKey]: {
        ...(prev[cleanDocKey] || {}),
        paid: newPaid,
        remaining: remainingAfter,
        status: nextStatus,
        paymentNote: cleanedNote || documentDetail.paymentNote,
      },
    }));

    // 3. Bank Account & Mutation (if bank account selected)
    if (data.accountId) {
      const isOut =
        documentDetail.sourceModule === "Pembelian" ||
        documentDetail.sourceModule === "Biaya" ||
        documentDetail.sourceModule === "Biaya & Anggaran";

      setBankAccounts((prev) =>
        (prev || []).map((a) => {
          if (a.id === data.accountId) {
            const delta = isOut ? -actualPay : actualPay;
            return {
              ...a,
              balanceBank: a.balanceBank + delta,
              balanceBook: a.balanceBook + delta,
            };
          }
          return a;
        })
      );

      const newMut: BankMutation = {
        id: `mut-${Date.now()}`,
        date: new Date().toISOString().split("T")[0],
        description:
          nextStatus === "Lunas"
            ? cleanedNote
              ? `Pelunasan ${documentDetail.number} - ${documentDetail.partyName} (${cleanedNote})`
              : `Pelunasan ${documentDetail.number} - ${documentDetail.partyName}`
            : cleanedNote
            ? `Pembayaran Parsial ${documentDetail.number} - ${documentDetail.partyName} (${cleanedNote})`
            : `Pembayaran Parsial ${documentDetail.number} - ${documentDetail.partyName}`,
        amount: actualPay,
        direction: isOut ? "DB" : "CR",
        status: "Terekonsiliasi",
        matchedDoc: documentDetail.number,
      };
      setBankMutations([newMut, ...(bankMutations || [])]);
    }

    notify(
      `Pembayaran ${formatIDR(actualPay)} untuk ${documentDetail.number} berhasil dicatat (${nextStatus}).`
    );
    setIsPayModalOpen(false);
  };

  const handleOpenEditModal = () => {
    setEditPartyName(documentDetail.partyName || "");
    setEditType(documentDetail.type || "");
    setEditWarehouse(documentDetail.warehouse || "Gudang Utama Cikarang");
    setEditStatus(documentDetail.status || "Belum Dibayar");
    setEditDate(documentDetail.date || "");
    setEditDueDate(documentDetail.dueDate || "");
    setEditPaymentTerm(documentDetail.paymentTerm || "Net 30");
    setEditBankAccountTarget(
      documentDetail.bankAccountTarget || "BCA Giro Operasional Asia Plastik - 8830-192-888"
    );
    setEditPartyAddress(documentDetail.partyAddress || "");
    setEditPartyPhone(documentDetail.partyPhone || "");
    setEditNote(documentDetail.description || "");
    setEditPpnRate(documentDetail.ppnRate ?? 11);
    setEditItems(
      documentDetail.items && documentDetail.items.length > 0
        ? documentDetail.items.map((it) => ({ ...it }))
        : [
            {
              id: `it-${Date.now()}`,
              name: "Pengadaan / Jasa Operasional",
              sku: `SKU-${documentDetail.number}`,
              category: "Operasional",
              qty: 1,
              unit: "Lot",
              price: documentDetail.total || 0,
              total: documentDetail.total || 0,
              notes: "",
            },
          ]
    );
    setIsEditModalOpen(true);
  };

  const handleItemChange = (index: number, field: keyof DocumentDetailItem, value: any) => {
    setEditItems((prev) => {
      const copy = [...prev];
      const item = { ...copy[index], [field]: value };
      if (field === "qty" || field === "price") {
        const q = field === "qty" ? Math.max(0, Number(value) || 0) : Number(item.qty) || 0;
        const p = field === "price" ? Math.max(0, Number(value) || 0) : Number(item.price) || 0;
        item.total = q * p;
      }
      copy[index] = item;
      return copy;
    });
  };

  const handleAddItem = () => {
    setEditItems((prev) => [
      ...prev,
      {
        id: `it-${Date.now()}-${prev.length + 1}`,
        name: "",
        sku: `SKU-${prev.length + 1}`,
        category: "Bahan Baku Plastik",
        qty: 1,
        unit: "Pcs",
        price: 0,
        total: 0,
        notes: "",
      },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    if (editItems.length <= 1) {
      notify("Dokumen harus memiliki setidaknya 1 baris barang/jasa.");
      return;
    }
    setEditItems((prev) => prev.filter((_, i) => i !== index));
  };

  const editSubtotal = useMemo(() => {
    return editItems.reduce((acc, it) => acc + (it.total || (Number(it.qty) || 0) * (Number(it.price) || 0)), 0);
  }, [editItems]);

  const editPpnAmount = useMemo(() => {
    return Math.round((editSubtotal * editPpnRate) / 100);
  }, [editSubtotal, editPpnRate]);

  const editTotal = useMemo(() => {
    return editSubtotal + editPpnAmount;
  }, [editSubtotal, editPpnAmount]);

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNum = documentDetail.number.toUpperCase();

    const formattedItems: DocumentDetailItem[] = editItems.map((it, idx) => {
      const q = Math.max(1, Number(it.qty) || 1);
      const p = Math.max(0, Number(it.price) || 0);
      return {
        id: it.id || `it-${idx + 1}`,
        name: it.name.trim() || `Barang / Jasa #${idx + 1}`,
        sku: it.sku?.trim() || `SKU-${idx + 1}`,
        category: it.category || "General",
        qty: q,
        unit: it.unit?.trim() || "Pcs",
        price: p,
        total: q * p,
        notes: it.notes?.trim() || "",
      };
    });

    const calculatedSubtotal = formattedItems.reduce((acc, it) => acc + it.total, 0);
    const calculatedPpn = Math.round((calculatedSubtotal * editPpnRate) / 100);
    const calculatedTotal = calculatedSubtotal + calculatedPpn;
    const currentPaid = documentDetail.paid || 0;
    const remainingVal = Math.max(0, calculatedTotal - currentPaid);

    const overrideObj: Partial<UnifiedDocDetail> = {
      partyName: editPartyName.trim() || documentDetail.partyName,
      type: editType.trim() || documentDetail.type,
      warehouse: editWarehouse || documentDetail.warehouse,
      status: editStatus || documentDetail.status,
      date: editDate || documentDetail.date,
      dueDate: editDueDate || documentDetail.dueDate,
      paymentTerm: editPaymentTerm || documentDetail.paymentTerm,
      bankAccountTarget: editBankAccountTarget || documentDetail.bankAccountTarget,
      partyAddress: editPartyAddress || documentDetail.partyAddress,
      partyPhone: editPartyPhone || documentDetail.partyPhone,
      description: editNote || documentDetail.description,
      items: formattedItems,
      subtotal: calculatedSubtotal,
      ppnRate: editPpnRate,
      ppnAmount: calculatedPpn,
      total: calculatedTotal,
      paid: currentPaid,
      remaining: remainingVal,
    };

    setDocOverrides((prev) => ({
      ...prev,
      [cleanNum]: overrideObj,
      [documentDetail.number]: overrideObj,
      [docIdParam.trim().toUpperCase()]: overrideObj,
    }));

    if (documentDetail.sourceModule === "Pembelian") {
      setPurchaseDocs((prev) =>
        (prev || []).map((p) => {
          if (p.number.toUpperCase() === cleanNum || p.id.toUpperCase() === cleanNum) {
            return {
              ...p,
              vendor: editPartyName.trim() || p.vendor,
              warehouse: editWarehouse || p.warehouse,
              status: (editStatus || p.status) as any,
              date: editDate || p.date,
              dueDate: editDueDate || p.dueDate,
              description: editNote || p.description,
              total: calculatedTotal,
              items: formattedItems.map((it) => ({
                id: it.id,
                name: it.name,
                qty: it.qty,
                unit: it.unit,
                price: it.price,
                total: it.total,
                notes: it.notes,
              })),
            };
          }
          return p;
        })
      );
    } else if (documentDetail.sourceModule === "Penjualan") {
      setSalesDocs((prev) =>
        (prev || []).map((s) => {
          if (s.number.toUpperCase() === cleanNum || s.id.toUpperCase() === cleanNum) {
            return {
              ...s,
              customer: editPartyName.trim() || s.customer,
              status: (editStatus || s.status) as any,
              date: editDate || s.date,
              dueDate: editDueDate || s.dueDate,
              total: calculatedTotal,
              items: formattedItems.map((it) => ({
                id: it.id,
                name: it.name,
                qty: it.qty,
                unit: it.unit,
                price: it.price,
                total: it.total,
                notes: it.notes,
              })),
            };
          }
          return s;
        })
      );
    } else if (documentDetail.sourceModule === "Biaya" || documentDetail.sourceModule === "Biaya & Anggaran") {
      setExpenses((prev) =>
        (prev || []).map((e) => {
          if (e.number?.toUpperCase() === cleanNum || e.id.toUpperCase() === cleanNum) {
            return {
              ...e,
              payee: editPartyName.trim() || e.payee,
              status: (editStatus || e.status) as any,
              date: editDate || e.date,
              tag: editWarehouse || e.tag,
              amount: calculatedTotal,
            };
          }
          return e;
        })
      );
    }

    notify(`Perubahan rincian dokumen ${documentDetail.number} (barang, harga, & identitas) berhasil disimpan.`);
    setIsEditModalOpen(false);
  };

  if (isUserProfileParam) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] p-8 text-center space-y-4">
        <div className="h-12 w-12 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 animate-pulse">
          <User className="h-6 w-6" />
        </div>
        <div>
          <h2 className="text-base font-bold text-slate-900">Mengarahkan ke Profil Pengguna</h2>
          <p className="text-xs text-slate-500 mt-1">
            ID <span className="font-mono font-semibold text-indigo-600">{docIdParam}</span> merupakan profil akun staf, bukan dokumen finansial.
          </p>
        </div>
        <Link
          href={`/pengguna?id=${encodeURIComponent(docIdParam)}`}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow hover:bg-indigo-700 transition"
        >
          <span>Buka Profil Pengguna</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    );
  }

  // Validasi Otorisasi Akses Dokumen berdasarkan Peran Pengguna
  const isDocumentAllowed = canAccessDocument(
    userRole,
    documentDetail.backHref || documentDetail.sourceModule || documentDetail.number
  );

  if (!isDocumentAllowed) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4 text-center">
        <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto mb-5 shadow-xs">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h1 className="text-xl font-bold text-[#0B192C] mb-2">
          Akses Dokumen Dibatasi
        </h1>
        <p className="text-sm text-[#586E89] max-w-md mx-auto mb-6 leading-relaxed">
          Dokumen <strong className="text-[#0B192C]">{documentDetail.number}</strong> ({documentDetail.type}) berada di bawah modul <strong className="text-[#0B192C]">{documentDetail.sourceModule}</strong> yang tidak dapat dibuka oleh peran <strong className="text-amber-700">{userRole}</strong> sesuai kebijakan pemisahan wewenang operasional.
        </p>
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 max-w-sm mx-auto mb-6 text-left">
          <div className="flex justify-between py-1 border-b border-slate-200">
            <span className="text-slate-400">Nomor Dokumen:</span>
            <span className="font-semibold text-slate-800 font-mono">{documentDetail.number}</span>
          </div>
          <div className="flex justify-between py-1 border-b border-slate-200">
            <span className="text-slate-400">Tipe / Kategori:</span>
            <span className="font-semibold text-slate-800">{documentDetail.type}</span>
          </div>
          <div className="flex justify-between py-1 border-b border-slate-200">
            <span className="text-slate-400">Modul Induk:</span>
            <span className="font-semibold text-blue-700">{documentDetail.sourceModule}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-slate-400">Wewenang Role Anda:</span>
            <span className="font-semibold text-rose-600">Tidak Memiliki Izin Baca</span>
          </div>
        </div>
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => router.back()}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition shadow-xs"
          >
            Kembali
          </button>
          <Link
            href="/"
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition shadow-xs"
          >
            Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Print Stylesheet Overrides */}
      <style jsx global>{`
        @media print {
          body {
            background-color: white !important;
            color: #0f172a !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          header,
          nav,
          aside,
          .print-hidden,
          footer {
            display: none !important;
          }
          .print-canvas {
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
            margin: 0 !important;
            max-width: 100% !important;
            width: 100% !important;
          }
          @page {
            size: A4 portrait;
            margin: 12mm 15mm;
          }
        }
      `}</style>

      {/* Top Action Bar (Hidden when Printing) */}
      <div className="print-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <Link
            href={documentDetail.backHref}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-2xs group"
          >
            <ArrowLeft className="h-4 w-4 text-slate-400 group-hover:-translate-x-0.5 transition-transform" />
            <span>Kembali ke {documentDetail.sourceModule}</span>
          </Link>
          <span className="text-slate-300 hidden sm:inline">/</span>
          <span className="text-xs font-bold text-slate-500 hidden sm:inline">
            Halaman Rincian Dokumen
          </span>
          <span className="text-slate-300 hidden sm:inline">/</span>
          <span className="text-xs font-bold text-blue-600 font-mono hidden sm:inline">
            {documentDetail.number}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer group"
          >
            <Printer className="h-4 w-4 group-hover:scale-105 transition-transform" />
            <span>Cetak Dokumen (Print)</span>
          </button>

          <button
            type="button"
            onClick={handleOpenEditModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all shadow-2xs cursor-pointer"
            title="Edit dokumen ini"
          >
            <Edit3 className="h-4 w-4 text-slate-500" />
            <span>Edit Dokumen</span>
          </button>

          <Link
            href={`/tugas?doc=${encodeURIComponent(documentDetail.number)}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition-all shadow-2xs"
            title="Buka atau buat catatan untuk dokumen ini"
          >
            <BookOpen className="h-4 w-4 text-indigo-600" />
            <span>Catatan Tugas ({linkedTasks.length})</span>
          </Link>

          {documentDetail.remaining > 0 && (
            <button
              type="button"
              onClick={() => {
                setIsPayModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold transition-all shadow-2xs cursor-pointer"
            >
              <CreditCard className="h-4 w-4 text-emerald-600" />
              <span>
                {documentDetail.paid > 0
                  ? "Lanjut Bayar (Sisa)"
                  : "Catat Pembayaran / DP"}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => copyToClipboard(documentDetail.number, "Nomor Dokumen")}
            className="p-2 rounded-2xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors shadow-2xs"
            title="Salin Nomor Dokumen"
          >
            <Copy className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Printable Document Canvas (Paper View) */}
      <div className="print-canvas rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-10 shadow-xs space-y-8">
        {/* Letterhead / Kop Surat Perusahaan */}
        <div className="flex flex-col sm:flex-row items-start justify-between gap-6 pb-6 border-b-2 border-slate-900">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-blue-600 text-white font-black flex items-center justify-center text-base shadow-xs">
                AP
              </div>
              <h2 className="text-xl font-black text-slate-900 tracking-tight">
                ASIA PLASTIK
              </h2>
            </div>
            <p className="text-xs text-slate-600 font-medium pt-1">
              Industrial Flexible Packaging & Polymer Engineering Solutions
            </p>
            <p className="text-[11px] text-slate-500">
              Kawasan Industri GIIC Blok C-12 No. 8, Cikarang Pusat, Kab. Bekasi 17530, Jawa Barat
            </p>
            <p className="text-[11px] text-slate-500 font-mono">
              NPWP: 01.345.678.9-412.000 • Telp: (021) 8990-8888 • Email: finance@asiaplastik.co.id
            </p>
          </div>

          <div className="text-left sm:text-right space-y-1.5 shrink-0">
            <span className="text-[11px] font-black tracking-widest text-blue-600 uppercase block">
              {documentDetail.type}
            </span>
            <h1 className="text-2xl font-black text-slate-900 font-mono">
              {documentDetail.number}
            </h1>
            <div className="flex sm:justify-end">
              <StatusBadge status={documentDetail.status} />
            </div>
          </div>
        </div>

        {/* Document Parties & Metadata Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-slate-50/70 p-5 rounded-2xl border border-slate-200/80 text-xs">
          {/* Left Column: Party Details */}
          <div className="space-y-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              DITUJUKAN KEPADA ({documentDetail.partyRole}):
            </span>
            <div className="text-sm font-black text-slate-900">
              {documentDetail.partyName}
            </div>
            <div className="space-y-1 text-slate-600 text-[11px]">
              {documentDetail.partyAddress && (
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                  <span>{documentDetail.partyAddress}</span>
                </div>
              )}
              {documentDetail.partyPhone && (
                <div className="flex items-center gap-1.5">
                  <Phone className="h-3 w-3 text-slate-400 shrink-0" />
                  <span>{documentDetail.partyPhone}</span>
                </div>
              )}
              {documentDetail.warehouse && (
                <div className="flex items-center gap-1.5 text-blue-800 font-semibold">
                  <Package className="h-3 w-3 text-blue-600 shrink-0" />
                  <span>Gudang Tujuan: {documentDetail.warehouse}</span>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Transaction Parameters */}
          <div className="space-y-2 sm:border-l sm:border-slate-200 sm:pl-6">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              PARAMETER & JADWAL TRANSAKSI:
            </span>
            <div className="grid grid-cols-2 gap-y-2 text-[11px]">
              <span className="text-slate-500">Tanggal Terbit:</span>
              <span className="font-bold text-slate-900 font-mono">{documentDetail.date}</span>

              <span className="text-slate-500">Jatuh Tempo:</span>
              <span className="font-bold text-slate-900 font-mono">{documentDetail.dueDate}</span>

              <span className="text-slate-500">Termin Pembayaran:</span>
              <span className="font-bold text-slate-800">{documentDetail.paymentTerm || "Net 30"}</span>

              <span className="text-slate-500">Rekening Tujuan:</span>
              <span className="font-medium text-slate-800 truncate" title={documentDetail.bankAccountTarget}>
                {documentDetail.bankAccountTarget || "BCA Operasional"}
              </span>
            </div>
          </div>
        </div>

        {/* Memo & Catatan Finansial jika ada */}
        {documentDetail.description && (
          <div className="p-3.5 bg-blue-50/70 border border-blue-100 rounded-xl text-xs space-y-1">
            <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider block">
              Catatan / Instruksi Pembayaran Khusus:
            </span>
            <p className="text-blue-950 font-medium leading-relaxed">
              {documentDetail.description}
            </p>
          </div>
        )}

        {/* Table of Line Items (Rincian Barang & Pengadaan) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Rincian Barang & Jasa ({documentDetail.items.length} Baris):
            </h3>
            <span className="text-[11px] text-slate-400">Harga dalam Rupiah (IDR)</span>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100/80 text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4 w-12 text-center">No</th>
                  <th className="py-3 px-4">Deskripsi Item / Spesifikasi</th>
                  <th className="py-3 px-4 text-center">Qty</th>
                  <th className="py-3 px-4 text-center">Satuan</th>
                  <th className="py-3 px-4 text-right">Harga Satuan</th>
                  <th className="py-3 px-4 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {documentDetail.items.map((item, idx) => (
                  <tr key={item.id} className="hover:bg-slate-50/40">
                    <td className="py-3.5 px-4 text-center text-slate-400 font-mono">
                      {idx + 1}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      <div>{item.name}</div>
                      {item.sku && (
                        <div className="text-[10px] text-slate-400 font-mono font-normal">
                          SKU: {item.sku}
                        </div>
                      )}
                      {item.notes && (
                        <div className="text-[11px] text-slate-500 font-normal italic">
                          {item.notes}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center font-bold text-slate-800 font-mono">
                      {item.qty.toLocaleString("id-ID")}
                    </td>
                    <td className="py-3.5 px-4 text-center text-slate-600">
                      {item.unit}
                    </td>
                    <td className="py-3.5 px-4 text-right font-medium text-slate-700 font-mono">
                      {formatIDR(item.price)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-slate-900 font-mono">
                      {formatIDR(item.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Calculation Summary Grid */}
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-6 pt-2">
          {/* Terbilang / Payment Notes */}
          <div className="max-w-md text-xs text-slate-500 space-y-1.5">
            <span className="font-bold text-slate-700 block">KETENTUAN PEMBAYARAN:</span>
            <p className="text-[11px] leading-relaxed">
              1. Pembayaran transfer hanya dianggap sah bila disetorkan ke rekening resmi atas nama <strong>ASIA PLASTIK</strong>.
            </p>
            <p className="text-[11px] leading-relaxed">
              2. Keterlambatan pelunasan dapat dikenakan penalti administratif sesuai perjanjian kerja sama pengadaan.
            </p>
          </div>

          {/* Totals Table */}
          <div className="w-full sm:w-80 rounded-2xl bg-slate-50 border border-slate-200/90 p-4 space-y-2 text-xs">
            <div className="flex justify-between py-1 text-slate-600">
              <span>Subtotal DPP:</span>
              <span className="font-bold text-slate-900 font-mono">{formatIDR(documentDetail.subtotal)}</span>
            </div>

            {documentDetail.ppnAmount > 0 && (
              <div className="flex justify-between py-1 text-slate-600">
                <span>PPN {documentDetail.ppnRate}%:</span>
                <span className="font-bold text-slate-900 font-mono">{formatIDR(documentDetail.ppnAmount)}</span>
              </div>
            )}

            <div className="flex justify-between py-2 border-t-2 border-slate-300 text-sm font-black text-slate-900">
              <span>Total Nilai Dokumen:</span>
              <span className="text-blue-700 font-mono">{formatIDR(documentDetail.total)}</span>
            </div>

            <div className="flex justify-between py-1 text-slate-600 border-t border-slate-200">
              <span>Sudah Dibayar / DP:</span>
              <span className="font-bold text-emerald-600 font-mono">{formatIDR(documentDetail.paid)}</span>
            </div>

            <div className="flex justify-between py-1.5 bg-blue-50/80 px-2.5 rounded-xl text-blue-950 font-black">
              <span>Sisa Tagihan:</span>
              <span className="font-mono text-sm">{formatIDR(documentDetail.remaining)}</span>
            </div>

            {documentDetail.total > 0 && (
              <div className="pt-2 border-t border-slate-200/80">
                <div className="flex justify-between text-[10px] text-slate-500 font-semibold mb-1">
                  <span>Progress Pelunasan</span>
                  <span>{Math.round(((documentDetail.paid || 0) / documentDetail.total) * 100)}%</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(((documentDetail.paid || 0) / documentDetail.total) * 100)
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Linked Tasks & Operations Section (Hidden when Printing) */}
      <div className="print-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900">
              Catatan & Tindak Lanjut Terkait Dokumen Ini ({linkedTasks.length})
            </h3>
          </div>
          <Link
            href={`/tugas?doc=${encodeURIComponent(documentDetail.number)}`}
            className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Tambah Catatan Tugas</span>
          </Link>
        </div>

        {linkedTasks.length === 0 ? (
          <p className="text-xs text-slate-400 italic py-2">
            Belum ada catatan tugas internal yang terikat pada dokumen ini. Klik tombol di atas untuk membuat memo atau instruksi kerja operasional.
          </p>
        ) : (
          <div className="space-y-2.5">
            {linkedTasks.map((t) => (
              <div
                key={t.id}
                className="p-3.5 rounded-2xl border border-slate-100 bg-slate-50/70 hover:bg-slate-50 transition-colors flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                      {t.type}
                    </span>
                    <h4 className="font-bold text-xs text-slate-900 truncate">{t.title}</h4>
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-2 mt-1 leading-relaxed">
                    {t.content}
                  </p>
                </div>
                <Link
                  href={`/tugas?id=${t.id}`}
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-blue-300 text-xs font-bold text-blue-600 hover:text-blue-700 transition-colors shrink-0"
                >
                  Buka Catatan →
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Catat Pembayaran (Mendukung Pembayaran Parsial / DP / Pelunasan) */}
      {isPayModalOpen && (
        <PaymentModal
          open={isPayModalOpen}
          onClose={() => setIsPayModalOpen(false)}
          docNumber={documentDetail.number}
          partyName={documentDetail.partyName}
          partyRole={documentDetail.partyRole}
          direction={documentDetail.sourceModule === "Penjualan" ? "in" : "out"}
          total={documentDetail.total}
          alreadyPaid={documentDetail.paid || 0}
          bankAccounts={bankAccounts || []}
          initialNote={documentDetail.paymentNote || ""}
          onConfirm={handlePaymentConfirm}
        />
      )}

      {/* Edit Document Modal (Full Editing: Party, Dates, Terms, Bank, Items, Prices, PPN, Notes) */}
      {isEditModalOpen && (
        <Modal
          open={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          title={`Edit Dokumen ${documentDetail.number}`}
          subtitle={`Sesuaikan pihak rekanan, parameter transaksi, serta rincian barang, jumlah (qty), dan harga satuan.`}
          maxWidth="max-w-4xl max-h-[92vh] overflow-y-auto"
        >
          <form onSubmit={handleSaveEdit} className="space-y-6 pt-2">
            {/* Bagian 1: Identitas & Pihak Terkait */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Building2 className="h-4 w-4 text-blue-600" />
                <span>1. Identitas & Pihak Dokumen</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                    Nama Pihak Rekanan (Pemasok / Pelanggan / Vendor / Payee)
                  </label>
                  <input
                    type="text"
                    value={editPartyName}
                    onChange={(e) => setEditPartyName(e.target.value)}
                    required
                    placeholder="Contoh: PT MITRA GLOBAL PLASTINDO"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 font-semibold focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                    Jenis / Tipe Dokumen
                  </label>
                  <input
                    type="text"
                    value={editType}
                    onChange={(e) => setEditType(e.target.value)}
                    placeholder="Contoh: Purchase Order"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                    Alamat Lengkap Rekanan
                  </label>
                  <input
                    type="text"
                    value={editPartyAddress}
                    onChange={(e) => setEditPartyAddress(e.target.value)}
                    placeholder="Contoh: Kawasan Industri Cikarang"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                    Nomor Telepon Rekanan
                  </label>
                  <input
                    type="text"
                    value={editPartyPhone}
                    onChange={(e) => setEditPartyPhone(e.target.value)}
                    placeholder="Contoh: +62 21-8990-8888"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                    Lokasi Gudang / Tag Proyek
                  </label>
                  <input
                    type="text"
                    value={editWarehouse}
                    onChange={(e) => setEditWarehouse(e.target.value)}
                    placeholder="Gudang Utama Cikarang"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Bagian 2: Jadwal & Status */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-emerald-600" />
                <span>2. Parameter Jadwal & Rekening</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                    Tanggal Dokumen
                  </label>
                  <input
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                    Jatuh Tempo
                  </label>
                  <input
                    type="date"
                    value={editDueDate}
                    onChange={(e) => setEditDueDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                    Termin Pembayaran
                  </label>
                  <select
                    value={editPaymentTerm}
                    onChange={(e) => setEditPaymentTerm(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="Net 30">Net 30 Hari</option>
                    <option value="Net 14">Net 14 Hari</option>
                    <option value="Net 60">Net 60 Hari</option>
                    <option value="COD">COD (Cash on Delivery)</option>
                    <option value="Tunai / Transfer Bank">Tunai / Transfer Bank</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                    Status Dokumen
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 font-semibold focus:border-blue-500 focus:outline-none"
                  >
                    <option value="Belum Dibayar">Belum Dibayar</option>
                    <option value="Lunas">Lunas</option>
                    <option value="Menunggu Approval">Menunggu Approval</option>
                    <option value="Diterima Sebagian">Diterima Sebagian</option>
                    <option value="Dibatalkan">Dibatalkan</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                  Rekening Tujuan Transaksi
                </label>
                <input
                  type="text"
                  value={editBankAccountTarget}
                  onChange={(e) => setEditBankAccountTarget(e.target.value)}
                  placeholder="Contoh: BCA Escrow Asia Plastik - 8830-192-888"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Bagian 3: Rincian Barang, Jumlah, & Harga */}
            <div className="rounded-2xl border border-blue-200 bg-blue-50/30 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                    <Package className="h-4 w-4 text-blue-600" />
                    <span>3. Rincian Barang, Jasa & Harga Satuan</span>
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Ubah nama item, jumlah (qty), satuan, dan harga satuan secara dinamis.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddItem}
                  className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 transition-colors shadow-2xs cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah Baris</span>
                </button>
              </div>

              <div className="space-y-2">
                {editItems.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs space-y-2"
                  >
                    <div className="grid grid-cols-12 gap-2 items-center">
                      <div className="col-span-12 sm:col-span-5">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">
                          Nama Barang / Jasa #{idx + 1}
                        </label>
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) => handleItemChange(idx, "name", e.target.value)}
                          placeholder="Nama atau spesifikasi barang/jasa..."
                          required
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
                        />
                      </div>

                      <div className="col-span-6 sm:col-span-2">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">
                          SKU / Kode
                        </label>
                        <input
                          type="text"
                          value={item.sku || ""}
                          onChange={(e) => handleItemChange(idx, "sku", e.target.value)}
                          placeholder="SKU-..."
                          className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-mono text-slate-700 focus:border-blue-500 focus:outline-none"
                        />
                      </div>

                      <div className="col-span-3 sm:col-span-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">
                          Qty
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={item.qty}
                          onChange={(e) => handleItemChange(idx, "qty", parseFloat(e.target.value) || 0)}
                          required
                          className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs text-center font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                        />
                      </div>

                      <div className="col-span-3 sm:col-span-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">
                          Satuan
                        </label>
                        <input
                          type="text"
                          value={item.unit || "Pcs"}
                          onChange={(e) => handleItemChange(idx, "unit", e.target.value)}
                          placeholder="Pcs"
                          className="w-full rounded-lg border border-slate-200 px-1.5 py-1.5 text-xs text-center text-slate-700 focus:border-blue-500 focus:outline-none"
                        />
                      </div>

                      <div className="col-span-8 sm:col-span-2">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">
                          Harga Satuan (Rp)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={item.price}
                          onChange={(e) => handleItemChange(idx, "price", parseFloat(e.target.value) || 0)}
                          required
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-right font-mono font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
                        />
                      </div>

                      <div className="col-span-4 sm:col-span-1 flex items-center justify-end pt-4 sm:pt-0">
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(idx)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Hapus baris barang ini"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[11px]">
                      <div className="flex-1 mr-4">
                        <input
                          type="text"
                          value={item.notes || ""}
                          onChange={(e) => handleItemChange(idx, "notes", e.target.value)}
                          placeholder="Catatan spesifikasi/keterangan baris ini (opsional)..."
                          className="w-full text-[11px] text-slate-500 border-0 border-b border-transparent hover:border-slate-200 focus:border-blue-500 focus:outline-none bg-transparent px-1 py-0.5"
                        />
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-slate-400 mr-1.5">Subtotal:</span>
                        <span className="font-bold text-slate-900 font-mono">
                          {formatIDR((item.qty || 0) * (item.price || 0))}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Bagian 4: Pajak (PPN) & Kalkulasi Total */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <label className="text-xs font-bold text-slate-700">Tarif Pajak (PPN):</label>
                  <select
                    value={editPpnRate}
                    onChange={(e) => setEditPpnRate(Number(e.target.value) || 0)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-slate-800 focus:border-blue-500 focus:outline-none"
                  >
                    <option value={11}>11% (PPN Standar)</option>
                    <option value={0}>0% (Bebas PPN / Non-PKP)</option>
                    <option value={12}>12% (PPN 2025)</option>
                  </select>
                </div>

                <div className="space-y-1 text-right text-xs">
                  <div className="flex justify-between sm:justify-end gap-6 text-slate-500">
                    <span>Subtotal DPP:</span>
                    <span className="font-mono font-bold text-slate-800">{formatIDR(editSubtotal)}</span>
                  </div>
                  <div className="flex justify-between sm:justify-end gap-6 text-slate-500">
                    <span>PPN ({editPpnRate}%):</span>
                    <span className="font-mono font-bold text-slate-800">{formatIDR(editPpnAmount)}</span>
                  </div>
                  <div className="flex justify-between sm:justify-end gap-6 text-sm font-black text-blue-900 pt-1 border-t border-slate-200">
                    <span>Total Nilai Dokumen:</span>
                    <span className="font-mono">{formatIDR(editTotal)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bagian 5: Catatan Tambahan */}
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Catatan / Instruksi Pembayaran Tambahan
              </label>
              <textarea
                rows={2}
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
                placeholder="Catatan tambahan yang akan dicetak pada dokumen..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
              <SecondaryButton onClick={() => setIsEditModalOpen(false)}>
                Batal
              </SecondaryButton>
              <PrimaryButton type="submit">
                <Check className="h-4 w-4" />
                <span>Simpan Seluruh Perubahan Dokumen</span>
              </PrimaryButton>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

export default function DokumenDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs text-slate-500">
          Memuat rincian dokumen...
        </div>
      }
    >
      <DokumenDetailPageContent />
    </Suspense>
  );
}
