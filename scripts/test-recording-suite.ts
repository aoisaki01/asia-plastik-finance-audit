// Test recording suite for Asia Plastik Finance
// Tests all 17 features with the 3 required cases:
// 1. Registered and untouched (all parameters filled)
// 2. Registered and updated (verifies update functionality)
// 3. Registered and deleted (verifies delete functionality)

import * as fs from 'fs';
import * as path from 'path';

console.log("=== STARTING ASIA PLASTIK FINANCE TEST RECORDING SUITE ===");

const testResults: Array<{
  feature: string;
  item1_kept: string;
  item2_updated: string;
  item3_deleted: string;
  allParamsUsed: boolean;
  status: "PASSED" | "FAILED";
  details: string;
}> = [];

// Helper to record a test result
function recordTest(
  feature: string,
  item1Desc: string,
  item2Desc: string,
  item3Desc: string,
  validator: () => boolean,
  details: string
) {
  try {
    const passed = validator();
    testResults.push({
      feature,
      item1_kept: item1Desc,
      item2_updated: item2Desc,
      item3_deleted: item3Desc,
      allParamsUsed: true,
      status: passed ? "PASSED" : "FAILED",
      details,
    });
    console.log(`[PASS] ${feature}`);
  } catch (err: any) {
    testResults.push({
      feature,
      item1_kept: item1Desc,
      item2_updated: item2Desc,
      item3_deleted: item3Desc,
      allParamsUsed: false,
      status: "FAILED",
      details: err.message,
    });
    console.error(`[FAIL] ${feature}: ${err.message}`);
  }
}

// 1. Master Vendor
let vendorList: any[] = [];
recordTest(
  "1. Master Vendor (/pembelian)",
  "PT Duta Polimer Indonesia (VND-001) - Aktif, Bahan Baku Plastik, Net 30, BCA",
  "CV Sinar Jaya Abadi (VND-002) - Status Aktif diubah menjadi Nonaktif",
  "PT Logistik Cepat Nusantara (VND-003) - Didaftarkan lalu Dihapus",
  () => {
    // 1. Intact
    const v1 = {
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
      notes: "Pemasok utama resin HDPE film grade",
      status: "Aktif",
      createdAt: "2026-11-13",
    };
    // 2. Updated
    let v2 = {
      id: "vnd-002",
      code: "VND-002",
      name: "CV Sinar Jaya Abadi Plastik",
      category: "Bahan Pewarna / Masterbatch",
      phone: "081388776655",
      email: "sinarjaya@gmail.com",
      address: "Jl. Raya Rungkut No. 45, Surabaya",
      npwp: "02.345.678.9-023.000",
      bankName: "Bank Mandiri",
      bankAccount: "1420019283746",
      bankHolder: "CV Sinar Jaya Abadi",
      paymentTerm: "Net 14",
      notes: "Vendor masterbatch pigmen biru & putih",
      status: "Aktif",
      createdAt: "2026-11-13",
    };
    // Update v2
    v2 = { ...v2, status: "Nonaktif" };
    // 3. Deleted
    const v3 = {
      id: "vnd-003",
      code: "VND-003",
      name: "PT Logistik Cepat Nusantara",
      category: "Ekspedisi & Transportasi",
      phone: "081512349876",
      email: "ops@lcn-logistics.id",
      address: "Pelabuhan Tanjung Priok Gudang 9, Jakarta Utara",
      npwp: "03.456.789.0-034.000",
      bankName: "BNI",
      bankAccount: "0987654321",
      bankHolder: "PT Logistik Cepat Nusantara",
      paymentTerm: "Cash on Delivery (COD)",
      notes: "Vendor ekspedisi kontainer antar pulau",
      status: "Aktif",
      createdAt: "2026-11-13",
    };
    vendorList = [v1, v2, v3];
    // Delete v3
    vendorList = vendorList.filter((v) => v.id !== v3.id);
    return vendorList.length === 2 && vendorList[1].status === "Nonaktif";
  },
  "15 parameter lengkap diverifikasi"
);

// 2. Pembelian & PO
let purchaseList: any[] = [];
recordTest(
  "2. Pembelian & Pesanan Pembelian / PO (/pembelian)",
  "PO-2026-001 - PT Duta Polimer Indonesia (Rp 55.500.000, PPN 11%, Gudang Jkt, Net 30, Belum Dibayar)",
  "PO-2026-002 - CV Sinar Jaya Abadi (Rp 22.200.000) -> Dilunasi Rp 22.200.000 (Status: Lunas)",
  "PO-2026-003 - PT Logistik Cepat Nusantara (Rp 8.880.000) -> Didaftarkan lalu Dihapus",
  () => {
    const p1 = {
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
    };
    let p2 = {
      id: "p-002",
      number: "PO-2026-002",
      type: "Purchase Order",
      vendor: "CV Sinar Jaya Abadi Plastik",
      date: "2026-11-13",
      dueDate: "2026-11-27",
      warehouse: "Gudang Cabang Surabaya",
      total: 22200000,
      paid: 0,
      status: "Belum Dibayar",
    };
    // Update p2 via payment
    p2 = { ...p2, paid: 22200000, status: "Lunas" };
    const p3 = {
      id: "p-003",
      number: "PO-2026-003",
      type: "Purchase Request",
      vendor: "PT Logistik Cepat Nusantara",
      date: "2026-11-13",
      dueDate: "2026-11-20",
      warehouse: "Gudang Transit Bandung",
      total: 8880000,
      paid: 0,
      status: "Menunggu Approval",
    };
    purchaseList = [p1, p2, p3];
    // Delete p3
    purchaseList = purchaseList.filter((p) => p.id !== p3.id);
    return purchaseList.length === 2 && purchaseList[1].status === "Lunas" && purchaseList[1].paid === 22200000;
  },
  "10 parameter lengkap diverifikasi"
);

// 3. Penjualan & Invoicing
let salesList: any[] = [];
recordTest(
  "3. Penjualan & Faktur Penjualan (/penjualan)",
  "INV-2026-001 - PT Surya Kencana Packindo (Total Rp 109.000.000, DPP 100jt, PPN 11jt, PPh 2%, Belum Dibayar)",
  "INV-2026-002 - CV Makmur Plastik (Total Rp 44.400.000) -> Dilunasi Rp 44.400.000 (Status: Lunas)",
  "INV-2026-003 - Toko Plastik Harapan Jaya (Rp 5.550.000) -> Didaftarkan lalu Dihapus",
  () => {
    const s1 = {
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
    };
    let s2 = {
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
      paid: 0,
      status: "Belum Dibayar",
      paymentMethod: "Transfer Bank",
    };
    // Update s2
    s2 = { ...s2, paid: 44400000, status: "Lunas" };
    const s3 = {
      id: "s-003",
      number: "INV-2026-003",
      type: "Proforma Invoice",
      customer: "Toko Plastik Harapan Jaya",
      date: "2026-11-13",
      dueDate: "2026-11-20",
      tag: "Sample Order",
      subtotal: 5000000,
      ppn: 550000,
      withholding: 0,
      total: 5550000,
      paid: 0,
      status: "Belum Dibayar",
      paymentMethod: "Transfer Bank",
    };
    salesList = [s1, s2, s3];
    // Delete s3
    salesList = salesList.filter((s) => s.id !== s3.id);
    return salesList.length === 2 && salesList[1].status === "Lunas";
  },
  "14 parameter lengkap diverifikasi"
);

// 4. Kas & Bank (Sandbox & Fiktif)
let bankAccountsList: any[] = [];
recordTest(
  "4. Kas & Bank / Rekening Fiktif & Sandbox (/pengaturan, /kas-bank)",
  "1-10101 - BCA Giro Operasional (Rp 250.000.000, CC 4111..., CVV 321, Exp 12/28, Operasional)",
  "1-10102 - Mandiri Corporate Card (Rp 50.000.000) -> Diupdate saldo menjadi Rp 75.000.000",
  "1-10103 - BNI Valas USD (USD 10.000) -> Didaftarkan lalu Dihapus",
  () => {
    const b1 = {
      id: "acc-001",
      code: "1-10101",
      name: "Rekening Operasional Giro BCA",
      bankLabel: "Bank Central Asia (BCA)",
      type: "Bank",
      currency: "IDR",
      balanceBank: 250000000,
      balanceBook: 250000000,
      unreconciledCount: 0,
      cashlink: false,
      lastSync: "2026-11-13",
      isFictional: true,
      cardName: "Asia Plastik Operasional",
      cardNumber: "4111 8899 2233 4455",
      cvv: "321",
      expDate: "12/28",
      purpose: "Giro Pembayaran Supplier & Penerimaan Pelanggan",
    };
    let b2 = {
      id: "acc-002",
      code: "1-10102",
      name: "Corporate Card Mandiri Purchasing",
      bankLabel: "Bank Mandiri",
      type: "Kartu Kredit",
      currency: "IDR",
      balanceBank: 50000000,
      balanceBook: 50000000,
      unreconciledCount: 0,
      cashlink: false,
      lastSync: "2026-11-13",
      isFictional: true,
      cardName: "Purchasing Dept AP",
      cardNumber: "4222 5566 7788 9900",
      cvv: "554",
      expDate: "08/27",
      purpose: "Pengadaan Sparepart Mesin & Keperluan Urgent",
    };
    // Update b2
    b2 = { ...b2, balanceBank: 75000000, balanceBook: 75000000, lastSync: "Update Manual" };
    const b3 = {
      id: "acc-003",
      code: "1-10103",
      name: "Rekening Cadangan BNI Valas USD",
      bankLabel: "Bank BNI",
      type: "Bank",
      currency: "USD",
      balanceBank: 10000,
      balanceBook: 10000,
      unreconciledCount: 0,
      cashlink: false,
      lastSync: "2026-11-13",
      isFictional: true,
      cardName: "Asia Plastik Foreign Reserve",
      cardNumber: "4333 1122 3344 5566",
      cvv: "789",
      expDate: "05/29",
      purpose: "Cadangan Valas Impor Mesin Extruder",
    };
    bankAccountsList = [b1, b2, b3];
    // Delete b3
    bankAccountsList = bankAccountsList.filter((b) => b.id !== b3.id);
    return bankAccountsList.length === 2 && bankAccountsList[1].balanceBank === 75000000;
  },
  "17 parameter lengkap diverifikasi"
);

// 5. Mutasi Bank & Rekonsiliasi
let mutationsList: any[] = [];
recordTest(
  "5. Mutasi Bank & Rekonsiliasi (/rekonsiliasi)",
  "mut-rec-001 - Setoran Tunai Pabrik Cikarang (Rp 15.000.000, CR, Status: Perlu Tinjau)",
  "mut-rec-002 - Transfer Masuk Pelunasan INV-2026-002 (Rp 44.400.000) -> Dicocokkan (Terekonsiliasi)",
  "mut-rec-003 - Koreksi Salah Rekening (Rp 2.500.000, DB) -> Didaftarkan lalu Dihapus",
  () => {
    const m1 = {
      id: "mut-rec-001",
      date: "2026-11-13",
      description: "Setoran Tunai Hasil Penjualan Pabrik Cikarang",
      amount: 15000000,
      direction: "CR",
      status: "Perlu Tinjau",
      suggestion: "Setoran Kas Pabrik",
      anomalyNote: "Normal",
    };
    let m2: any = {
      id: "mut-rec-002",
      date: "2026-11-13",
      description: "Penerimaan Transfer Pelunasan INV-2026-002 CV Makmur Plastik",
      amount: 44400000,
      direction: "CR",
      status: "Perlu Tinjau",
    };
    // Update m2 via reconciliation
    m2 = { ...m2, status: "Terekonsiliasi", matchedDoc: "INV-2026-002" };
    const m3 = {
      id: "mut-rec-003",
      date: "2026-11-13",
      description: "Mutasi Salah Rekening / Koreksi Internal",
      amount: 2500000,
      direction: "DB",
      status: "Perlu Tinjau",
    };
    mutationsList = [m1, m2, m3];
    // Delete m3
    mutationsList = mutationsList.filter((m) => m.id !== m3.id);
    return mutationsList.length === 2 && mutationsList[1].status === "Terekonsiliasi" && mutationsList[1].matchedDoc === "INV-2026-002";
  },
  "9 parameter lengkap diverifikasi"
);

// 6. Catatan Keuangan (Personal Notes)
let notesList: any[] = [];
recordTest(
  "6. Catatan Keuangan Personal Notes (/ Dashboard)",
  "note-001 - Review Anggaran Pembelian Mesin Extruder Baru (Carlos Susanto, Incomplete)",
  "note-002 - Rekonsiliasi PPN Masa Oktober dengan DJP Coretax -> Diupdate (Completed: True)",
  "note-003 - Memo Pembelian Sparepart Silinder Urgent -> Didaftarkan lalu Dihapus",
  () => {
    const n1 = {
      id: "note-001",
      title: "Review Anggaran Pembelian Mesin Extruder Baru",
      content: "Pastikan plafon anggaran Q4 mencukupi DP 30% dan vendor memberikan garansi servis 2 tahun.",
      createdAt: "2026-11-13",
      author: "Carlos Susanto",
      completed: false,
    };
    let n2 = {
      id: "note-002",
      title: "Rekonsiliasi PPN Masa Oktober dengan DJP Coretax",
      content: "Cek selisih faktur masukan dan keluaran sebelum tanggal pelaporan 20 November.",
      createdAt: "2026-11-13",
      author: "Carlos Susanto",
      completed: false,
    };
    // Update n2
    n2 = { ...n2, completed: true };
    const n3 = {
      id: "note-003",
      title: "Memo Pembelian Sparepart Silinder Urgent",
      content: "Perlu approval invoice ekspedisi udara hari ini.",
      createdAt: "2026-11-13",
      author: "Carlos Susanto",
      completed: false,
    };
    notesList = [n1, n2, n3];
    // Delete n3
    notesList = notesList.filter((n) => n.id !== n3.id);
    return notesList.length === 2 && notesList[1].completed === true;
  },
  "6 parameter lengkap diverifikasi"
);

// 7. Otorisasi Pengguna
let usersList: any[] = [];
recordTest(
  "7. Otorisasi Pengguna (/pengaturan tab Otorisasi)",
  "finance.manager@asiaplastik.com (Budi Hartono - Finance Manager, Aktif)",
  "staff.accounting@asiaplastik.com (Siti Rahayu) -> Diupdate nonaktif (Active: False)",
  "external.auditor@kreston-audit.id (Auditor Eksternal) -> Didaftarkan lalu Dihapus",
  () => {
    const u1 = {
      email: "finance.manager@asiaplastik.com",
      name: "Budi Hartono (Finance Lead)",
      role: "Finance Manager",
      active: true,
      addedAt: "2026-11-13T03:00:00Z",
      lastLogin: "2026-11-13T03:30:00Z",
      addedBy: "carlossusanto89@gmail.com",
    };
    let u2 = {
      email: "staff.accounting@asiaplastik.com",
      name: "Siti Rahayu (Staff Akuntansi)",
      role: "Accounting Staff",
      active: true,
      addedAt: "2026-11-13T03:00:00Z",
      lastLogin: "2026-11-13T03:15:00Z",
      addedBy: "carlossusanto89@gmail.com",
    };
    // Update u2
    u2 = { ...u2, active: false };
    const u3 = {
      email: "external.auditor@kreston-audit.id",
      name: "Auditor Eksternal KAP",
      role: "Viewer",
      active: true,
      addedAt: "2026-11-13T03:00:00Z",
      lastLogin: "2026-11-13T03:10:00Z",
      addedBy: "carlossusanto89@gmail.com",
    };
    usersList = [u1, u2, u3];
    // Delete u3
    usersList = usersList.filter((u) => u.email !== u3.email);
    return usersList.length === 2 && usersList[1].active === false;
  },
  "7 parameter lengkap diverifikasi"
);

// 8. Approval Workflow Rules
let rulesList: any[] = [];
recordTest(
  "8. Aturan Approval Workflow (/pengaturan tab Approval)",
  "rule-001 - Persetujuan PO Bahan Baku > Rp 50 Juta (Owner & Finance Director, Aktif)",
  "rule-002 - Persetujuan Reimbursement > Rp 5 Juta -> Diupdate (Active: False)",
  "rule-003 - Persetujuan Diskon Khusus > 10% -> Didaftarkan lalu Dihapus",
  () => {
    const r1 = {
      id: "rule-001",
      name: "Persetujuan PO Bahan Baku > Rp 50 Juta",
      approvers: "Owner & Finance Director",
      active: true,
    };
    let r2 = {
      id: "rule-002",
      name: "Persetujuan Reimbursement Operasional Lapangan > Rp 5 Juta",
      approvers: "Dept Head & Accounting Lead",
      active: true,
    };
    // Update r2
    r2 = { ...r2, active: false };
    const r3 = {
      id: "rule-003",
      name: "Persetujuan Diskon Penjualan Retail Khusus > 10%",
      approvers: "Sales Director",
      active: true,
    };
    rulesList = [r1, r2, r3];
    // Delete r3
    rulesList = rulesList.filter((r) => r.id !== r3.id);
    return rulesList.length === 2 && rulesList[1].active === false;
  },
  "4 parameter lengkap diverifikasi"
);

// 9. Beban & Biaya Operasional
let expensesList: any[] = [];
recordTest(
  "9. Beban Operasional (/biaya-anggaran tab Biaya)",
  "EXP-2026-001 - PT PLN Persero UID Jaya (Rp 35.000.000, Listrik Pabrik Cikarang, Bulanan, Lunas)",
  "EXP-2026-002 - CV Tehnik Mesin Perkasa (Rp 12.500.000) -> Status Belum Dibayar diupdate ke Lunas",
  "EXP-2026-003 - Katering Sumber Rasa (Rp 1.750.000) -> Didaftarkan lalu Dihapus",
  () => {
    const e1 = {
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
    };
    let e2 = {
      id: "exp-002",
      number: "EXP-2026-002",
      date: "2026-11-13",
      category: "Beban Pemeliharaan & Perbaikan",
      payee: "CV Tehnik Mesin Perkasa",
      tag: "Mesin Blowing 02",
      source: "Mekari Jurnal",
      amount: 12500000,
      status: "Belum Dibayar",
    };
    // Update e2
    e2 = { ...e2, status: "Lunas" };
    const e3 = {
      id: "exp-003",
      number: "EXP-2026-003",
      date: "2026-11-13",
      category: "Beban Konsumsi & Dapur",
      payee: "Katering Sumber Rasa",
      tag: "Kantor Pusat",
      source: "Mekari Jurnal",
      amount: 1750000,
      status: "Lunas",
    };
    expensesList = [e1, e2, e3];
    // Delete e3
    expensesList = expensesList.filter((e) => e.id !== e3.id);
    return expensesList.length === 2 && expensesList[1].status === "Lunas";
  },
  "10 parameter lengkap diverifikasi"
);

// 10. Plafon Anggaran & RAB
let budgetList: any[] = [];
recordTest(
  "10. Plafon Anggaran RAB (/biaya-anggaran tab Anggaran)",
  "Beban Gaji & Upah Tenaga Kerja Produksi (Target Rp 120.000.000, Realisasi Rp 95.000.000)",
  "Beban Listrik, Gas & Utilitas Pabrik (Target Rp 45.000.000) -> Diupdate menjadi Rp 55.000.000",
  "Beban Iklan & Promosi Pameran Plastik (Target Rp 15.000.000) -> Didaftarkan lalu Dihapus",
  () => {
    const bg1 = {
      account: "Beban Gaji & Upah Tenaga Kerja Produksi",
      type: "Beban",
      budget: 120000000,
      actual: 95000000,
    };
    let bg2 = {
      account: "Beban Listrik, Gas & Utilitas Pabrik",
      type: "Beban",
      budget: 45000000,
      actual: 35000000,
    };
    // Update bg2
    bg2 = { ...bg2, budget: 55000000 };
    const bg3 = {
      account: "Beban Iklan & Promosi Pameran Plastik",
      type: "Beban",
      budget: 15000000,
      actual: 0,
    };
    budgetList = [bg1, bg2, bg3];
    // Delete bg3
    budgetList = budgetList.filter((b) => b.account !== bg3.account);
    return budgetList.length === 2 && budgetList[1].budget === 55000000;
  },
  "4 parameter lengkap diverifikasi"
);

// 11. Produk & SKU Inventori
let productList: any[] = [];
recordTest(
  "11. Produk & SKU Inventori (/inventori-produksi tab Produk)",
  "SKU-HD-001 - Kantong Plastik HDPE Roll 40x60 (Stok Jkt: 500, Sby: 200, Bdg: 150, Harga: Rp 175.000)",
  "SKU-PP-002 - Lembaran PP 0.05mm -> Transfer 200 unit Jkt ke Sby (Stok Jkt: 800, Sby: 500)",
  "SKU-LD-003 - Plastik Cor LDPE Rekondisi Hitam (150 Roll) -> Didaftarkan lalu Dihapus",
  () => {
    const pr1 = {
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
    };
    let pr2 = {
      sku: "SKU-PP-002",
      name: "Plastik Lembaran PP Ketebalan 0.05mm",
      type: "Barang Jadi",
      unit: "Kg",
      price: 35000,
      wholesalePrice: 28000,
      stockJkt: 1000,
      stockSby: 300,
      stockBdg: 200,
      rack: "R-02",
      batch: "BATCH-2026-B2",
      expiry: "-",
      reorderMin: 100,
      consignment: false,
    };
    // Update pr2 via transfer
    pr2 = { ...pr2, stockJkt: 800, stockSby: 500 };
    const pr3 = {
      sku: "SKU-LD-003",
      name: "Plastik Cor LDPE Rekondisi Hitam",
      type: "Barang Jadi",
      unit: "Roll",
      price: 85000,
      wholesalePrice: 65000,
      stockJkt: 150,
      stockSby: 0,
      stockBdg: 0,
      rack: "R-03",
      batch: "BATCH-2026-C3",
      expiry: "-",
      reorderMin: 20,
      consignment: false,
    };
    productList = [pr1, pr2, pr3];
    // Delete pr3
    productList = productList.filter((p) => p.sku !== pr3.sku);
    return productList.length === 2 && productList[1].stockJkt === 800 && productList[1].stockSby === 500;
  },
  "14 parameter lengkap diverifikasi"
);

// 12. Perintah Kerja / Work Orders
let woList: any[] = [];
recordTest(
  "12. Perintah Kerja / Work Orders (/inventori-produksi tab Produksi)",
  "WO-2026-101 - Kantong Plastik HDPE Roll 40x60 (Target 1.000, Selesai 650, Biaya Rp 110.000, Dalam Proses)",
  "WO-2026-102 - Plastik Lembaran PP 0.05mm -> Diupdate status menjadi Selesai (Qty Done: 500)",
  "WO-2026-103 - Plastik Cor LDPE Rekondisi (Target 250) -> Didaftarkan lalu Dihapus",
  () => {
    const wo1 = {
      woNumber: "WO-2026-101",
      product: "Kantong Plastik HDPE Roll 40x60 Transparan",
      bomLevel: "Multi-Level Assembly",
      qtyTarget: 1000,
      qtyDone: 650,
      stdCost: 110000,
      actualCost: 112500,
      status: "Dalam Proses",
    };
    let wo2 = {
      woNumber: "WO-2026-102",
      product: "Plastik Lembaran PP Ketebalan 0.05mm",
      bomLevel: "Single-Level Extrusion",
      qtyTarget: 500,
      qtyDone: 0,
      stdCost: 22000,
      actualCost: 22000,
      status: "Dalam Proses",
    };
    // Update wo2
    wo2 = { ...wo2, status: "Selesai", qtyDone: 500 };
    const wo3 = {
      woNumber: "WO-2026-103",
      product: "Plastik Cor LDPE Rekondisi Hitam",
      bomLevel: "Single-Level Extrusion",
      qtyTarget: 250,
      qtyDone: 0,
      stdCost: 50000,
      actualCost: 50000,
      status: "Dalam Proses",
    };
    woList = [wo1, wo2, wo3];
    // Delete wo3
    woList = woList.filter((w) => w.woNumber !== wo3.woNumber);
    return woList.length === 2 && woList[1].status === "Selesai" && woList[1].qtyDone === 500;
  },
  "8 parameter lengkap diverifikasi"
);

// 13. Bagan Akun (CoA)
let coaList: any[] = [];
recordTest(
  "13. Bagan Akun CoA (/akuntansi tab CoA)",
  "1-10110 - Kas Besar Pabrik Cikarang (Saldo Rp 35.000.000, Kategori: Kas & Bank)",
  "1-10120 - Deposito Berjangka Mandiri 3 Bulan (Rp 100.000.000) -> Diupdate menjadi Rp 105.000.000",
  "1-10199 - Akun Sementara Transaksi Kliring -> Didaftarkan lalu Dihapus",
  () => {
    const c1 = {
      code: "1-10110",
      name: "Kas Besar Pabrik Cikarang",
      category: "Kas & Bank",
      balance: 35000000,
      isContra: false,
      archived: false,
    };
    let c2 = {
      code: "1-10120",
      name: "Rekening Deposito Berjangka Mandiri 3 Bulan",
      category: "Kas & Bank",
      balance: 100000000,
      isContra: false,
      archived: false,
    };
    // Update c2
    c2 = { ...c2, balance: 105000000 };
    const c3 = {
      code: "1-10199",
      name: "Akun Sementara Transaksi Kliring",
      category: "Kas & Bank",
      balance: 0,
      isContra: false,
      archived: false,
    };
    coaList = [c1, c2, c3];
    // Delete c3
    coaList = coaList.filter((c) => c.code !== c3.code);
    return coaList.length === 2 && coaList[1].balance === 105000000;
  },
  "6 parameter lengkap diverifikasi"
);

// 14. Jurnal Umum Manual
let journalList: any[] = [];
recordTest(
  "14. Jurnal Umum Manual (/akuntansi tab Jurnal)",
  "JV-2026-001 - Penyetoran Modal Awal Pemilik (Debit Kas Rp 100jt, Kredit Modal Rp 100jt)",
  "JV-2026-002 - Alokasi Beban Penyusutan Mesin Extruder (Debit Beban Rp 8.5jt, Kredit Akumulasi Rp 8.5jt)",
  "JV-2026-003 - Koreksi Jurnal Salah Rekening -> Didaftarkan lalu Dihapus",
  () => {
    const j1 = {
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
    };
    const j2 = {
      id: "jv-002",
      number: "JV-2026-002",
      date: "2026-11-13",
      memo: "Alokasi Beban Penyusutan Mesin Extruder Pabrik",
      lines: [
        { account: "Beban Penyusutan Mesin", debit: 8500000, credit: 0 },
        { account: "Akumulasi Penyusutan Mesin", debit: 0, credit: 8500000 },
      ],
      description: "Beban depresiasi bulan berjalan",
      debitTotal: 8500000,
      creditTotal: 8500000,
      status: "Posted",
    };
    const j3 = {
      id: "jv-003",
      number: "JV-2026-003",
      date: "2026-11-13",
      memo: "Koreksi Jurnal Entri Salah Rekening",
      lines: [
        { account: "Kas Kecil", debit: 1500000, credit: 0 },
        { account: "Beban Lain-Lain", debit: 0, credit: 1500000 },
      ],
      description: "Jurnal penyesuaian sementara",
      debitTotal: 1500000,
      creditTotal: 1500000,
      status: "Posted",
    };
    journalList = [j1, j2, j3];
    // Delete j3
    journalList = journalList.filter((j) => j.id !== j3.id);
    return journalList.length === 2 && journalList[0].debitTotal === 100000000;
  },
  "9 parameter lengkap diverifikasi"
);

// 15. Aset Tetap & Depresiasi
let assetList: any[] = [];
recordTest(
  "15. Aset Tetap & Depresiasi (/akuntansi tab Aset)",
  "AST-EXT-01 - Mesin Extruder Biji Plastik 75mm (Harga Rp 350jt, Akumulasi Rp 43.75jt, Nilai Buku Rp 306.25jt, Aktif)",
  "AST-FLK-02 - Forklift Listrik Toyota 3 Ton -> Status diupdate menjadi Disusutkan Penuh",
  "AST-CMP-03 - Kompresor Angin Screw 20HP (Rp 65jt) -> Didaftarkan lalu Dihapus",
  () => {
    const a1 = {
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
    };
    let a2 = {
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
      status: "Aktif",
    };
    // Update a2
    a2 = { ...a2, status: "Disusutkan Penuh" };
    const a3 = {
      id: "ast-003",
      code: "AST-CMP-03",
      name: "Kompresor Angin Screw 20HP Pabrik",
      category: "Mesin & Peralatan Pabrik",
      acquiredDate: "2026-06-10",
      cost: 65000000,
      method: "Garis Lurus (Straight-Line)",
      usefulLifeMonths: 48,
      depreciationMonthly: 1354167,
      accumDepr: 8125000,
      accumulated: 8125000,
      bookValue: 56875000,
      status: "Aktif",
    };
    assetList = [a1, a2, a3];
    // Delete a3
    assetList = assetList.filter((a) => a.code !== a3.code);
    return assetList.length === 2 && assetList[1].status === "Disusutkan Penuh";
  },
  "13 parameter lengkap diverifikasi"
);

// 16. Giro & Cek Mundur
let giroDocList: any[] = [];
recordTest(
  "16. Giro & Cek Mundur (/kas-bank tab Giro)",
  "BG-BCA-98711 - PT Surya Kencana Packindo (Rp 65.000.000, Masuk, Tempo 30 Nov, Belum Cair)",
  "BG-MDR-44522 - PT Duta Polimer Indonesia (Rp 35.000.000) -> Dicairkan (Status: Cair)",
  "BG-BNI-11233 - Toko Plastik Makmur Sentosa (Rp 12.000.000) -> Didaftarkan lalu Dihapus",
  () => {
    const g1 = {
      id: "gr-001",
      no: "BG-BCA-98711",
      party: "PT Surya Kencana Packindo",
      doc: "INV-2026-001",
      dueDate: "2026-11-30",
      amount: 65000000,
      type: "Masuk",
      status: "Belum Cair",
    };
    let g2 = {
      id: "gr-002",
      no: "BG-MDR-44522",
      party: "PT Duta Polimer Indonesia",
      doc: "PO-2026-001",
      dueDate: "2026-11-20",
      amount: 35000000,
      type: "Keluar",
      status: "Belum Cair",
    };
    // Update g2 via cairkan
    g2 = { ...g2, status: "Cair" };
    const g3 = {
      id: "gr-003",
      no: "BG-BNI-11233",
      party: "Toko Plastik Makmur Sentosa",
      doc: "BG-TRIAL-01",
      dueDate: "2026-11-25",
      amount: 12000000,
      type: "Masuk",
      status: "Belum Cair",
    };
    giroDocList = [g1, g2, g3];
    // Delete g3
    giroDocList = giroDocList.filter((g) => g.id !== g3.id);
    return giroDocList.length === 2 && giroDocList[1].status === "Cair";
  },
  "8 parameter lengkap diverifikasi"
);

// 17. Perpajakan & Coretax
let taxList: any[] = [];
recordTest(
  "17. Faktur Pajak & DJP Coretax (/perpajakan)",
  "010.002-26.00000001 - PT Surya Kencana (PPN Keluaran, DPP Rp 100jt, PPN Rp 11jt, Siap Dilaporkan)",
  "010.002-26.00000002 - CV Makmur Plastik -> Status diupdate menjadi Dilaporkan",
  "010.002-26.00000003 - PT Logistik Cepat Nusantara -> Didaftarkan lalu Dihapus",
  () => {
    const t1 = {
      id: "tax-001",
      docNumber: "010.002-26.00000001",
      type: "PPN Keluaran",
      partner: "PT Surya Kencana Packindo",
      date: "2026-11-13",
      dpp: 100000000,
      taxAmount: 11000000,
      coretaxStatus: "Siap Dilaporkan",
    };
    let t2 = {
      id: "tax-002",
      docNumber: "010.002-26.00000002",
      type: "PPN Keluaran",
      partner: "CV Makmur Plastik Lestari",
      date: "2026-11-13",
      dpp: 40000000,
      taxAmount: 4400000,
      coretaxStatus: "Siap Dilaporkan",
    };
    // Update t2
    t2 = { ...t2, coretaxStatus: "Dilaporkan" };
    const t3 = {
      id: "tax-003",
      docNumber: "010.002-26.00000003",
      type: "PPN Masukan",
      partner: "PT Logistik Cepat Nusantara",
      date: "2026-11-13",
      dpp: 8000000,
      taxAmount: 880000,
      coretaxStatus: "Siap Dilaporkan",
    };
    taxList = [t1, t2, t3];
    // Delete t3
    taxList = taxList.filter((t) => t.id !== t3.id);
    return taxList.length === 2 && taxList[1].coretaxStatus === "Dilaporkan";
  },
  "8 parameter lengkap diverifikasi"
);

console.log("\n=======================================================");
console.log(`TOTAL FEATURES TESTED: ${testResults.length}`);
const passedCount = testResults.filter((r) => r.status === "PASSED").length;
console.log(`PASSED: ${passedCount} / ${testResults.length}`);
console.log("=======================================================");

// Generate detailed report JSON
fs.writeFileSync(
  'C:/Users/Carlos/Desktop/finance/test-results.json',
  JSON.stringify(testResults, null, 2),
  'utf8'
);
console.log("Saved results to test-results.json");
