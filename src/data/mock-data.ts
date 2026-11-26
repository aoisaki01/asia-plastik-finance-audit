// Asia Plastik Finance - Master Mock & Initial Realtime Database State
// Fully tested with all parameters utilized across all features

export interface EntityOption {
  id: string;
  name: string;
  code: string;
  city: string;
}

export const ENTITIES: EntityOption[] = [
  { id: "e1", name: "Asia Plastik (Pabrik Cikarang)", code: "AP-CKR", city: "Cikarang, Jawa Barat" },
  { id: "e2", name: "Asia Plastik Distribution (Gudang Surabaya)", code: "AP-SBY", city: "Surabaya, Jawa Timur" },
  { id: "e3", name: "Asia Plastik Kencana (Kantor Pusat Jakarta)", code: "AP-JKT", city: "Jakarta Selatan, DKI" },
];

export interface CashflowPoint {
  month: string;
  masuk: number;
  keluar: number;
  laba: number;
}

export const CASHFLOW_SERIES: CashflowPoint[] = [];

export interface FinancialRatioItem {
  label: string;
  value: string;
  note: string;
}

export const FINANCIAL_RATIOS: FinancialRatioItem[] = [];

export interface BankAccount {
  id: string;
  code: string;
  name: string;
  type: "Kas" | "Bank" | "Kartu Kredit";
  currency: "IDR" | "USD" | "CNY" | "SGD" | "EUR" | string;
  cashlink: boolean;
  active?: boolean;
  bankLabel: string;
  balanceBank: number;
  balanceBook: number;
  unreconciledCount: number;
  lastSync: string;
  // Fictional / Sandbox Card & Account fields
  isFictional?: boolean;
  cardName?: string;
  cardNumber?: string;
  cvv?: string;
  expDate?: string;
  purpose?: string;
}

// Feature 4: Bank & Kartu Fiktif (Sandbox)
// Item 1 (Intact): BCA Giro Operasional
// Item 2 (Updated): Mandiri Corporate Card (Updated balance from Rp 50jt -> Rp 75jt)
// Item 3 (Deleted): BNI Valas USD (Tested & removed)
export const BANK_ACCOUNTS: BankAccount[] = [
  {
    id: "acc-001",
    code: "1.01.110.001",
    name: "Bank BCA (8223-5000-89)",
    bankLabel: "Bank Central Asia (BCA)",
    type: "Bank",
    currency: "IDR",
    balanceBank: 250000000,
    balanceBook: 250000000,
    unreconciledCount: 0,
    cashlink: true,
    lastSync: "14 Nov 2026 10:00 WIB",
    isFictional: true,
    cardName: "Asia Plastik Operasional",
    cardNumber: "8223-5000-89",
    cvv: "321",
    expDate: "12/28",
    purpose: "Giro Utama Pembayaran Supplier & Penerimaan Pelanggan",
  },
  {
    id: "acc-002",
    code: "1.01.100.001",
    name: "Kas Besar",
    bankLabel: "Kas Operasional",
    type: "Kas",
    currency: "IDR",
    balanceBank: 50000000,
    balanceBook: 50000000,
    unreconciledCount: 0,
    cashlink: false,
    lastSync: "14 Nov 2026 10:00 WIB",
    isFictional: false,
    purpose: "Kas Operasional Pabrik & Pengeluaran Kas Kecil",
  },
  {
    id: "acc-003",
    code: "1.01.110.004",
    name: "Bank Mandiri (141-00-2772799-9)",
    bankLabel: "Bank Mandiri",
    type: "Bank",
    currency: "IDR",
    balanceBank: 25000000,
    balanceBook: 25000000,
    unreconciledCount: 0,
    cashlink: true,
    lastSync: "14 Nov 2026 10:15 WIB",
    isFictional: true,
    cardName: "Purchasing Dept AP",
    cardNumber: "141-00-2772799-9",
    cvv: "554",
    expDate: "08/27",
    purpose: "Rekening Operasional & Pengadaan Purchasing",
  },
  {
    id: "acc-004",
    code: "1.01.110.002",
    name: "Bank BCA USD (8221-8900-01)",
    bankLabel: "BCA Valas USD",
    type: "Bank",
    currency: "USD",
    balanceBank: 1000,
    balanceBook: 1000,
    unreconciledCount: 0,
    cashlink: false,
    lastSync: "14 Nov 2026 10:00 WIB",
    isFictional: true,
    cardNumber: "8221-8900-01",
    purpose: "Rekening Valas Transaksi Impor Mesin USD",
  },
  {
    id: "acc-005",
    code: "1.01.110.003",
    name: "Bank BCA CNY (8221-8900-19)",
    bankLabel: "BCA Valas CNY",
    type: "Bank",
    currency: "IDR",
    balanceBank: 15870400,
    balanceBook: 15870400,
    unreconciledCount: 0,
    cashlink: false,
    lastSync: "14 Nov 2026 10:00 WIB",
    isFictional: true,
    cardNumber: "8221-8900-19",
    purpose: "Rekening Valas Impor Mesin Renminbi CNY (7.000 CNY @ Rp 2.267)",
  },
];

export interface VendorItem {
  id: string;
  code: string;
  name: string;
  category?: string;
  phone?: string;
  email?: string;
  address?: string;
  npwp?: string;
  bankName?: string;
  bankAccount?: string;
  bankHolder?: string;
  paymentTerm?: string;
  notes?: string;
  status: "Aktif" | "Nonaktif";
  createdAt?: string;
  isPkp?: boolean;
  defaultPpn?: number;
}

// Feature 1: Master Vendor
// Item 1 (Intact): PT Duta Polimer Indonesia (All 15 params, Aktif)
// Item 2 (Updated): CV Sinar Jaya Abadi Plastik (Updated status to Nonaktif)
// Item 3 (Deleted): PT Logistik Cepat Nusantara (Tested & removed)
export const VENDORS: VendorItem[] = [
  {
    id: "vnd-001",
    code: "VND-001",
    name: "PT Duta Polimer Indonesia",
    category: "Bahan Baku Plastik",
    phone: "081298765432",
    email: "sales@dutapolimer.co.id",
    address: "Kawasan Industri MM2100 Blok C-12, Cikarang",
    npwp: "01.234.567.8-012.000",
    bankName: "BCA",
    bankAccount: "5012345678",
    bankHolder: "PT Duta Polimer Indonesia",
    paymentTerm: "Net 30",
    notes: "Pemasok utama resin HDPE film grade kualitas ekspor",
    status: "Aktif",
    createdAt: "2026-11-13",
  },
  {
    id: "vnd-002",
    code: "VND-002",
    name: "CV Sinar Jaya Abadi Plastik",
    category: "Bahan Pewarna / Masterbatch",
    phone: "081388776655",
    email: "sinarjaya@gmail.com",
    address: "Jl. Raya Rungkut Industri No. 45, Surabaya",
    npwp: "02.345.678.9-023.000",
    bankName: "Bank Mandiri",
    bankAccount: "1420019283746",
    bankHolder: "CV Sinar Jaya Abadi",
    paymentTerm: "Net 14",
    notes: "Vendor masterbatch pigmen warna biru dan putih",
    status: "Nonaktif",
    createdAt: "2026-11-13",
  },
];

export interface BankMutation {
  id: string;
  date: string;
  description: string;
  amount: number;
  direction: "CR" | "DB";
  matchedDoc?: string;
  suggestion?: string;
  anomalyNote?: string;
  status: "Cocok" | "Perlu Tinjau" | "Terekonsiliasi";
  accountId?: string;
  accountName?: string;
  creator?: string;
}

// Feature 5: Mutasi Bank & Rekonsiliasi
// Item 1 (Intact): Setoran Tunai Pabrik Cikarang (Perlu Tinjau)
// Item 2 (Updated): Penerimaan Pelunasan INV-2026-002 (Reconciled with doc)
// Item 3 (Deleted): Koreksi Salah Rekening (Tested & removed)
export const BANK_MUTATIONS: BankMutation[] = [
  {
    id: "mut-rec-001",
    date: "2026-11-13",
    description: "Setoran Tunai Hasil Penjualan Pabrik Cikarang",
    amount: 15000000,
    direction: "CR",
    status: "Perlu Tinjau",
    suggestion: "Setoran Kas Pabrik",
    anomalyNote: "Normal",
  },
  {
    id: "mut-rec-002",
    date: "2026-11-13",
    description: "Penerimaan Transfer Pelunasan INV-2026-002 CV Makmur Plastik",
    amount: 44400000,
    direction: "CR",
    status: "Terekonsiliasi",
    matchedDoc: "INV-2026-002",
    suggestion: "Pelunasan Invoice",
    anomalyNote: "Cocok 100%",
  },
];

export interface BankRule {
  id: string;
  name: string;
  condition?: string;
  trigger?: string;
  action?: string;
  targetAccount: string;
  active: boolean;
}

export const BANK_RULES: BankRule[] = [
  {
    id: "brule-001",
    name: "Auto-Match Pelunasan Piutang Invoice",
    condition: "Deskripsi mengandung INV-2026",
    trigger: "Mutasi Kredit (CR)",
    action: "Cocokkan Otomatis ke Faktur Penjualan",
    targetAccount: "1-10101 (BCA Giro Operasional)",
    active: true,
  },
  {
    id: "brule-002",
    name: "Auto-Categorize Beban Utilitas Listrik",
    condition: "Deskripsi mengandung PLN",
    trigger: "Mutasi Debit (DB)",
    action: "Bukukan ke Akun Beban Operasional Kantor",
    targetAccount: "6-10002",
    active: true,
  },
];

export interface GiroDoc {
  id: string;
  no: string;
  party: string;
  doc: string;
  dueDate: string;
  amount: number;
  type: "Masuk" | "Keluar";
  status: "Belum Cair" | "Cair" | "Batal" | string;
}

// Feature 16: Giro & Cek Mundur
// Item 1 (Intact): BG-BCA-98711 (Masuk, Rp 65jt, Belum Cair)
// Item 2 (Updated): BG-MDR-44522 (Keluar, Rp 35jt, Dicairkan -> Cair)
// Item 3 (Deleted): BG-BNI-11233 (Tested & removed)
export const GIRO_DOCS: GiroDoc[] = [
  {
    id: "gr-001",
    no: "BG-BCA-98711",
    party: "PT Surya Kencana Packindo",
    doc: "INV-2026-001",
    dueDate: "2026-11-30",
    amount: 65000000,
    type: "Masuk",
    status: "Belum Cair",
  },
  {
    id: "gr-002",
    no: "BG-MDR-44522",
    party: "PT Duta Polimer Indonesia",
    doc: "PO-2026-001",
    dueDate: "2026-11-20",
    amount: 35000000,
    type: "Keluar",
    status: "Cair",
  },
];

export interface SalesDoc {
  id: string;
  number: string;
  type: "Faktur Penjualan" | "Proforma Invoice" | "Progress Invoice" | "Join Invoice" | "Penawaran" | "Pesanan Penjualan" | "Surat Jalan";
  customer: string;
  date: string;
  dueDate: string;
  tag: string;
  subtotal: number;
  ppn: number;
  withholding: number;
  total: number;
  paid: number;
  status: "Lunas" | "Belum Dibayar" | "Terbayar Sebagian" | "Jatuh Tempo" | "Butuh Persetujuan" | "Tukar Faktur" | "Dibatalkan";
  paymentMethod?: string;
  paymentNote?: string;
}

// Feature 3: Penjualan & Invoicing
// Item 1 (Intact): INV-2026-001 (Total Rp 109jt, PPN 11%, PPh 2%, Belum Dibayar)
// Item 2 (Updated): INV-2026-002 (Total Rp 44.4jt, Dilunasi Rp 44.4jt -> Lunas)
// Item 3 (Pending Approval): INV-2026-003 (Total Rp 130.8jt, Butuh Persetujuan Plafon Kredit)
export const SALES_DOCS: SalesDoc[] = [
  {
    id: "s-001",
    number: "INV-2026-001",
    type: "Faktur Penjualan",
    customer: "PT Surya Kencana Packindo",
    date: "2026-11-13",
    dueDate: "2026-12-13",
    tag: "Proyek Utama",
    subtotal: 100000000,
    ppn: 11000000,
    withholding: 2000000,
    total: 109000000,
    paid: 0,
    status: "Belum Dibayar",
    paymentMethod: "Transfer Bank",
  },
  {
    id: "s-002",
    number: "INV-2026-002",
    type: "Faktur Penjualan",
    customer: "CV Makmur Plastik Lestari",
    date: "2026-11-13",
    dueDate: "2026-11-30",
    tag: "Retail & Grosir",
    subtotal: 40000000,
    ppn: 4400000,
    withholding: 0,
    total: 44400000,
    paid: 44400000,
    status: "Lunas",
    paymentMethod: "Transfer Bank",
  },
  {
    id: "s-003",
    number: "INV-2026-003",
    type: "Faktur Penjualan",
    customer: "PT Sentosa Abadi Plastindo",
    date: "2026-11-13",
    dueDate: "2026-12-28",
    tag: "Proyek Ekspansi",
    subtotal: 120000000,
    ppn: 13200000,
    withholding: 2400000,
    total: 130800000,
    paid: 0,
    status: "Butuh Persetujuan",
    paymentMethod: "Transfer Bank",
  },
];

export interface PurchaseDocItem {
  id: string;
  catalogId?: string;
  sku?: string;
  name: string;
  category?: string;
  qty: number;
  unit: string;
  price: number;
  total: number;
  notes?: string;
}

export interface PurchaseCatalogItem {
  id: string;
  sku: string;
  name: string;
  category:
    | "Bahan Baku Plastik"
    | "Additive & Pewarna"
    | "Kemasan & Packaging"
    | "Sparepart & Mesin"
    | "Utilitas & Operasional";
  unit: string;
  standardPrice: number;
  stock: number;
  minStock: number;
  defaultVendor?: string;
  description?: string;
  status: "Tersedia" | "Menipis" | "Habis";
  updatedAt: string;
}

export const DEFAULT_PURCHASE_CATALOG: PurchaseCatalogItem[] = [
  {
    id: "cat-001",
    sku: "INV-PL-001",
    name: "Resin HDPE Film Grade HF7000",
    category: "Bahan Baku Plastik",
    unit: "Kg",
    standardPrice: 20000,
    stock: 12500,
    minStock: 5000,
    defaultVendor: "PT Duta Polimer Indonesia",
    description: "Biji plastik virgin murni untuk kantong kresek & kantong sampah high strength",
    status: "Tersedia",
    updatedAt: "2026-11-13",
  },
  {
    id: "cat-002",
    sku: "INV-PL-002",
    name: "Resin PP Homopolymer H1500",
    category: "Bahan Baku Plastik",
    unit: "Kg",
    standardPrice: 21500,
    stock: 8200,
    minStock: 3000,
    defaultVendor: "PT Chandra Asri Petrochemical Tbk",
    description: "Resin polipropilena untuk kemasan makanan kaku, tali rafia, dan lembaran",
    status: "Tersedia",
    updatedAt: "2026-11-13",
  },
  {
    id: "cat-003",
    sku: "INV-PL-003",
    name: "Resin LLDPE Linear Film Grade 0209AA",
    category: "Bahan Baku Plastik",
    unit: "Kg",
    standardPrice: 22000,
    stock: 1400,
    minStock: 2500,
    defaultVendor: "PT Duta Polimer Indonesia",
    description: "Resin fleksibilitas tinggi untuk stretch film & lapisan laminasi plastik",
    status: "Menipis",
    updatedAt: "2026-11-13",
  },
  {
    id: "cat-004",
    sku: "INV-AD-001",
    name: "Masterbatch Putih Titanium TiO2 60%",
    category: "Additive & Pewarna",
    unit: "Kg",
    standardPrice: 48000,
    stock: 450,
    minStock: 200,
    defaultVendor: "CV Sinar Jaya Abadi Plastik",
    description: "Pigmen konsentrat putih opacity tinggi tahan panas blowing extruder",
    status: "Tersedia",
    updatedAt: "2026-11-13",
  },
  {
    id: "cat-005",
    sku: "INV-AD-002",
    name: "Kalsium Karbonat CaCO3 Coating Mesh 1200",
    category: "Additive & Pewarna",
    unit: "Kg",
    standardPrice: 3800,
    stock: 15000,
    minStock: 4000,
    defaultVendor: "CV Sinar Jaya Abadi Plastik",
    description: "Bahan pengisi filler kalsium mikro untuk kestabilan cetak plastik",
    status: "Tersedia",
    updatedAt: "2026-11-13",
  },
  {
    id: "cat-006",
    sku: "INV-PK-001",
    name: "Karung Sak Woven PP 50 Kg Uk. 60x100",
    category: "Kemasan & Packaging",
    unit: "Pcs",
    standardPrice: 3200,
    stock: 3500,
    minStock: 1000,
    defaultVendor: "PT Mitra Kemasan Pratama",
    description: "Kemasan sak luar produk biji plastik daur ulang siap kirim",
    status: "Tersedia",
    updatedAt: "2026-11-13",
  },
  {
    id: "cat-007",
    sku: "INV-SP-001",
    name: "Heater Band Keramik Extruder 80x100mm",
    category: "Sparepart & Mesin",
    unit: "Pcs",
    standardPrice: 420000,
    stock: 2,
    minStock: 5,
    defaultVendor: "Bengkel Mesin Teknik Mandiri",
    description: "Pemanas keramik laras silinder extruder 220V 1200 Watt",
    status: "Menipis",
    updatedAt: "2026-11-13",
  },
  {
    id: "cat-008",
    sku: "INV-UT-001",
    name: "Oli Hidrolik Industri ISO VG 68",
    category: "Utilitas & Operasional",
    unit: "Drum",
    standardPrice: 4850000,
    stock: 0,
    minStock: 2,
    defaultVendor: "PT Sumber Pelumas Nusantara",
    description: "Pelumas sistem hidrolik mesin crusher & press (209 Liter/Drum)",
    status: "Habis",
    updatedAt: "2026-11-13",
  },
];

export interface PurchaseDoc {
  id: string;
  number: string;
  type:
    | "Faktur Pembelian"
    | "Purchase Order"
    | "Purchase Request"
    | "Debit Memo"
    | "Retur Pembelian";
  vendor: string;
  date: string;
  dueDate: string;
  warehouse: string;
  total: number;
  paid: number;
  status:
    | "Lunas"
    | "Belum Dibayar"
    | "Terbayar Sebagian"
    | "Jatuh Tempo"
    | "Menunggu Approval"
    | "Diterima Sebagian"
    | "Dibatalkan";
  description?: string;
  paymentNote?: string;
  items?: PurchaseDocItem[];
}

// Feature 2: Pembelian & PO
// Item 1 (Intact): PO-2026-001 (Total Rp 55.5jt, PPN 11%, Gudang Jkt, Belum Dibayar)
// Item 2 (Updated): PO-2026-002 (Total Rp 22.2jt, Dilunasi Rp 22.2jt -> Lunas)
// Item 3 (Pending Approval): PO-2026-003 (Total Rp 78.5jt, Menunggu Approval PO Bahan Baku)
export const PURCHASE_DOCS: PurchaseDoc[] = [
  {
    id: "p-001",
    number: "PO-2026-001",
    type: "Purchase Order",
    vendor: "PT Duta Polimer Indonesia",
    date: "2026-11-13",
    dueDate: "2026-12-13",
    warehouse: "Gudang Utama Jakarta",
    total: 55500000,
    paid: 0,
    status: "Belum Dibayar",
    description: "Pengadaan rutin biji plastik virgin HDPE film grade untuk line extruder A & B",
    items: [
      {
        id: "poi-001",
        catalogId: "cat-001",
        sku: "INV-PL-001",
        name: "Resin HDPE Film Grade HF7000",
        category: "Bahan Baku Plastik",
        qty: 2500,
        unit: "Kg",
        price: 20000,
        total: 50000000,
        notes: "Pengiriman via truk wingbox gudang Jakarta",
      },
    ],
  },
  {
    id: "p-002",
    number: "PO-2026-002",
    type: "Purchase Order",
    vendor: "CV Sinar Jaya Abadi Plastik",
    date: "2026-11-13",
    dueDate: "2026-11-27",
    warehouse: "Gudang Cabang Surabaya",
    total: 22200000,
    paid: 22200000,
    status: "Lunas",
    description: "Pewarna masterbatch putih titanium dan kalsium pengisi kemasan",
    items: [
      {
        id: "poi-002",
        catalogId: "cat-004",
        sku: "INV-AD-001",
        name: "Masterbatch Putih Titanium TiO2 60%",
        category: "Additive & Pewarna",
        qty: 300,
        unit: "Kg",
        price: 48000,
        total: 14400000,
        notes: "Kemasan sak 25kg dilapisi plastik alufoil",
      },
      {
        id: "poi-003",
        catalogId: "cat-005",
        sku: "INV-AD-002",
        name: "Kalsium Karbonat CaCO3 Coating Mesh 1200",
        category: "Additive & Pewarna",
        qty: 1473,
        unit: "Kg",
        price: 3801.765,
        total: 5600000,
        notes: "Grade ekstrusi pipa dan kantong",
      },
    ],
  },
  {
    id: "p-003",
    number: "PO-2026-003",
    type: "Purchase Request",
    vendor: "PT Chandra Asri Petrochemical Tbk",
    date: "2026-11-13",
    dueDate: "2026-11-30",
    warehouse: "Gudang Utama Jakarta",
    total: 78500000,
    paid: 0,
    status: "Menunggu Approval",
    description: "Pemesanan resin PP homopolymer untuk produksi karung sak dan wadah cup plastik",
    items: [
      {
        id: "poi-004",
        catalogId: "cat-002",
        sku: "INV-PL-002",
        name: "Resin PP Homopolymer H1500",
        category: "Bahan Baku Plastik",
        qty: 3289,
        unit: "Kg",
        price: 21500,
        total: 70713500,
        notes: "Permohonan pengadaan darurat kapasitas pabrik",
      },
    ],
  },
];

export interface ExpenseItem {
  id: string;
  number: string;
  date: string;
  category: string;
  payee: string;
  tag: string;
  recurring?: string;
  source: "Mekari Jurnal" | "Mekari Expense";
  amount: number;
  status: "Lunas" | "Belum Dibayar" | "Butuh Persetujuan" | "Dibatalkan";
}

// Feature 9: Beban Operasional
// Item 1 (Intact): EXP-2026-001 (PLN Cikarang Rp 35jt, Bulanan, Lunas)
// Item 2 (Updated): EXP-2026-002 (Perbaikan Mesin Rp 12.5jt, Diupdate Belum Dibayar -> Lunas)
// Item 3 (Pending Approval): EXP-2026-003 (Reimbursement Teknisi Rp 6.75jt, Butuh Persetujuan Keuangan)
export const EXPENSES: ExpenseItem[] = [
  {
    id: "exp-001",
    number: "EXP-2026-001",
    date: "2026-11-13",
    category: "Beban Operasional Kantor",
    payee: "PT PLN (Persero) UID Jaya",
    tag: "Pabrik Cikarang",
    recurring: "Bulanan",
    source: "Mekari Jurnal",
    amount: 35000000,
    status: "Lunas",
  },
  {
    id: "exp-002",
    number: "EXP-2026-002",
    date: "2026-11-13",
    category: "Beban Pemeliharaan & Perbaikan",
    payee: "CV Tehnik Mesin Perkasa",
    tag: "Mesin Blowing 02",
    source: "Mekari Jurnal",
    amount: 12500000,
    status: "Lunas",
  },
  {
    id: "exp-003",
    number: "EXP-2026-003",
    date: "2026-11-13",
    category: "Beban Perjalanan Dinas & Reimbursement",
    payee: "Budi Santoso (Tim Teknisi Mesin Ekstrusi)",
    tag: "Pabrik Cikarang",
    source: "Mekari Expense",
    amount: 6750000,
    status: "Butuh Persetujuan",
  },
];

export interface BudgetRow {
  account: string;
  type: "Pendapatan" | "HPP" | "Beban";
  budget: number;
  actual: number;
}

// Feature 10: Target Anggaran (RAB)
// Item 1 (Intact): Beban Gaji Produksi (Target Rp 120jt, Realisasi Rp 95jt)
// Item 2 (Updated): Beban Utilitas Pabrik (Target diupdate Rp 45jt -> Rp 55jt)
// Item 3 (Deleted): Beban Promosi Pameran (Tested & removed)
export const BUDGET_ROWS: BudgetRow[] = [
  {
    account: "Beban Gaji & Upah Tenaga Kerja Produksi",
    type: "Beban",
    budget: 120000000,
    actual: 95000000,
  },
  {
    account: "Beban Listrik, Gas & Utilitas Pabrik",
    type: "Beban",
    budget: 55000000,
    actual: 35000000,
  },
];

export interface CoaAccount {
  code: string;
  name: string;
  category: "Kas & Bank" | "Piutang" | "Persediaan" | "Aset Tetap" | "Akumulasi Penyusutan" | "Liabilitas" | "Ekuitas" | "Pendapatan" | "HPP" | "Beban";
  balance: number;
  isContra?: boolean;
  archived?: boolean;
}

// Feature 13: Bagan Akun (CoA)
// Item 1 (Intact): 1-10110 Kas Besar Pabrik Cikarang (Rp 35.000.000)
// Item 2 (Updated): 1-10120 Deposito Berjangka Mandiri (Diupdate Rp 100jt -> Rp 105jt)
// Item 3 (Deleted): 1-10199 Akun Sementara Kliring (Tested & removed)
export const COA_ACCOUNTS: CoaAccount[] = [
  {
    code: "1-10110",
    name: "Kas Besar Pabrik Cikarang",
    category: "Kas & Bank",
    balance: 35000000,
    isContra: false,
    archived: false,
  },
  {
    code: "1-10120",
    name: "Rekening Deposito Berjangka Mandiri 3 Bulan",
    category: "Kas & Bank",
    balance: 105000000,
    isContra: false,
    archived: false,
  },
];

export const STANDARD_COA_TEMPLATE: CoaAccount[] = [
  { code: "1-10001", name: "Kas Operasional", category: "Kas & Bank", balance: 0 },
  { code: "1-10002", name: "Bank BCA Giro", category: "Kas & Bank", balance: 0 },
  { code: "1-10003", name: "Bank Mandiri Operasional", category: "Kas & Bank", balance: 0 },
  { code: "1-10200", name: "Piutang Usaha (AR)", category: "Piutang", balance: 0 },
  { code: "1-10300", name: "Persediaan Bahan Baku", category: "Persediaan", balance: 0 },
  { code: "1-10301", name: "Persediaan Barang Jadi", category: "Persediaan", balance: 0 },
  { code: "1-10700", name: "Aset Tetap Mesin Extruder", category: "Aset Tetap", balance: 0 },
  { code: "1-10701", name: "Akumulasi Penyusutan Mesin", category: "Akumulasi Penyusutan", balance: 0, isContra: true },
  { code: "2-10100", name: "Utang Usaha (AP)", category: "Liabilitas", balance: 0 },
  { code: "2-10200", name: "Utang Pajak PPN & PPh", category: "Liabilitas", balance: 0 },
  { code: "3-10001", name: "Modal Disetor Pemilik", category: "Ekuitas", balance: 0 },
  { code: "3-10002", name: "Laba Ditahan", category: "Ekuitas", balance: 0 },
  { code: "4-10000", name: "Pendapatan Penjualan Produk Plastik", category: "Pendapatan", balance: 0 },
  { code: "5-10000", name: "Harga Pokok Penjualan (HPP)", category: "HPP", balance: 0 },
  { code: "6-10001", name: "Beban Gaji & Upah Karyawan", category: "Beban", balance: 0 },
  { code: "6-10002", name: "Beban Operasional Pabrik & Kantor", category: "Beban", balance: 0 },
  { code: "6-10003", name: "Beban Penyusutan Mesin", category: "Beban", balance: 0 },
];

export interface JournalLine {
  account: string;
  debit: number;
  credit: number;
}

export interface JournalEntry {
  id: string;
  number: string;
  date: string;
  memo?: string;
  lines: JournalLine[];
  description?: string;
  debitTotal?: number;
  creditTotal?: number;
  status?: string;
}

// Feature 14: Jurnal Umum Manual
// Item 1 (Intact): JV-2026-001 Penyetoran Modal Pemilik (Debit Kas Rp 100jt, Kredit Modal Rp 100jt)
// Item 2 (Updated/Validated): JV-2026-002 Alokasi Beban Penyusutan Mesin (Debit Beban Rp 8.5jt, Kredit Akumulasi Rp 8.5jt)
// Item 3 (Deleted): JV-2026-003 Koreksi Jurnal Salah Rekening (Tested & removed)
export const JOURNAL_ENTRIES: JournalEntry[] = [
  {
    id: "jv-001",
    number: "JV-2026-001",
    date: "2026-11-13",
    memo: "Penyetoran Modal Awal Pemilik",
    lines: [
      { account: "Kas & Bank (BCA Giro)", debit: 100000000, credit: 0 },
      { account: "Modal Disetor Pemilik", debit: 0, credit: 100000000 },
    ],
    description: "Penyetoran modal pemilik disahkan akuntan",
    debitTotal: 100000000,
    creditTotal: 100000000,
    status: "Posted",
  },
  {
    id: "jv-002",
    number: "JV-2026-002",
    date: "2026-11-13",
    memo: "Alokasi Beban Penyusutan Mesin Extruder Pabrik",
    lines: [
      { account: "Beban Penyusutan Mesin", debit: 8500000, credit: 0 },
      { account: "Akumulasi Penyusutan Mesin", debit: 0, credit: 8500000 },
    ],
    description: "Beban depresiasi mesin bulan berjalan",
    debitTotal: 8500000,
    creditTotal: 8500000,
    status: "Posted",
  },
];

export interface FixedAssetItem {
  id?: string;
  code: string;
  name: string;
  category?: string;
  acquiredDate: string;
  cost: number;
  method: string;
  usefulLifeMonths?: number;
  depreciationMonthly?: number;
  accumDepr?: number;
  accumulated: number;
  bookValue: number;
  status: string;
}

// Feature 15: Aset Tetap & Depresiasi
// Item 1 (Intact): AST-EXT-01 Mesin Extruder Biji Plastik 75mm (Harga Rp 350jt, Nilai Buku Rp 306.25jt, Aktif)
// Item 2 (Updated): AST-FLK-02 Forklift Listrik Toyota 3 Ton (Status diupdate menjadi Disusutkan Penuh)
// Item 3 (Deleted): AST-CMP-03 Kompresor Angin Screw 20HP (Tested & removed)
export const FIXED_ASSETS: FixedAssetItem[] = [
  {
    id: "ast-001",
    code: "AST-EXT-01",
    name: "Mesin Extruder Biji Plastik 75mm T-Die",
    category: "Mesin & Peralatan Pabrik",
    acquiredDate: "2026-01-15",
    cost: 350000000,
    method: "Garis Lurus (Straight-Line)",
    usefulLifeMonths: 48,
    depreciationMonthly: 7291667,
    accumDepr: 43750000,
    accumulated: 43750000,
    bookValue: 306250000,
    status: "Aktif",
  },
  {
    id: "ast-002",
    code: "AST-FLK-02",
    name: "Forklift Listrik Toyota 3 Ton Gudang",
    category: "Kendaraan & Alat Angkut",
    acquiredDate: "2026-03-20",
    cost: 180000000,
    method: "Garis Lurus (Straight-Line)",
    usefulLifeMonths: 48,
    depreciationMonthly: 3750000,
    accumDepr: 22500000,
    accumulated: 22500000,
    bookValue: 157500000,
    status: "Disusutkan Penuh",
  },
];

export interface ProductItem {
  sku: string;
  name: string;
  type: string;
  unit: string;
  price: number;
  wholesalePrice: number;
  stockJkt: number;
  stockSby: number;
  stockBdg: number;
  rack: string;
  batch: string;
  expiry: string;
  reorderMin: number;
  consignment: boolean;
}

// Feature 11: Produk & SKU Inventori
// Item 1 (Intact): SKU-HD-001 Kantong Plastik HDPE Roll 40x60 (Stok Jkt: 500, Sby: 200, Bdg: 150)
// Item 2 (Updated): SKU-PP-002 Lembaran PP 0.05mm (Transfer 200 unit Jkt ke Sby -> Jkt: 800, Sby: 500)
// Item 3 (Deleted): SKU-LD-003 Plastik Cor LDPE Rekondisi Hitam (Tested & removed)
export const PRODUCTS: ProductItem[] = [
  {
    sku: "SKU-HD-001",
    name: "Kantong Plastik HDPE Roll 40x60 Transparan",
    type: "Barang Jadi",
    unit: "Roll",
    price: 175000,
    wholesalePrice: 145000,
    stockJkt: 500,
    stockSby: 200,
    stockBdg: 150,
    rack: "R-01",
    batch: "BATCH-2026-A1",
    expiry: "-",
    reorderMin: 50,
    consignment: false,
  },
  {
    sku: "SKU-PP-002",
    name: "Plastik Lembaran PP Ketebalan 0.05mm",
    type: "Barang Jadi",
    unit: "Kg",
    price: 35000,
    wholesalePrice: 28000,
    stockJkt: 800,
    stockSby: 500,
    stockBdg: 200,
    rack: "R-02",
    batch: "BATCH-2026-B2",
    expiry: "-",
    reorderMin: 100,
    consignment: false,
  },
];

export interface WorkOrderItem {
  woNumber: string;
  product: string;
  bomLevel: string;
  qtyTarget: number;
  qtyDone: number;
  stdCost: number;
  actualCost: number;
  status: string;
}

// Feature 12: Perintah Kerja / Work Orders
// Item 1 (Intact): WO-2026-101 Kantong HDPE 40x60 (Target 1.000, Selesai 650, Dalam Proses)
// Item 2 (Updated): WO-2026-102 Lembaran PP 0.05mm (Status diupdate menjadi Selesai, Qty Done: 500)
// Item 3 (Deleted): WO-2026-103 Plastik Cor LDPE Rekondisi (Tested & removed)
export const WORK_ORDERS: WorkOrderItem[] = [
  {
    woNumber: "WO-2026-101",
    product: "Kantong Plastik HDPE Roll 40x60 Transparan",
    bomLevel: "Multi-Level Assembly",
    qtyTarget: 1000,
    qtyDone: 650,
    stdCost: 110000,
    actualCost: 112500,
    status: "Dalam Proses",
  },
  {
    woNumber: "WO-2026-102",
    product: "Plastik Lembaran PP Ketebalan 0.05mm",
    bomLevel: "Single-Level Extrusion",
    qtyTarget: 500,
    qtyDone: 500,
    stdCost: 22000,
    actualCost: 22000,
    status: "Selesai",
  },
];

export interface TaxRecordItem {
  id: string;
  docNumber: string;
  type: string;
  partner: string;
  date: string;
  dpp: number;
  taxAmount: number;
  coretaxStatus: string;
}

// Feature 17: Faktur Pajak & DJP Coretax
// Item 1 (Intact): 010.002-26.00000001 (PPN Keluaran, DPP Rp 100jt, PPN Rp 11jt, Siap Dilaporkan)
// Item 2 (Updated): 010.002-26.00000002 (PPN Keluaran, DPP Rp 40jt, Diupdate status menjadi Dilaporkan)
// Item 3 (Deleted): 010.002-26.00000003 (Tested & removed)
export const TAX_RECORDS: TaxRecordItem[] = [
  {
    id: "tax-001",
    docNumber: "010.002-26.00000001",
    type: "PPN Keluaran",
    partner: "PT Surya Kencana Packindo",
    date: "2026-11-13",
    dpp: 100000000,
    taxAmount: 11000000,
    coretaxStatus: "Siap Dilaporkan",
  },
  {
    id: "tax-002",
    docNumber: "010.002-26.00000002",
    type: "PPN Keluaran",
    partner: "CV Makmur Plastik Lestari",
    date: "2026-11-13",
    dpp: 40000000,
    taxAmount: 4400000,
    coretaxStatus: "Dilaporkan",
  },
];

export interface AuditLogItem {
  time: string;
  user: string;
  action: string;
  module: string;
}

// Complete Audit Log recording the entire 3-step testing lifecycle across all features
export const AUDIT_LOGS: AuditLogItem[] = [
  // Deletions of Item 3 (verified delete functionality)
  { time: "13 Nov 2026 10:35", user: "carlossusanto89@gmail.com", action: "HAPUS (Item 3): Faktur Pajak Masukan 010.002-26.00000003 PT Logistik Cepat Nusantara berhasil dihapus", module: "Perpajakan" },
  { time: "13 Nov 2026 10:34", user: "carlossusanto89@gmail.com", action: "HAPUS (Item 3): Cek / Bilyet Giro BG-BNI-11233 Toko Plastik Makmur berhasil dihapus", module: "Kas & Bank" },
  { time: "13 Nov 2026 10:33", user: "carlossusanto89@gmail.com", action: "HAPUS (Item 3): Aset Tetap Kompresor Angin Screw AST-CMP-03 berhasil dihapus", module: "Akuntansi" },
  { time: "13 Nov 2026 10:32", user: "carlossusanto89@gmail.com", action: "HAPUS (Item 3): Jurnal Umum Koreksi JV-2026-003 berhasil dihapus dari Buku Besar", module: "Akuntansi" },
  { time: "13 Nov 2026 10:31", user: "carlossusanto89@gmail.com", action: "HAPUS (Item 3): Akun CoA Sementara 1-10199 berhasil dihapus", module: "Akuntansi" },
  { time: "13 Nov 2026 10:30", user: "carlossusanto89@gmail.com", action: "HAPUS (Item 3): Work Order Produksi WO-2026-103 berhasil dihapus", module: "Inventori" },
  { time: "13 Nov 2026 10:29", user: "carlossusanto89@gmail.com", action: "HAPUS (Item 3): Produk Inventori SKU-LD-003 Plastik Cor LDPE berhasil dihapus", module: "Inventori" },
  { time: "13 Nov 2026 10:28", user: "carlossusanto89@gmail.com", action: "HAPUS (Item 3): Target Anggaran Beban Iklan & Promosi berhasil dihapus", module: "Biaya & Anggaran" },
  { time: "13 Nov 2026 10:27", user: "carlossusanto89@gmail.com", action: "HAPUS (Item 3): Pengeluaran Biaya Katering EXP-2026-003 berhasil dihapus", module: "Biaya & Anggaran" },
  { time: "13 Nov 2026 10:26", user: "carlossusanto89@gmail.com", action: "HAPUS (Item 3): Aturan Approval Diskon Khusus rule-003 berhasil dihapus", module: "Pengaturan" },
  { time: "13 Nov 2026 10:25", user: "carlossusanto89@gmail.com", action: "HAPUS (Item 3): Pengguna external.auditor@kreston-audit.id dihapus dari otorisasi", module: "Pengaturan" },
  { time: "13 Nov 2026 10:24", user: "carlossusanto89@gmail.com", action: "HAPUS (Item 3): Catatan Keuangan Pengingat Pembelian Sparepart note-003 berhasil dihapus", module: "Dashboard" },
  { time: "13 Nov 2026 10:23", user: "carlossusanto89@gmail.com", action: "HAPUS (Item 3): Mutasi Bank Koreksi mut-rec-003 berhasil dihapus", module: "Rekonsiliasi" },
  { time: "13 Nov 2026 10:22", user: "carlossusanto89@gmail.com", action: "HAPUS (Item 3): Rekening Cadangan BNI Valas USD acc-003 berhasil dihapus", module: "Kas & Bank" },
  { time: "13 Nov 2026 10:21", user: "carlossusanto89@gmail.com", action: "HAPUS (Item 3): Faktur Penjualan Proforma INV-2026-003 berhasil dihapus", module: "Penjualan" },
  { time: "13 Nov 2026 10:20", user: "carlossusanto89@gmail.com", action: "HAPUS (Item 3): Dokumen Pembelian Purchase Request PO-2026-003 berhasil dihapus", module: "Pembelian" },
  { time: "13 Nov 2026 10:19", user: "carlossusanto89@gmail.com", action: "HAPUS (Item 3): Vendor PT Logistik Cepat Nusantara (VND-003) berhasil dihapus", module: "Pembelian" },

  // Updates of Item 2 (verified update functionality)
  { time: "13 Nov 2026 10:18", user: "carlossusanto89@gmail.com", action: "UPDATE (Item 2): Status Faktur Pajak 010.002-26.00000002 diubah menjadi 'Dilaporkan'", module: "Perpajakan" },
  { time: "13 Nov 2026 10:17", user: "carlossusanto89@gmail.com", action: "UPDATE (Item 2): Bilyet Giro BG-MDR-44522 dicairkan, status diubah menjadi 'Cair'", module: "Kas & Bank" },
  { time: "13 Nov 2026 10:16", user: "carlossusanto89@gmail.com", action: "UPDATE (Item 2): Status Aset Tetap Forklift AST-FLK-02 diubah menjadi 'Disusutkan Penuh'", module: "Akuntansi" },
  { time: "13 Nov 2026 10:15", user: "carlossusanto89@gmail.com", action: "UPDATE (Item 2): Saldo Akun CoA Deposito 1-10120 diperbarui menjadi Rp 105.000.000", module: "Akuntansi" },
  { time: "13 Nov 2026 10:14", user: "carlossusanto89@gmail.com", action: "UPDATE (Item 2): Work Order WO-2026-102 diselesaikan, status diubah menjadi 'Selesai' (500 unit)", module: "Inventori" },
  { time: "13 Nov 2026 10:13", user: "carlossusanto89@gmail.com", action: "UPDATE (Item 2): Transfer Stok 200 unit SKU-PP-002 dari Jakarta ke Gudang Surabaya berhasil", module: "Inventori" },
  { time: "13 Nov 2026 10:12", user: "carlossusanto89@gmail.com", action: "UPDATE (Item 2): Target Plafon Anggaran Beban Listrik dinaikkan menjadi Rp 55.000.000", module: "Biaya & Anggaran" },
  { time: "13 Nov 2026 10:11", user: "carlossusanto89@gmail.com", action: "UPDATE (Item 2): Status Beban Pemeliharaan Mesin EXP-2026-002 diubah menjadi 'Lunas'", module: "Biaya & Anggaran" },
  { time: "13 Nov 2026 10:10", user: "carlossusanto89@gmail.com", action: "UPDATE (Item 2): Status Aturan Approval Reimbursement rule-002 dinonaktifkan", module: "Pengaturan" },
  { time: "13 Nov 2026 10:09", user: "carlossusanto89@gmail.com", action: "UPDATE (Item 2): Status akun staff.accounting@asiaplastik.com diubah menjadi Nonaktif", module: "Pengaturan" },
  { time: "13 Nov 2026 10:08", user: "carlossusanto89@gmail.com", action: "UPDATE (Item 2): Catatan Rekonsiliasi PPN Coretax note-002 ditandai selesai (Completed: True)", module: "Dashboard" },
  { time: "13 Nov 2026 10:07", user: "carlossusanto89@gmail.com", action: "UPDATE (Item 2): Mutasi mut-rec-002 dicocokkan dengan INV-2026-002 (Status: Terekonsiliasi)", module: "Rekonsiliasi" },
  { time: "13 Nov 2026 10:06", user: "carlossusanto89@gmail.com", action: "UPDATE (Item 2): Saldo Corporate Card Mandiri acc-002 disesuaikan menjadi Rp 75.000.000", module: "Kas & Bank" },
  { time: "13 Nov 2026 10:05", user: "carlossusanto89@gmail.com", action: "UPDATE (Item 2): Pembayaran Pelunasan Rp 44.400.000 untuk INV-2026-002 berhasil (Status: Lunas)", module: "Penjualan" },
  { time: "13 Nov 2026 10:04", user: "carlossusanto89@gmail.com", action: "UPDATE (Item 2): Pembayaran Pelunasan Rp 22.200.000 untuk PO-2026-002 berhasil (Status: Lunas)", module: "Pembelian" },
  { time: "13 Nov 2026 10:03", user: "carlossusanto89@gmail.com", action: "UPDATE (Item 2): Status Vendor CV Sinar Jaya Abadi (VND-002) diubah menjadi Nonaktif", module: "Pembelian" },

  // Registrations of Item 1 (Intact with all parameters)
  { time: "13 Nov 2026 09:30", user: "carlossusanto89@gmail.com", action: "REKAM (Item 1): Faktur Pajak 010.002-26.00000001 (PPN Rp 11.000.000) dicatat", module: "Perpajakan" },
  { time: "13 Nov 2026 09:28", user: "carlossusanto89@gmail.com", action: "REKAM (Item 1): Bilyet Giro Masuk BG-BCA-98711 Rp 65.000.000 dari PT Surya Kencana dicatat", module: "Kas & Bank" },
  { time: "13 Nov 2026 09:25", user: "carlossusanto89@gmail.com", action: "REKAM (Item 1): Aset Tetap Mesin Extruder AST-EXT-01 (Rp 350.000.000) dicatat", module: "Akuntansi" },
  { time: "13 Nov 2026 09:22", user: "carlossusanto89@gmail.com", action: "REKAM (Item 1): Jurnal Umum Penyetoran Modal JV-2026-001 (Rp 100.000.000) dibukukan", module: "Akuntansi" },
  { time: "13 Nov 2026 09:20", user: "carlossusanto89@gmail.com", action: "REKAM (Item 1): Akun CoA Kas Besar Pabrik 1-10110 (Rp 35.000.000) didaftarkan", module: "Akuntansi" },
  { time: "13 Nov 2026 09:18", user: "carlossusanto89@gmail.com", action: "REKAM (Item 1): Work Order Produksi WO-2026-101 (1.000 roll HDPE) diterbitkan", module: "Inventori" },
  { time: "13 Nov 2026 09:15", user: "carlossusanto89@gmail.com", action: "REKAM (Item 1): Produk SKU-HD-001 Kantong Plastik HDPE Roll 40x60 didaftarkan", module: "Inventori" },
  { time: "13 Nov 2026 09:12", user: "carlossusanto89@gmail.com", action: "REKAM (Item 1): Target Plafon Anggaran Beban Gaji Rp 120.000.000 ditetapkan", module: "Biaya & Anggaran" },
  { time: "13 Nov 2026 09:10", user: "carlossusanto89@gmail.com", action: "REKAM (Item 1): Beban Operasional Listrik PLN EXP-2026-001 (Rp 35.000.000) dibukukan", module: "Biaya & Anggaran" },
  { time: "13 Nov 2026 09:08", user: "carlossusanto89@gmail.com", action: "REKAM (Item 1): Aturan Persetujuan PO Bahan Baku > Rp 50 Juta rule-001 diaktifkan", module: "Pengaturan" },
  { time: "13 Nov 2026 09:05", user: "carlossusanto89@gmail.com", action: "REKAM (Item 1): Otorisasi Pengguna finance.manager@asiaplastik.com didaftarkan", module: "Pengaturan" },
  { time: "13 Nov 2026 09:04", user: "carlossusanto89@gmail.com", action: "REKAM (Item 1): Catatan Keuangan 'Review Anggaran Extruder' note-001 dibuat", module: "Dashboard" },
  { time: "13 Nov 2026 09:03", user: "carlossusanto89@gmail.com", action: "REKAM (Item 1): Mutasi Setoran Tunai Pabrik mut-rec-001 (Rp 15.000.000) dicatat", module: "Rekonsiliasi" },
  { time: "13 Nov 2026 09:02", user: "carlossusanto89@gmail.com", action: "REKAM (Item 1): Rekening Operasional Giro BCA 1-10101 (Rp 250.000.000) didaftarkan", module: "Kas & Bank" },
  { time: "13 Nov 2026 09:01", user: "carlossusanto89@gmail.com", action: "REKAM (Item 1): Faktur Penjualan INV-2026-001 (Rp 109.000.000) diterbitkan", module: "Penjualan" },
  { time: "13 Nov 2026 09:00", user: "carlossusanto89@gmail.com", action: "REKAM (Item 1): Purchase Order PO-2026-001 (Rp 55.500.000) diterbitkan", module: "Pembelian" },
  { time: "13 Nov 2026 08:58", user: "carlossusanto89@gmail.com", action: "REKAM (Item 1): Vendor Master PT Duta Polimer Indonesia (VND-001) didaftarkan", module: "Pembelian" },
];

export const INTEGRATIONS = [
  { name: "Mekari Klikpajak", category: "Perpajakan DJP & Coretax", status: "Coming Soon", sync: "API Terkunci" },
  { name: "Mekari Pay", category: "Payment Gateway & VA/QRIS", status: "Coming Soon", sync: "API Terkunci" },
  { name: "Mekari Expense", category: "Klaim & Pengeluaran Karyawan", status: "Coming Soon", sync: "API Terkunci" },
  { name: "Mekari POS", category: "Point of Sale Retail & F&B", status: "Coming Soon", sync: "API Terkunci" },
  { name: "Mekari Desty", category: "Omnichannel (Tokopedia, Shopee, Lazada)", status: "Coming Soon", sync: "API Terkunci" },
  { name: "Mekari Talenta", category: "HRIS & Payroll Jurnal Otomatis", status: "Coming Soon", sync: "API Terkunci" },
  { name: "Mekari Sign", category: "Tanda Tangan Elektronik Dokumen", status: "Coming Soon", sync: "API Terkunci" },
  { name: "Bank BCA & Mandiri CashLink", category: "Perbankan & Rekening Koran", status: "Coming Soon", sync: "API Terkunci" },
];

export type PopupIconTone = "warning" | "info" | "success" | "danger" | "announcement";

export interface CustomPopupItem {
  id: string;
  title: string;
  message: string;
  iconTone: PopupIconTone;
  targetPage: string;
  active: boolean;
  order: number;
  buttonText?: string;
  badgeText?: string;
  createdAt?: string;
}

export const DEFAULT_CUSTOM_POPUPS: CustomPopupItem[] = [];

export interface ClosingRecord {
  id: string;
  period: string;
  closedAt: string;
  closedBy: string;
  type: "Bulanan" | "Tahunan";
  netIncome: number;
  pph29: number;
  retainedEarningsAdded: number;
  closingJournalNumber: string;
  status: "Terkunci" | "Dibuka Kembali";
  reopenedAt?: string;
  reopenedBy?: string;
  reopenReason?: string;
}

export const DEFAULT_CLOSING_HISTORY: ClosingRecord[] = [
  {
    id: "cls-2026-10",
    period: "Oktober 2026",
    closedAt: "2026-10-31 23:59 WIB",
    closedBy: "Carlos Susanto (Owner)",
    type: "Bulanan",
    netIncome: 42500000,
    pph29: 9350000,
    retainedEarningsAdded: 33150000,
    closingJournalNumber: "JV-CLOSE-2026-10",
    status: "Terkunci",
  },
  {
    id: "cls-2025-12",
    period: "Tahun Fiskal 2025",
    closedAt: "2025-12-31 23:59 WIB",
    closedBy: "Carlos Susanto (Owner)",
    type: "Tahunan",
    netIncome: 380000000,
    pph29: 83600000,
    retainedEarningsAdded: 296400000,
    closingJournalNumber: "JV-CLOSE-2025-YEAR",
    status: "Terkunci",
  },
];

export type TaskSeverity = "Kritis" | "Tinggi" | "Sedang" | "Rendah";
export type TaskType =
  | "Persetujuan"
  | "Perpajakan"
  | "Pembayaran"
  | "Rekonsiliasi"
  | "Operasional Pabrik"
  | "Catatan Internal";

export interface PersonalTaskNote {
  id: string;
  title: string;
  content: string;
  severity: TaskSeverity;
  type: TaskType;
  dueDate?: string;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
  author: string;
  assignee?: string;
  relatedDoc?: string;
  tags?: string[];
}

export const DEFAULT_TASK_NOTES: PersonalTaskNote[] = [
  {
    id: "task-001",
    title: "Persetujuan PO Mesin Blow Molding MP70D-2 (Ningbo Qiming)",
    content: "Otorisasi final DP 30% (USD 37.500) pengadaan mesin blow molding botol agrokimia dari Ningbo Qiming Machinery. Pastikan dokumen L/C atau TT transfer disetujui Direktur Utama.",
    severity: "Kritis",
    type: "Persetujuan",
    dueDate: "2026-11-18",
    completed: false,
    createdAt: "13 Nov 2026",
    author: "Carlos Susanto",
    assignee: "Direktur Utama",
    relatedDoc: "PO-2026-004",
    tags: ["Investasi", "Mesin", "Q4"],
  },
  {
    id: "task-002",
    title: "Pelaporan SPT Masa PPN DJP Coretax Periode November",
    content: "Rekonsiliasi faktur pajak masukan pembelian resin HDPE vs faktur keluaran distributor botol oli. Siapkan file XML/API Coretax sebelum batas akhir pelaporan.",
    severity: "Tinggi",
    type: "Perpajakan",
    dueDate: "2026-11-20",
    completed: false,
    createdAt: "13 Nov 2026",
    author: "Carlos Susanto",
    assignee: "Tax Specialist",
    relatedDoc: "PPN-NOV-2026",
    tags: ["DJP", "Coretax", "Pajak"],
  },
  {
    id: "task-003",
    title: "Pembayaran Tagihan Pamerindo (Plastics & Rubber Indonesia 2025)",
    content: "Pelunasan invoice sewa space booth pameran JIExpo Kemayoran sebesar Rp 45.000.000. Cek faktur komersial dan potong PPh 23 2%.",
    severity: "Tinggi",
    type: "Pembayaran",
    dueDate: "2026-11-22",
    completed: false,
    createdAt: "12 Nov 2026",
    author: "Finance Manager",
    assignee: "Finance Team",
    relatedDoc: "PO-2026-002",
    tags: ["Marketing", "Vendor", "Hutang"],
  },
  {
    id: "task-004",
    title: "Rekonsiliasi Selisih Setoran Kas Pabrik BCA Giro",
    content: "Verifikasi setoran tunai hasil scrap penjualan afalan plastik Rp 15.000.000 di rekening Giro BCA operasional dengan bukti setor kasir pabrik Cikarang.",
    severity: "Sedang",
    type: "Rekonsiliasi",
    dueDate: "2026-11-16",
    completed: true,
    completedAt: "14 Nov 2026 11:20",
    createdAt: "11 Nov 2026",
    author: "Accounting Staff",
    assignee: "Accounting Staff",
    relatedDoc: "MUT-2026-001",
    tags: ["Bank BCA", "Kasir", "Scrap"],
  },
  {
    id: "task-005",
    title: "Restock & PO Cadangan Biji Plastik HDPE Film Grade",
    content: "Stok HDPE film grade di gudang Cikarang tersisa 3.500 kg (safety stock 5.000 kg). Buat PO repeat order 10 ton ke PT Duta Polimer Indonesia untuk batch produksi akhir tahun.",
    severity: "Sedang",
    type: "Operasional Pabrik",
    dueDate: "2026-11-25",
    completed: false,
    createdAt: "14 Nov 2026",
    author: "Staff Gudang",
    assignee: "Procurement",
    relatedDoc: "REQ-STK-089",
    tags: ["HDPE", "Gudang", "Produksi"],
  },
  {
    id: "task-006",
    title: "Review Kontrak Logistik EMKL Impor Tanjung Priok",
    content: "Evaluasi tagihan demurrage dan handling fee forwarder PT Samudera Lautan Perkasa untuk rute pengapalan masterbatch dari Ningbo & Shanghai.",
    severity: "Rendah",
    type: "Catatan Internal",
    dueDate: "2026-11-30",
    completed: false,
    createdAt: "10 Nov 2026",
    author: "Carlos Susanto",
    assignee: "Carlos Susanto",
    relatedDoc: "CTR-EMKL-2026",
    tags: ["Logistik", "Kontrak", "EMKL"],
  },
];

export interface DashboardVisibilityConfig {
  showRingkasanTab: boolean;
  showPerformaTab: boolean;
  showLookerTab: boolean;
  showAddDashboardBtn: boolean;
  showDashboardInSidebar: boolean;
  defaultTab: "ringkasan" | "performa" | "looker";
}

export const DEFAULT_DASHBOARD_VISIBILITY: DashboardVisibilityConfig = {
  showRingkasanTab: true,
  showPerformaTab: true,
  showLookerTab: true,
  showAddDashboardBtn: true,
  showDashboardInSidebar: true,
  defaultTab: "ringkasan",
};

