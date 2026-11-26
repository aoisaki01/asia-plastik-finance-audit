"use client";

import { get, ref, set } from "firebase/database";
import * as XLSX from "xlsx";
import { db } from "@/lib/firebase";
import {
  WORKSPACE_SCOPED_COLLECTIONS,
  type DataWorkspace,
} from "@/components/WorkspaceProvider";
import { clearRtdbCache } from "@/lib/useRtdbState";

export interface StructuredWorkspaceExport {
  metadata: {
    aplikasi: string;
    versi_id: string;
    nama_versi: string;
    deskripsi: string;
    dibuat_pada: string;
    diekspor_pada_wib: string;
    diekspor_oleh: string;
    format_skema: string;
  };
  ringkasan: {
    total_saldo_kas_bank: number;
    total_penjualan: number;
    total_terbayar_penjualan: number;
    total_pembelian: number;
    total_terbayar_pembelian: number;
    total_biaya_operasional: number;
    jumlah_record: Record<string, number>;
  };
  data: {
    rekening_kas_bank: any[];
    faktur_penjualan: any[];
    pembelian_po: any[];
    biaya_operasional: any[];
    mutasi_bank: any[];
    daftar_vendor: any[];
    inventori_produk: any[];
    bagan_akun_coa: any[];
    jurnal_umum: any[];
    aset_tetap: any[];
    giro_cek: any[];
    pajak_coretax: any[];
    pemenuhan_logistik: any[];
    spk_produksi: any[];
    tugas_catatan: any[];
    anggaran: any[];
    katalog_pembelian: any[];
    bom_produksi: any[];
    riwayat_tutup_buku: any[];
    aturan_approval: any[];
    audit_log: any[];
  };
}

function toCleanArray(raw: unknown): any[] {
  if (!raw || typeof raw !== "object") return [];
  if ((raw as any).__empty__) return [];
  if (Array.isArray(raw)) return raw.filter((item) => item !== null && item !== undefined);
  return Object.values(raw).filter((item) => item !== null && item !== undefined);
}

function formatWibNow(): { label: string; dateSlug: string } {
  const now = new Date();
  const wibLabel =
    new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "long",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(now) + " WIB";

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);

  return { label: wibLabel, dateSlug: parts };
}

function makeFileSlug(name: string): string {
  return (
    name
      .trim()
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 40) || "Data_Utama"
  );
}

/**
 * Fetches the entire live Firebase RTDB snapshot for a specific workspace version
 * and normalizes it into a clean, structured schema.
 */
export async function fetchStructuredWorkspaceDatabase(
  workspace: DataWorkspace,
  exportedBy: string
): Promise<StructuredWorkspaceExport> {
  const basePath =
    workspace.id === "default" ? "finance_data" : `workspaces_data/${workspace.id}`;

  const snap = await get(ref(db, basePath));
  const rawRoot: Record<string, unknown> = snap.exists() ? snap.val() || {} : {};

  const rekening_kas_bank = toCleanArray(rawRoot.bank_accounts);
  const faktur_penjualan = toCleanArray(rawRoot.sales_docs);
  const pembelian_po = toCleanArray(rawRoot.purchase_docs);
  const biaya_operasional = toCleanArray(rawRoot.expenses);
  const mutasi_bank = toCleanArray(rawRoot.bank_mutations);
  const daftar_vendor = toCleanArray(rawRoot.vendors);
  const inventori_produk = toCleanArray(rawRoot.products);
  const bagan_akun_coa = toCleanArray(rawRoot.coa_accounts);
  const jurnal_umum = toCleanArray(rawRoot.journal_entries);
  const aset_tetap = toCleanArray(rawRoot.fixed_assets);
  const giro_cek = toCleanArray(rawRoot.giro_docs);
  const pajak_coretax = toCleanArray(rawRoot.tax_records);
  const pemenuhan_logistik = toCleanArray(rawRoot.fulfillments);
  const spk_produksi = toCleanArray(rawRoot.work_orders);
  const tugas_catatan = toCleanArray(rawRoot.personal_notes);
  const anggaran = toCleanArray(rawRoot.budget_rows);
  const katalog_pembelian = toCleanArray(rawRoot.purchase_catalog);
  const bom_produksi = toCleanArray(rawRoot.boms);
  const riwayat_tutup_buku = toCleanArray(rawRoot.closing_history);
  const aturan_approval = toCleanArray(rawRoot.approval_rules);
  const audit_log = toCleanArray(rawRoot.audit_logs);

  const total_saldo_kas_bank = rekening_kas_bank.reduce(
    (s, a) => s + (Number(a.balanceBank) || 0),
    0
  );
  const total_penjualan = faktur_penjualan.reduce((s, d) => s + (Number(d.total) || 0), 0);
  const total_terbayar_penjualan = faktur_penjualan.reduce(
    (s, d) => s + (Number(d.paid) || 0),
    0
  );
  const total_pembelian = pembelian_po.reduce((s, d) => s + (Number(d.total) || 0), 0);
  const total_terbayar_pembelian = pembelian_po.reduce((s, d) => s + (Number(d.paid) || 0), 0);
  const total_biaya_operasional = biaya_operasional.reduce(
    (s, e) => s + (Number(e.amount) || 0),
    0
  );

  const { label: wibLabel } = formatWibNow();

  return {
    metadata: {
      aplikasi: "Asia Plastik — Sistem Finansial & Akuntansi",
      versi_id: workspace.id,
      nama_versi: workspace.name,
      deskripsi: workspace.description || "-",
      dibuat_pada: workspace.createdAt || "-",
      diekspor_pada_wib: wibLabel,
      diekspor_oleh: exportedBy || "Owner",
      format_skema: "1.0",
    },
    ringkasan: {
      total_saldo_kas_bank,
      total_penjualan,
      total_terbayar_penjualan,
      total_pembelian,
      total_terbayar_pembelian,
      total_biaya_operasional,
      jumlah_record: {
        rekening_kas_bank: rekening_kas_bank.length,
        faktur_penjualan: faktur_penjualan.length,
        pembelian_po: pembelian_po.length,
        biaya_operasional: biaya_operasional.length,
        mutasi_bank: mutasi_bank.length,
        daftar_vendor: daftar_vendor.length,
        inventori_produk: inventori_produk.length,
        bagan_akun_coa: bagan_akun_coa.length,
        jurnal_umum: jurnal_umum.length,
        aset_tetap: aset_tetap.length,
        giro_cek: giro_cek.length,
        pajak_coretax: pajak_coretax.length,
        pemenuhan_logistik: pemenuhan_logistik.length,
        spk_produksi: spk_produksi.length,
        tugas_catatan: tugas_catatan.length,
        anggaran: anggaran.length,
        katalog_pembelian: katalog_pembelian.length,
        bom_produksi: bom_produksi.length,
        riwayat_tutup_buku: riwayat_tutup_buku.length,
        aturan_approval: aturan_approval.length,
        audit_log: audit_log.length,
      },
    },
    data: {
      rekening_kas_bank,
      faktur_penjualan,
      pembelian_po,
      biaya_operasional,
      mutasi_bank,
      daftar_vendor,
      inventori_produk,
      bagan_akun_coa,
      jurnal_umum,
      aset_tetap,
      giro_cek,
      pajak_coretax,
      pemenuhan_logistik,
      spk_produksi,
      tugas_catatan,
      anggaran,
      katalog_pembelian,
      bom_produksi,
      riwayat_tutup_buku,
      aturan_approval,
      audit_log,
    },
  };
}

function autoFitColumns(rows: Record<string, any>[]): { wch: number }[] {
  if (!rows || rows.length === 0) return [{ wch: 24 }];
  const keys = Object.keys(rows[0]);
  return keys.map((key) => {
    let maxLen = key.length;
    for (const row of rows.slice(0, 200)) {
      const val = row[key];
      const strLen = val === null || val === undefined ? 0 : String(val).length;
      if (strLen > maxLen) maxLen = strLen;
    }
    return { wch: Math.min(Math.max(maxLen + 3, 12), 48) };
  });
}

function appendStructuredSheet(
  wb: XLSX.WorkBook,
  sheetName: string,
  rows: Record<string, any>[],
  emptyHeaders: string[]
) {
  const safeName = sheetName.slice(0, 31);
  const dataToWrite =
    rows.length > 0
      ? rows
      : [
          emptyHeaders.reduce<Record<string, string>>((acc, h, idx) => {
            acc[h] = idx === 0 ? "(Belum ada data pada versi ini)" : "";
            return acc;
          }, {}),
        ];
  const ws = XLSX.utils.json_to_sheet(dataToWrite);
  ws["!cols"] = autoFitColumns(dataToWrite);
  XLSX.utils.book_append_sheet(wb, ws, safeName);
}

/**
 * Triggers browser download of a structured multi-sheet Excel (.xlsx) workbook
 * for the given workspace version.
 */
export async function downloadWorkspaceAsExcel(
  workspace: DataWorkspace,
  exportedBy: string
): Promise<string> {
  const dbExport = await fetchStructuredWorkspaceDatabase(workspace, exportedBy);
  const wb = XLSX.utils.book_new();

  // 1. Sheet Ringkasan & Metadata Versi
  const summaryRows = [
    { Keterangan: "Aplikasi", Nilai: dbExport.metadata.aplikasi },
    { Keterangan: "Nama Versi", Nilai: dbExport.metadata.nama_versi },
    { Keterangan: "ID Versi", Nilai: dbExport.metadata.versi_id },
    { Keterangan: "Deskripsi", Nilai: dbExport.metadata.deskripsi },
    { Keterangan: "Diekspor Pada (WIB)", Nilai: dbExport.metadata.diekspor_pada_wib },
    { Keterangan: "Diekspor Oleh", Nilai: dbExport.metadata.diekspor_oleh },
    { Keterangan: "", Nilai: "" },
    { Keterangan: "=== RINGKASAN KEUANGAN ===", Nilai: "" },
    { Keterangan: "Total Saldo Kas & Bank (IDR)", Nilai: dbExport.ringkasan.total_saldo_kas_bank },
    { Keterangan: "Total Faktur Penjualan (IDR)", Nilai: dbExport.ringkasan.total_penjualan },
    { Keterangan: "Total Penjualan Terbayar (IDR)", Nilai: dbExport.ringkasan.total_terbayar_penjualan },
    { Keterangan: "Total Pembelian & PO (IDR)", Nilai: dbExport.ringkasan.total_pembelian },
    { Keterangan: "Total Pembelian Terbayar (IDR)", Nilai: dbExport.ringkasan.total_terbayar_pembelian },
    { Keterangan: "Total Biaya Operasional (IDR)", Nilai: dbExport.ringkasan.total_biaya_operasional },
    { Keterangan: "", Nilai: "" },
    { Keterangan: "=== JUMLAH RECORD PER MODUL ===", Nilai: "" },
    ...Object.entries(dbExport.ringkasan.jumlah_record).map(([mod, count]) => ({
      Keterangan: mod.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      Nilai: count,
    })),
  ];
  appendStructuredSheet(wb, "Ringkasan_Versi", summaryRows, ["Keterangan", "Nilai"]);

  // 2. Rekening Kas & Bank
  appendStructuredSheet(
    wb,
    "Rekening_Kas_Bank",
    dbExport.data.rekening_kas_bank.map((a) => ({
      ID: a.id || "",
      Kode: a.code || "",
      Nama_Rekening: a.name || "",
      Bank: a.bankLabel || "",
      Tipe: a.type || "",
      Mata_Uang: a.currency || "IDR",
      Saldo_Bank: Number(a.balanceBank) || 0,
      Saldo_Buku: Number(a.balanceBook) || 0,
      Mode_Sandbox: a.isFictional ? "Ya" : "Tidak",
    })),
    ["ID", "Kode", "Nama_Rekening", "Bank", "Tipe", "Mata_Uang", "Saldo_Bank", "Saldo_Buku"]
  );

  // 3. Faktur Penjualan
  appendStructuredSheet(
    wb,
    "Faktur_Penjualan",
    dbExport.data.faktur_penjualan.map((s) => ({
      Nomor: s.number || "",
      Tipe: s.type || "Faktur Penjualan",
      Pelanggan: s.customer || "",
      Tanggal: s.date || "",
      Jatuh_Tempo: s.dueDate || "",
      Subtotal: Number(s.subtotal) || 0,
      PPN: Number(s.ppn) || 0,
      Total: Number(s.total) || 0,
      Terbayar: Number(s.paid) || 0,
      Sisa_Tagihan: Math.max(0, (Number(s.total) || 0) - (Number(s.paid) || 0)),
      Status: s.status || "",
      Catatan: s.paymentNote || s.tag || "",
    })),
    ["Nomor", "Tipe", "Pelanggan", "Tanggal", "Jatuh_Tempo", "Total", "Terbayar", "Sisa_Tagihan", "Status"]
  );

  // 4. Pembelian & PO
  appendStructuredSheet(
    wb,
    "Pembelian_PO",
    dbExport.data.pembelian_po.map((p) => ({
      Nomor: p.number || "",
      Tipe: p.type || "Purchase Order",
      Vendor: p.vendor || "",
      Tanggal: p.date || "",
      Jatuh_Tempo: p.dueDate || "",
      Gudang: p.warehouse || "",
      Total: Number(p.total) || 0,
      Terbayar: Number(p.paid) || 0,
      Sisa_Utang: Math.max(0, (Number(p.total) || 0) - (Number(p.paid) || 0)),
      Status: p.status || "",
      Deskripsi: p.description || "",
      Catatan_Bayar: p.paymentNote || "",
    })),
    ["Nomor", "Tipe", "Vendor", "Tanggal", "Jatuh_Tempo", "Total", "Terbayar", "Sisa_Utang", "Status"]
  );

  // 5. Biaya Operasional
  appendStructuredSheet(
    wb,
    "Biaya_Operasional",
    dbExport.data.biaya_operasional.map((e) => ({
      Nomor: e.number || e.id || "",
      Tanggal: e.date || "",
      Kategori: e.category || "",
      Penerima: e.payee || "",
      Nominal: Number(e.amount) || 0,
      Status: e.status || "",
      Tag: e.tag || "",
      Catatan: e.note || e.description || "",
    })),
    ["Nomor", "Tanggal", "Kategori", "Penerima", "Nominal", "Status", "Catatan"]
  );

  // 6. Mutasi Bank
  appendStructuredSheet(
    wb,
    "Mutasi_Bank",
    dbExport.data.mutasi_bank.map((m) => ({
      ID: m.id || "",
      Tanggal: m.date || "",
      Arah: m.direction === "CR" ? "Masuk (CR)" : "Keluar (DB)",
      Nominal: Number(m.amount) || 0,
      Deskripsi: m.description || "",
      Status: m.status || "",
      Dokumen_Terkait: m.matchedDoc || "",
    })),
    ["ID", "Tanggal", "Arah", "Nominal", "Deskripsi", "Status", "Dokumen_Terkait"]
  );

  // 7. Daftar Vendor
  appendStructuredSheet(
    wb,
    "Daftar_Vendor",
    dbExport.data.daftar_vendor.map((v) => ({
      Kode: v.code || "",
      Nama_Vendor: v.name || "",
      Kategori: v.category || "",
      Telepon: v.phone || "",
      Email: v.email || "",
      Alamat: v.address || "",
      Termin_Bayar: v.paymentTerm || "",
      Status: v.status || "",
    })),
    ["Kode", "Nama_Vendor", "Kategori", "Telepon", "Email", "Termin_Bayar", "Status"]
  );

  // 8. Inventori & Produk
  appendStructuredSheet(
    wb,
    "Inventori_Produk",
    dbExport.data.inventori_produk.map((p) => ({
      SKU: p.sku || "",
      Nama_Produk: p.name || "",
      Tipe: p.type || "",
      Satuan: p.unit || "",
      Harga_Satuan: Number(p.price) || 0,
      Stok_Jakarta: Number(p.stockJkt) || 0,
      Stok_Surabaya: Number(p.stockSby) || 0,
      Stok_Bandung: Number(p.stockBdg) || 0,
      Total_Stok:
        (Number(p.stockJkt) || 0) + (Number(p.stockSby) || 0) + (Number(p.stockBdg) || 0),
    })),
    ["SKU", "Nama_Produk", "Tipe", "Satuan", "Harga_Satuan", "Total_Stok"]
  );

  // 9. Bagan Akun (COA)
  appendStructuredSheet(
    wb,
    "Bagan_Akun_COA",
    dbExport.data.bagan_akun_coa.map((c) => ({
      Kode_Akun: c.code || "",
      Nama_Akun: c.name || "",
      Kategori: c.category || "",
      Saldo: Number(c.balance) || 0,
    })),
    ["Kode_Akun", "Nama_Akun", "Kategori", "Saldo"]
  );

  // 10. Jurnal Umum
  appendStructuredSheet(
    wb,
    "Jurnal_Umum",
    dbExport.data.jurnal_umum.map((j) => ({
      Nomor: j.number || j.id || "",
      Tanggal: j.date || "",
      Keterangan: j.memo || j.description || "",
      Total_Debit: Number(j.debitTotal) || 0,
      Total_Kredit: Number(j.creditTotal) || 0,
      Jumlah_Baris: Array.isArray(j.lines) ? j.lines.length : 0,
    })),
    ["Nomor", "Tanggal", "Keterangan", "Total_Debit", "Total_Kredit"]
  );

  // 11. Aset Tetap
  appendStructuredSheet(
    wb,
    "Aset_Tetap",
    dbExport.data.aset_tetap.map((a) => ({
      Kode: a.code || a.id || "",
      Nama_Aset: a.name || "",
      Kategori: a.category || "",
      Tanggal_Perolehan: a.purchaseDate || "",
      Nilai_Perolehan: Number(a.cost) || 0,
      Nilai_Buku: Number(a.bookValue) || 0,
      Status: a.status || "",
    })),
    ["Kode", "Nama_Aset", "Kategori", "Nilai_Perolehan", "Nilai_Buku", "Status"]
  );

  // 12. Giro & Cek
  appendStructuredSheet(
    wb,
    "Giro_Cek",
    dbExport.data.giro_cek.map((g) => ({
      Nomor_Giro: g.no || "",
      Tipe: g.type || "",
      Pihak_Terkait: g.party || "",
      Dokumen: g.doc || "",
      Jatuh_Tempo: g.dueDate || "",
      Nominal: Number(g.amount) || 0,
      Status: g.status || "",
    })),
    ["Nomor_Giro", "Tipe", "Pihak_Terkait", "Dokumen", "Jatuh_Tempo", "Nominal", "Status"]
  );

  // 13. Pajak & Coretax
  appendStructuredSheet(
    wb,
    "Pajak_Coretax",
    dbExport.data.pajak_coretax.map((t) => ({
      Nomor_Dokumen: t.docNumber || "",
      Jenis_Pajak: t.type || "",
      Mitra: t.partner || "",
      Tanggal: t.date || "",
      DPP: Number(t.dpp) || 0,
      Nilai_Pajak: Number(t.taxAmount) || 0,
      Status_Coretax: t.coretaxStatus || "",
    })),
    ["Nomor_Dokumen", "Jenis_Pajak", "Mitra", "Tanggal", "DPP", "Nilai_Pajak", "Status_Coretax"]
  );

  // 14. Pemenuhan & Logistik
  appendStructuredSheet(
    wb,
    "Pemenuhan_Logistik",
    dbExport.data.pemenuhan_logistik.map((f) => ({
      Nomor_DO_SJ: f.orderNumber || f.id || "",
      Tipe: f.type || "",
      Rekanan: f.partyName || "",
      Tanggal: f.date || "",
      ETA: f.eta || "",
      Kurir: f.courier || "",
      Gudang: f.warehouse || "",
      Total: Number(f.total) || 0,
      Status: f.status || "",
      Barang: f.itemsDescription || "",
    })),
    ["Nomor_DO_SJ", "Tipe", "Rekanan", "Tanggal", "ETA", "Status"]
  );

  // 15. SPK Produksi
  appendStructuredSheet(
    wb,
    "SPK_Produksi",
    dbExport.data.spk_produksi.map((w) => ({
      Nomor_SPK: w.woNumber || "",
      Produk: w.product || "",
      Target_Qty: Number(w.qtyTarget) || 0,
      Selesai_Qty: Number(w.qtyDone) || 0,
      BOM: w.bomLevel || "",
      Status: w.status || "",
    })),
    ["Nomor_SPK", "Produk", "Target_Qty", "Selesai_Qty", "Status"]
  );

  // 16. Tugas & Catatan
  appendStructuredSheet(
    wb,
    "Tugas_Catatan",
    dbExport.data.tugas_catatan.map((t) => ({
      Judul: t.title || "",
      Tipe: t.type || "",
      Prioritas: t.severity || "",
      PIC: t.assignee || "",
      Jatuh_Tempo: t.dueDate || "",
      Dokumen_Terkait: t.relatedDoc || "",
      Isi_Catatan: t.content || "",
    })),
    ["Judul", "Tipe", "Prioritas", "PIC", "Jatuh_Tempo", "Dokumen_Terkait", "Isi_Catatan"]
  );

  // 17. Audit Log
  appendStructuredSheet(
    wb,
    "Audit_Log",
    dbExport.data.audit_log.map((l) => ({
      Waktu: l.time || "",
      Pengguna: l.user || "",
      Modul: l.module || "",
      Aktivitas: l.action || "",
    })),
    ["Waktu", "Pengguna", "Modul", "Aktivitas"]
  );

  const { dateSlug } = formatWibNow();
  const filename = `AsiaPlastik_DB_${makeFileSlug(workspace.name)}_${dateSlug}.xlsx`;
  XLSX.writeFile(wb, filename);
  return filename;
}

/**
 * Triggers browser download of a cleanly indented, structured JSON backup
 * for the given workspace version.
 */
export async function downloadWorkspaceAsJson(
  workspace: DataWorkspace,
  exportedBy: string
): Promise<string> {
  const dbExport = await fetchStructuredWorkspaceDatabase(workspace, exportedBy);
  const jsonString = JSON.stringify(dbExport, null, 2);
  const blob = new Blob([jsonString], { type: "application/json;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const { dateSlug } = formatWibNow();
  const filename = `AsiaPlastik_DB_${makeFileSlug(workspace.name)}_${dateSlug}.json`;

  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return filename;
}

function sqlStr(val: unknown): string {
  if (val === null || val === undefined || val === "") return "NULL";
  const escaped = String(val)
    .replace(/\\/g, "\\\\")
    .replace(/'/g, "''")
    .replace(/\r?\n/g, " ");
  return `'${escaped}'`;
}

function sqlNum(val: unknown): string {
  const n = Number(val);
  if (!Number.isFinite(n)) return "0";
  return String(n);
}

function sqlBool(val: unknown): string {
  return val ? "TRUE" : "FALSE";
}

function pushInserts(
  lines: string[],
  table: string,
  columns: string[],
  rows: string[][]
) {
  if (rows.length === 0) {
    lines.push(`-- (Belum ada data untuk tabel ${table})`);
    lines.push("");
    return;
  }
  const colList = columns.join(", ");
  for (const vals of rows) {
    lines.push(`INSERT INTO ${table} (${colList}) VALUES (${vals.join(", ")});`);
  }
  lines.push("");
}

/**
 * Generates a clean, relational, well-structured SQL database dump (.sql)
 * with CREATE TABLE definitions, foreign keys, and INSERT statements for a specific workspace version.
 */
export async function downloadWorkspaceAsSql(
  workspace: DataWorkspace,
  exportedBy: string
): Promise<string> {
  const dbExport = await fetchStructuredWorkspaceDatabase(workspace, exportedBy);
  const { dateSlug } = formatWibNow();
  const lines: string[] = [];

  lines.push("-- ============================================================================");
  lines.push("-- ASIA PLASTIK — SISTEM FINANSIAL & AKUNTANSI");
  lines.push("-- Database SQL Dump (Terstruktur & Relasional)");
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push(`-- Nama Versi     : ${dbExport.metadata.nama_versi}`);
  lines.push(`-- ID Versi       : ${dbExport.metadata.versi_id}`);
  lines.push(`-- Deskripsi      : ${dbExport.metadata.deskripsi}`);
  lines.push(`-- Diekspor Pada  : ${dbExport.metadata.diekspor_pada_wib}`);
  lines.push(`-- Diekspor Oleh  : ${dbExport.metadata.diekspor_oleh}`);
  lines.push("-- Kompatibilitas : PostgreSQL / MySQL / SQLite (ANSI SQL)");
  lines.push("-- ============================================================================");
  lines.push("");
  lines.push("BEGIN;");
  lines.push("");

  // 1. Metadata Versi
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("-- 1. METADATA VERSI DATABASE");
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("DROP TABLE IF EXISTS workspace_metadata;");
  lines.push(`CREATE TABLE workspace_metadata (
  versi_id VARCHAR(100) PRIMARY KEY,
  nama_versi VARCHAR(255) NOT NULL,
  deskripsi TEXT,
  dibuat_pada VARCHAR(64),
  diekspor_pada_wib VARCHAR(64),
  diekspor_oleh VARCHAR(255),
  total_saldo_kas_bank NUMERIC(18,2) DEFAULT 0,
  total_penjualan NUMERIC(18,2) DEFAULT 0,
  total_pembelian NUMERIC(18,2) DEFAULT 0,
  total_biaya_operasional NUMERIC(18,2) DEFAULT 0
);`);
  pushInserts(
    lines,
    "workspace_metadata",
    [
      "versi_id",
      "nama_versi",
      "deskripsi",
      "dibuat_pada",
      "diekspor_pada_wib",
      "diekspor_oleh",
      "total_saldo_kas_bank",
      "total_penjualan",
      "total_pembelian",
      "total_biaya_operasional",
    ],
    [
      [
        sqlStr(dbExport.metadata.versi_id),
        sqlStr(dbExport.metadata.nama_versi),
        sqlStr(dbExport.metadata.deskripsi),
        sqlStr(dbExport.metadata.dibuat_pada),
        sqlStr(dbExport.metadata.diekspor_pada_wib),
        sqlStr(dbExport.metadata.diekspor_oleh),
        sqlNum(dbExport.ringkasan.total_saldo_kas_bank),
        sqlNum(dbExport.ringkasan.total_penjualan),
        sqlNum(dbExport.ringkasan.total_pembelian),
        sqlNum(dbExport.ringkasan.total_biaya_operasional),
      ],
    ]
  );

  // 2. Rekening Kas & Bank
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("-- 2. REKENING KAS & BANK");
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("DROP TABLE IF EXISTS bank_accounts;");
  lines.push(`CREATE TABLE bank_accounts (
  id VARCHAR(100) PRIMARY KEY,
  code VARCHAR(64),
  name VARCHAR(255) NOT NULL,
  bank_label VARCHAR(120),
  account_type VARCHAR(64),
  currency VARCHAR(16) DEFAULT 'IDR',
  balance_bank NUMERIC(18,2) DEFAULT 0,
  balance_book NUMERIC(18,2) DEFAULT 0,
  is_fictional BOOLEAN DEFAULT FALSE
);`);
  pushInserts(
    lines,
    "bank_accounts",
    ["id", "code", "name", "bank_label", "account_type", "currency", "balance_bank", "balance_book", "is_fictional"],
    dbExport.data.rekening_kas_bank.map((a, i) => [
      sqlStr(a.id || `acc-${i + 1}`),
      sqlStr(a.code),
      sqlStr(a.name || "Rekening"),
      sqlStr(a.bankLabel),
      sqlStr(a.type),
      sqlStr(a.currency || "IDR"),
      sqlNum(a.balanceBank),
      sqlNum(a.balanceBook),
      sqlBool(a.isFictional),
    ])
  );

  // 3. Daftar Vendor
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("-- 3. DAFTAR VENDOR & PEMASOK");
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("DROP TABLE IF EXISTS vendors;");
  lines.push(`CREATE TABLE vendors (
  id VARCHAR(100) PRIMARY KEY,
  code VARCHAR(64),
  name VARCHAR(255) NOT NULL,
  category VARCHAR(120),
  phone VARCHAR(64),
  email VARCHAR(255),
  address TEXT,
  payment_term VARCHAR(64),
  status VARCHAR(64)
);`);
  pushInserts(
    lines,
    "vendors",
    ["id", "code", "name", "category", "phone", "email", "address", "payment_term", "status"],
    dbExport.data.daftar_vendor.map((v, i) => [
      sqlStr(v.id || `vnd-${i + 1}`),
      sqlStr(v.code),
      sqlStr(v.name || "Vendor"),
      sqlStr(v.category),
      sqlStr(v.phone),
      sqlStr(v.email),
      sqlStr(v.address),
      sqlStr(v.paymentTerm),
      sqlStr(v.status || "Aktif"),
    ])
  );

  // 4. Faktur Penjualan
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("-- 4. FAKTUR PENJUALAN (SALES INVOICES)");
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("DROP TABLE IF EXISTS sales_invoices;");
  lines.push(`CREATE TABLE sales_invoices (
  id VARCHAR(100) PRIMARY KEY,
  invoice_number VARCHAR(100) NOT NULL,
  doc_type VARCHAR(64),
  customer_name VARCHAR(255) NOT NULL,
  issue_date VARCHAR(32),
  due_date VARCHAR(32),
  subtotal NUMERIC(18,2) DEFAULT 0,
  ppn NUMERIC(18,2) DEFAULT 0,
  withholding NUMERIC(18,2) DEFAULT 0,
  total NUMERIC(18,2) DEFAULT 0,
  paid NUMERIC(18,2) DEFAULT 0,
  remaining NUMERIC(18,2) DEFAULT 0,
  status VARCHAR(64),
  payment_method VARCHAR(64),
  payment_note TEXT,
  tag VARCHAR(120)
);`);
  pushInserts(
    lines,
    "sales_invoices",
    [
      "id",
      "invoice_number",
      "doc_type",
      "customer_name",
      "issue_date",
      "due_date",
      "subtotal",
      "ppn",
      "withholding",
      "total",
      "paid",
      "remaining",
      "status",
      "payment_method",
      "payment_note",
      "tag",
    ],
    dbExport.data.faktur_penjualan.map((s, i) => {
      const total = Number(s.total) || 0;
      const paid = Number(s.paid) || 0;
      return [
        sqlStr(s.id || `inv-${i + 1}`),
        sqlStr(s.number || `INV-${i + 1}`),
        sqlStr(s.type || "Faktur Penjualan"),
        sqlStr(s.customer || "Pelanggan"),
        sqlStr(s.date),
        sqlStr(s.dueDate),
        sqlNum(s.subtotal),
        sqlNum(s.ppn),
        sqlNum(s.withholding),
        sqlNum(total),
        sqlNum(paid),
        sqlNum(Math.max(0, total - paid)),
        sqlStr(s.status),
        sqlStr(s.paymentMethod),
        sqlStr(s.paymentNote),
        sqlStr(s.tag),
      ];
    })
  );

  // 5. Pembelian & PO + Rincian Item
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("-- 5. PEMBELIAN & PURCHASE ORDER (+ ITEM RINCIAN)");
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("DROP TABLE IF EXISTS purchase_order_items;");
  lines.push("DROP TABLE IF EXISTS purchase_orders;");
  lines.push(`CREATE TABLE purchase_orders (
  id VARCHAR(100) PRIMARY KEY,
  po_number VARCHAR(100) NOT NULL,
  doc_type VARCHAR(64),
  vendor_name VARCHAR(255) NOT NULL,
  issue_date VARCHAR(32),
  due_date VARCHAR(32),
  warehouse VARCHAR(120),
  total NUMERIC(18,2) DEFAULT 0,
  paid NUMERIC(18,2) DEFAULT 0,
  remaining NUMERIC(18,2) DEFAULT 0,
  status VARCHAR(64),
  description TEXT,
  payment_note TEXT
);`);
  lines.push(`CREATE TABLE purchase_order_items (
  id VARCHAR(120) PRIMARY KEY,
  purchase_order_id VARCHAR(100) NOT NULL,
  po_number VARCHAR(100),
  sku VARCHAR(64),
  item_name VARCHAR(255) NOT NULL,
  category VARCHAR(120),
  qty NUMERIC(14,2) DEFAULT 0,
  unit VARCHAR(32),
  unit_price NUMERIC(18,2) DEFAULT 0,
  line_total NUMERIC(18,2) DEFAULT 0,
  notes TEXT,
  FOREIGN KEY (purchase_order_id) REFERENCES purchase_orders(id)
);`);
  const poItemRows: string[][] = [];
  pushInserts(
    lines,
    "purchase_orders",
    [
      "id",
      "po_number",
      "doc_type",
      "vendor_name",
      "issue_date",
      "due_date",
      "warehouse",
      "total",
      "paid",
      "remaining",
      "status",
      "description",
      "payment_note",
    ],
    dbExport.data.pembelian_po.map((p, i) => {
      const poId = p.id || `po-${i + 1}`;
      const poNum = p.number || `PO-${i + 1}`;
      const total = Number(p.total) || 0;
      const paid = Number(p.paid) || 0;
      if (Array.isArray(p.items)) {
        p.items.forEach((it: any, idx: number) => {
          poItemRows.push([
            sqlStr(`${poId}_item_${idx + 1}`),
            sqlStr(poId),
            sqlStr(poNum),
            sqlStr(it.sku),
            sqlStr(it.name || "Item"),
            sqlStr(it.category),
            sqlNum(it.qty),
            sqlStr(it.unit),
            sqlNum(it.price),
            sqlNum(it.total),
            sqlStr(it.notes),
          ]);
        });
      }
      return [
        sqlStr(poId),
        sqlStr(poNum),
        sqlStr(p.type || "Purchase Order"),
        sqlStr(p.vendor || "Vendor"),
        sqlStr(p.date),
        sqlStr(p.dueDate),
        sqlStr(p.warehouse),
        sqlNum(total),
        sqlNum(paid),
        sqlNum(Math.max(0, total - paid)),
        sqlStr(p.status),
        sqlStr(p.description),
        sqlStr(p.paymentNote),
      ];
    })
  );
  pushInserts(
    lines,
    "purchase_order_items",
    ["id", "purchase_order_id", "po_number", "sku", "item_name", "category", "qty", "unit", "unit_price", "line_total", "notes"],
    poItemRows
  );

  // 6. Biaya Operasional
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("-- 6. BIAYA OPERASIONAL");
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("DROP TABLE IF EXISTS expenses;");
  lines.push(`CREATE TABLE expenses (
  id VARCHAR(100) PRIMARY KEY,
  expense_number VARCHAR(100),
  expense_date VARCHAR(32),
  category VARCHAR(120),
  payee VARCHAR(255),
  amount NUMERIC(18,2) DEFAULT 0,
  status VARCHAR(64),
  tag VARCHAR(120),
  note TEXT
);`);
  pushInserts(
    lines,
    "expenses",
    ["id", "expense_number", "expense_date", "category", "payee", "amount", "status", "tag", "note"],
    dbExport.data.biaya_operasional.map((e, i) => [
      sqlStr(e.id || `exp-${i + 1}`),
      sqlStr(e.number || e.id),
      sqlStr(e.date),
      sqlStr(e.category),
      sqlStr(e.payee),
      sqlNum(e.amount),
      sqlStr(e.status),
      sqlStr(e.tag),
      sqlStr(e.note || e.description),
    ])
  );

  // 7. Mutasi Bank
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("-- 7. MUTASI KAS & BANK");
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("DROP TABLE IF EXISTS bank_mutations;");
  lines.push(`CREATE TABLE bank_mutations (
  id VARCHAR(100) PRIMARY KEY,
  mutation_date VARCHAR(32),
  account_id VARCHAR(100),
  direction VARCHAR(8),
  amount NUMERIC(18,2) DEFAULT 0,
  description TEXT,
  status VARCHAR(64),
  matched_doc VARCHAR(100)
);`);
  pushInserts(
    lines,
    "bank_mutations",
    ["id", "mutation_date", "account_id", "direction", "amount", "description", "status", "matched_doc"],
    dbExport.data.mutasi_bank.map((m, i) => [
      sqlStr(m.id || `mut-${i + 1}`),
      sqlStr(m.date),
      sqlStr(m.accountId),
      sqlStr(m.direction),
      sqlNum(m.amount),
      sqlStr(m.description),
      sqlStr(m.status),
      sqlStr(m.matchedDoc),
    ])
  );

  // 8. Inventori & Produk
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("-- 8. INVENTORI & PRODUK");
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("DROP TABLE IF EXISTS products;");
  lines.push(`CREATE TABLE products (
  id VARCHAR(100) PRIMARY KEY,
  sku VARCHAR(64),
  name VARCHAR(255) NOT NULL,
  product_type VARCHAR(64),
  unit VARCHAR(32),
  price NUMERIC(18,2) DEFAULT 0,
  stock_jkt NUMERIC(14,2) DEFAULT 0,
  stock_sby NUMERIC(14,2) DEFAULT 0,
  stock_bdg NUMERIC(14,2) DEFAULT 0,
  total_stock NUMERIC(14,2) DEFAULT 0
);`);
  pushInserts(
    lines,
    "products",
    ["id", "sku", "name", "product_type", "unit", "price", "stock_jkt", "stock_sby", "stock_bdg", "total_stock"],
    dbExport.data.inventori_produk.map((p, i) => {
      const jkt = Number(p.stockJkt) || 0;
      const sby = Number(p.stockSby) || 0;
      const bdg = Number(p.stockBdg) || 0;
      return [
        sqlStr(p.id || p.sku || `prod-${i + 1}`),
        sqlStr(p.sku),
        sqlStr(p.name || "Produk"),
        sqlStr(p.type),
        sqlStr(p.unit),
        sqlNum(p.price),
        sqlNum(jkt),
        sqlNum(sby),
        sqlNum(bdg),
        sqlNum(jkt + sby + bdg),
      ];
    })
  );

  // 9. Bagan Akun (COA)
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("-- 9. BAGAN AKUN (CHART OF ACCOUNTS)");
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("DROP TABLE IF EXISTS coa_accounts;");
  lines.push(`CREATE TABLE coa_accounts (
  code VARCHAR(64) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  category VARCHAR(120),
  balance NUMERIC(18,2) DEFAULT 0
);`);
  pushInserts(
    lines,
    "coa_accounts",
    ["code", "name", "category", "balance"],
    dbExport.data.bagan_akun_coa.map((c, i) => [
      sqlStr(c.code || `COA-${i + 1}`),
      sqlStr(c.name || "Akun"),
      sqlStr(c.category),
      sqlNum(c.balance),
    ])
  );

  // 10. Jurnal Umum + Baris Jurnal
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("-- 10. JURNAL UMUM & BARIS AYAT JURNAL");
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("DROP TABLE IF EXISTS journal_entry_lines;");
  lines.push("DROP TABLE IF EXISTS journal_entries;");
  lines.push(`CREATE TABLE journal_entries (
  id VARCHAR(100) PRIMARY KEY,
  journal_number VARCHAR(100),
  entry_date VARCHAR(32),
  memo TEXT,
  debit_total NUMERIC(18,2) DEFAULT 0,
  credit_total NUMERIC(18,2) DEFAULT 0
);`);
  lines.push(`CREATE TABLE journal_entry_lines (
  id VARCHAR(120) PRIMARY KEY,
  journal_entry_id VARCHAR(100) NOT NULL,
  account_code VARCHAR(64),
  account_name VARCHAR(255),
  debit NUMERIC(18,2) DEFAULT 0,
  credit NUMERIC(18,2) DEFAULT 0,
  description TEXT,
  FOREIGN KEY (journal_entry_id) REFERENCES journal_entries(id)
);`);
  const jLineRows: string[][] = [];
  pushInserts(
    lines,
    "journal_entries",
    ["id", "journal_number", "entry_date", "memo", "debit_total", "credit_total"],
    dbExport.data.jurnal_umum.map((j, i) => {
      const jId = j.id || `jv-${i + 1}`;
      if (Array.isArray(j.lines)) {
        j.lines.forEach((ln: any, idx: number) => {
          jLineRows.push([
            sqlStr(`${jId}_line_${idx + 1}`),
            sqlStr(jId),
            sqlStr(ln.accountCode || ln.code),
            sqlStr(ln.accountName || ln.account),
            sqlNum(ln.debit),
            sqlNum(ln.credit),
            sqlStr(ln.description || ln.memo),
          ]);
        });
      }
      return [
        sqlStr(jId),
        sqlStr(j.number || jId),
        sqlStr(j.date),
        sqlStr(j.memo || j.description),
        sqlNum(j.debitTotal),
        sqlNum(j.creditTotal),
      ];
    })
  );
  pushInserts(
    lines,
    "journal_entry_lines",
    ["id", "journal_entry_id", "account_code", "account_name", "debit", "credit", "description"],
    jLineRows
  );

  // 11. Aset Tetap
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("-- 11. ASET TETAP");
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("DROP TABLE IF EXISTS fixed_assets;");
  lines.push(`CREATE TABLE fixed_assets (
  id VARCHAR(100) PRIMARY KEY,
  code VARCHAR(64),
  name VARCHAR(255) NOT NULL,
  category VARCHAR(120),
  purchase_date VARCHAR(32),
  cost NUMERIC(18,2) DEFAULT 0,
  book_value NUMERIC(18,2) DEFAULT 0,
  status VARCHAR(64)
);`);
  pushInserts(
    lines,
    "fixed_assets",
    ["id", "code", "name", "category", "purchase_date", "cost", "book_value", "status"],
    dbExport.data.aset_tetap.map((a, i) => [
      sqlStr(a.id || a.code || `ast-${i + 1}`),
      sqlStr(a.code),
      sqlStr(a.name || "Aset"),
      sqlStr(a.category),
      sqlStr(a.purchaseDate),
      sqlNum(a.cost),
      sqlNum(a.bookValue),
      sqlStr(a.status),
    ])
  );

  // 12. Giro & Cek
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("-- 12. GIRO & CEK MUNDUR");
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("DROP TABLE IF EXISTS giro_docs;");
  lines.push(`CREATE TABLE giro_docs (
  id VARCHAR(100) PRIMARY KEY,
  giro_number VARCHAR(100),
  giro_type VARCHAR(64),
  party_name VARCHAR(255),
  related_doc VARCHAR(100),
  due_date VARCHAR(32),
  amount NUMERIC(18,2) DEFAULT 0,
  status VARCHAR(64)
);`);
  pushInserts(
    lines,
    "giro_docs",
    ["id", "giro_number", "giro_type", "party_name", "related_doc", "due_date", "amount", "status"],
    dbExport.data.giro_cek.map((g, i) => [
      sqlStr(g.id || `giro-${i + 1}`),
      sqlStr(g.no),
      sqlStr(g.type),
      sqlStr(g.party),
      sqlStr(g.doc),
      sqlStr(g.dueDate),
      sqlNum(g.amount),
      sqlStr(g.status),
    ])
  );

  // 13. Pajak & Coretax
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("-- 13. PAJAK & CORETAX");
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("DROP TABLE IF EXISTS tax_records;");
  lines.push(`CREATE TABLE tax_records (
  id VARCHAR(100) PRIMARY KEY,
  doc_number VARCHAR(100),
  tax_type VARCHAR(64),
  partner_name VARCHAR(255),
  tax_date VARCHAR(32),
  dpp NUMERIC(18,2) DEFAULT 0,
  tax_amount NUMERIC(18,2) DEFAULT 0,
  coretax_status VARCHAR(64)
);`);
  pushInserts(
    lines,
    "tax_records",
    ["id", "doc_number", "tax_type", "partner_name", "tax_date", "dpp", "tax_amount", "coretax_status"],
    dbExport.data.pajak_coretax.map((t, i) => [
      sqlStr(t.id || `tax-${i + 1}`),
      sqlStr(t.docNumber),
      sqlStr(t.type),
      sqlStr(t.partner),
      sqlStr(t.date),
      sqlNum(t.dpp),
      sqlNum(t.taxAmount),
      sqlStr(t.coretaxStatus),
    ])
  );

  // 14. Pemenuhan & Logistik
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("-- 14. PEMENUHAN & LOGISTIK (SURAT JALAN / DO)");
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("DROP TABLE IF EXISTS fulfillments;");
  lines.push(`CREATE TABLE fulfillments (
  id VARCHAR(100) PRIMARY KEY,
  order_number VARCHAR(100),
  order_type VARCHAR(64),
  party_name VARCHAR(255),
  order_date VARCHAR(32),
  eta VARCHAR(32),
  courier VARCHAR(255),
  warehouse VARCHAR(120),
  total NUMERIC(18,2) DEFAULT 0,
  status VARCHAR(64),
  items_description TEXT
);`);
  pushInserts(
    lines,
    "fulfillments",
    ["id", "order_number", "order_type", "party_name", "order_date", "eta", "courier", "warehouse", "total", "status", "items_description"],
    dbExport.data.pemenuhan_logistik.map((f, i) => [
      sqlStr(f.id || `ful-${i + 1}`),
      sqlStr(f.orderNumber),
      sqlStr(f.type),
      sqlStr(f.partyName),
      sqlStr(f.date),
      sqlStr(f.eta),
      sqlStr(f.courier),
      sqlStr(f.warehouse),
      sqlNum(f.total),
      sqlStr(f.status),
      sqlStr(f.itemsDescription),
    ])
  );

  // 15. SPK Produksi
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("-- 15. SPK PRODUKSI (WORK ORDERS)");
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("DROP TABLE IF EXISTS work_orders;");
  lines.push(`CREATE TABLE work_orders (
  id VARCHAR(100) PRIMARY KEY,
  wo_number VARCHAR(100),
  product_name VARCHAR(255),
  bom_level VARCHAR(64),
  qty_target NUMERIC(14,2) DEFAULT 0,
  qty_done NUMERIC(14,2) DEFAULT 0,
  status VARCHAR(64)
);`);
  pushInserts(
    lines,
    "work_orders",
    ["id", "wo_number", "product_name", "bom_level", "qty_target", "qty_done", "status"],
    dbExport.data.spk_produksi.map((w, i) => [
      sqlStr(w.id || w.woNumber || `wo-${i + 1}`),
      sqlStr(w.woNumber),
      sqlStr(w.product),
      sqlStr(w.bomLevel),
      sqlNum(w.qtyTarget),
      sqlNum(w.qtyDone),
      sqlStr(w.status),
    ])
  );

  // 16. Tugas & Catatan
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("-- 16. TUGAS & CATATAN OPERASIONAL");
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("DROP TABLE IF EXISTS personal_notes;");
  lines.push(`CREATE TABLE personal_notes (
  id VARCHAR(100) PRIMARY KEY,
  title VARCHAR(255),
  note_type VARCHAR(64),
  severity VARCHAR(64),
  assignee VARCHAR(120),
  author VARCHAR(120),
  due_date VARCHAR(32),
  related_doc VARCHAR(100),
  content TEXT
);`);
  pushInserts(
    lines,
    "personal_notes",
    ["id", "title", "note_type", "severity", "assignee", "author", "due_date", "related_doc", "content"],
    dbExport.data.tugas_catatan.map((t, i) => [
      sqlStr(t.id || `note-${i + 1}`),
      sqlStr(t.title),
      sqlStr(t.type),
      sqlStr(t.severity),
      sqlStr(t.assignee),
      sqlStr(t.author),
      sqlStr(t.dueDate),
      sqlStr(t.relatedDoc),
      sqlStr(t.content),
    ])
  );

  // 17. Audit Log
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("-- 17. AUDIT LOG AKTIVITAS");
  lines.push("-- ----------------------------------------------------------------------------");
  lines.push("DROP TABLE IF EXISTS audit_logs;");
  lines.push(`CREATE TABLE audit_logs (
  id INTEGER PRIMARY KEY,
  logged_at VARCHAR(64),
  actor VARCHAR(255),
  module VARCHAR(120),
  action_detail TEXT
);`);
  pushInserts(
    lines,
    "audit_logs",
    ["id", "logged_at", "actor", "module", "action_detail"],
    dbExport.data.audit_log.map((l, i) => [
      sqlNum(i + 1),
      sqlStr(l.time),
      sqlStr(l.user),
      sqlStr(l.module),
      sqlStr(l.action),
    ])
  );

  lines.push("COMMIT;");
  lines.push("");

  const sqlContent = lines.join("\n");
  const blob = new Blob([sqlContent], { type: "application/sql;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const filename = `AsiaPlastik_DB_${makeFileSlug(workspace.name)}_${dateSlug}.sql`;

  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return filename;
}

// ============================================================================
// DATABASE IMPORT (.SQL & .JSON) -> STRUCTURED RTDB COLLECTIONS
// ============================================================================

export interface ParsedDatabaseImport {
  format: "sql" | "json";
  fileName: string;
  suggestedName: string;
  suggestedDescription: string;
  collections: Record<string, any[]>;
  counts: Record<string, number>;
  totalRecords: number;
}

/**
 * Parses a single SQL VALUES(...) list respecting single-quoted strings,
 * escaped quotes (''), backslash escapes, NULL, TRUE/FALSE, and numbers.
 */
function parseSqlValueList(valuesStr: string): any[] {
  const result: any[] = [];
  let i = 0;
  const len = valuesStr.length;

  while (i < len) {
    // Skip leading whitespace
    while (i < len && /\s/.test(valuesStr[i])) i++;
    if (i >= len) break;

    if (valuesStr[i] === "'") {
      // Quoted string
      i++;
      let str = "";
      while (i < len) {
        const ch = valuesStr[i];
        if (ch === "'" && valuesStr[i + 1] === "'") {
          str += "'";
          i += 2;
        } else if (ch === "\\" && i + 1 < len) {
          const next = valuesStr[i + 1];
          if (next === "'" || next === "\\") {
            str += next;
            i += 2;
          } else {
            str += ch;
            i++;
          }
        } else if (ch === "'") {
          i++;
          break;
        } else {
          str += ch;
          i++;
        }
      }
      result.push(str);
      // Advance to next comma
      while (i < len && valuesStr[i] !== ",") i++;
      if (valuesStr[i] === ",") i++;
    } else {
      // Unquoted token (NULL, TRUE, FALSE, number)
      let token = "";
      while (i < len && valuesStr[i] !== ",") {
        token += valuesStr[i];
        i++;
      }
      if (valuesStr[i] === ",") i++;
      const trimmed = token.trim();
      const upper = trimmed.toUpperCase();
      if (upper === "NULL" || trimmed === "") {
        result.push(null);
      } else if (upper === "TRUE") {
        result.push(true);
      } else if (upper === "FALSE") {
        result.push(false);
      } else {
        const num = Number(trimmed);
        result.push(Number.isFinite(num) ? num : trimmed);
      }
    }
  }

  return result;
}

function parseSqlDumpToTables(sqlText: string): Record<string, Record<string, any>[]> {
  const tables: Record<string, Record<string, any>[]> = {};
  const lines = sqlText.split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("--")) continue;

    const match = line.match(
      /^INSERT\s+INTO\s+[`"]?([a-zA-Z0-9_]+)[`"]?\s*\(([^)]+)\)\s*VALUES\s*\((.*)\)\s*;?$/i
    );
    if (!match) continue;

    const tableName = match[1].toLowerCase();
    const cols = match[2]
      .split(",")
      .map((c) => c.trim().replace(/^[`"]|[`"]$/g, "").toLowerCase());
    const vals = parseSqlValueList(match[3]);

    const row: Record<string, any> = {};
    cols.forEach((col, idx) => {
      row[col] = vals[idx] ?? null;
    });

    if (!tables[tableName]) tables[tableName] = [];
    tables[tableName].push(row);
  }

  return tables;
}

function buildCollectionsFromSqlTables(
  tables: Record<string, Record<string, any>[]>
): { collections: Record<string, any[]>; metaName?: string; metaDesc?: string } {
  const meta = tables.workspace_metadata?.[0];

  const poItemsByPoId = new Map<string, any[]>();
  (tables.purchase_order_items || []).forEach((it) => {
    const poId = String(it.purchase_order_id || "");
    if (!poId) return;
    if (!poItemsByPoId.has(poId)) poItemsByPoId.set(poId, []);
    poItemsByPoId.get(poId)!.push({
      id: it.id || `it-${Date.now()}`,
      sku: it.sku || undefined,
      name: it.item_name || "Item",
      category: it.category || undefined,
      qty: Number(it.qty) || 0,
      unit: it.unit || "Unit",
      price: Number(it.unit_price) || 0,
      total: Number(it.line_total) || 0,
      notes: it.notes || undefined,
    });
  });

  const journalLinesByEntryId = new Map<string, any[]>();
  (tables.journal_entry_lines || []).forEach((ln) => {
    const jId = String(ln.journal_entry_id || "");
    if (!jId) return;
    if (!journalLinesByEntryId.has(jId)) journalLinesByEntryId.set(jId, []);
    journalLinesByEntryId.get(jId)!.push({
      accountCode: ln.account_code || "",
      accountName: ln.account_name || "",
      debit: Number(ln.debit) || 0,
      credit: Number(ln.credit) || 0,
      description: ln.description || "",
    });
  });

  const collections: Record<string, any[]> = {
    bank_accounts: (tables.bank_accounts || []).map((a) => ({
      id: a.id || `acc-${Date.now()}`,
      code: a.code || "",
      name: a.name || "Rekening",
      bankLabel: a.bank_label || "",
      type: a.account_type || "Bank",
      currency: a.currency || "IDR",
      balanceBank: Number(a.balance_bank) || 0,
      balanceBook: Number(a.balance_book) || 0,
      isFictional: Boolean(a.is_fictional),
    })),
    vendors: (tables.vendors || []).map((v) => ({
      id: v.id || `vnd-${Date.now()}`,
      code: v.code || "",
      name: v.name || "Vendor",
      category: v.category || "Umum",
      phone: v.phone || "",
      email: v.email || "",
      address: v.address || "",
      paymentTerm: v.payment_term || "Net 30",
      status: v.status || "Aktif",
    })),
    sales_docs: (tables.sales_invoices || []).map((s) => ({
      id: s.id || `inv-${Date.now()}`,
      number: s.invoice_number || "INV",
      type: s.doc_type || "Faktur Penjualan",
      customer: s.customer_name || "Pelanggan",
      date: s.issue_date || "",
      dueDate: s.due_date || "",
      subtotal: Number(s.subtotal) || 0,
      ppn: Number(s.ppn) || 0,
      withholding: Number(s.withholding) || 0,
      total: Number(s.total) || 0,
      paid: Number(s.paid) || 0,
      status: s.status || "Belum Dibayar",
      paymentMethod: s.payment_method || "Transfer Bank",
      paymentNote: s.payment_note || undefined,
      tag: s.tag || undefined,
    })),
    purchase_docs: (tables.purchase_orders || []).map((p) => {
      const poId = String(p.id || `po-${Date.now()}`);
      const items = poItemsByPoId.get(poId);
      return {
        id: poId,
        number: p.po_number || "PO",
        type: p.doc_type || "Purchase Order",
        vendor: p.vendor_name || "Vendor",
        date: p.issue_date || "",
        dueDate: p.due_date || "",
        warehouse: p.warehouse || "Gudang Utama Cikarang",
        total: Number(p.total) || 0,
        paid: Number(p.paid) || 0,
        status: p.status || "Belum Dibayar",
        description: p.description || undefined,
        paymentNote: p.payment_note || undefined,
        ...(items && items.length > 0 ? { items } : {}),
      };
    }),
    expenses: (tables.expenses || []).map((e) => ({
      id: e.id || `exp-${Date.now()}`,
      number: e.expense_number || e.id || "EXP",
      date: e.expense_date || "",
      category: e.category || "Operasional",
      payee: e.payee || "Penerima",
      amount: Number(e.amount) || 0,
      status: e.status || "Lunas",
      tag: e.tag || "",
      note: e.note || "",
    })),
    bank_mutations: (tables.bank_mutations || []).map((m) => ({
      id: m.id || `mut-${Date.now()}`,
      date: m.mutation_date || "",
      accountId: m.account_id || undefined,
      direction: m.direction === "CR" ? "CR" : "DB",
      amount: Number(m.amount) || 0,
      description: m.description || "",
      status: m.status || "Terekonsiliasi",
      matchedDoc: m.matched_doc || undefined,
    })),
    products: (tables.products || []).map((p) => ({
      id: p.id || p.sku || `prod-${Date.now()}`,
      sku: p.sku || "",
      name: p.name || "Produk",
      type: p.product_type || "Bahan Baku",
      unit: p.unit || "Kg",
      price: Number(p.price) || 0,
      stockJkt: Number(p.stock_jkt) || 0,
      stockSby: Number(p.stock_sby) || 0,
      stockBdg: Number(p.stock_bdg) || 0,
    })),
    coa_accounts: (tables.coa_accounts || []).map((c) => ({
      code: c.code || "",
      name: c.name || "Akun",
      category: c.category || "Aset",
      balance: Number(c.balance) || 0,
    })),
    journal_entries: (tables.journal_entries || []).map((j) => {
      const jId = String(j.id || `jv-${Date.now()}`);
      return {
        id: jId,
        number: j.journal_number || jId,
        date: j.entry_date || "",
        memo: j.memo || "",
        debitTotal: Number(j.debit_total) || 0,
        creditTotal: Number(j.credit_total) || 0,
        lines: journalLinesByEntryId.get(jId) || [],
      };
    }),
    fixed_assets: (tables.fixed_assets || []).map((a) => ({
      id: a.id || a.code || `ast-${Date.now()}`,
      code: a.code || "",
      name: a.name || "Aset",
      category: a.category || "Aset Tetap",
      purchaseDate: a.purchase_date || "",
      cost: Number(a.cost) || 0,
      bookValue: Number(a.book_value) || 0,
      status: a.status || "Aktif",
    })),
    giro_docs: (tables.giro_docs || []).map((g) => ({
      id: g.id || `giro-${Date.now()}`,
      no: g.giro_number || "",
      type: g.giro_type || "Giro Masuk",
      party: g.party_name || "",
      doc: g.related_doc || "",
      dueDate: g.due_date || "",
      amount: Number(g.amount) || 0,
      status: g.status || "Pending",
    })),
    tax_records: (tables.tax_records || []).map((t) => ({
      id: t.id || `tax-${Date.now()}`,
      docNumber: t.doc_number || "",
      type: t.tax_type || "PPN",
      partner: t.partner_name || "",
      date: t.tax_date || "",
      dpp: Number(t.dpp) || 0,
      taxAmount: Number(t.tax_amount) || 0,
      coretaxStatus: t.coretax_status || "Draft",
    })),
    fulfillments: (tables.fulfillments || []).map((f) => ({
      id: f.id || `ful-${Date.now()}`,
      orderNumber: f.order_number || "",
      type: f.order_type || "Penjualan",
      partyName: f.party_name || "",
      date: f.order_date || "",
      eta: f.eta || "",
      courier: f.courier || "",
      warehouse: f.warehouse || "",
      total: Number(f.total) || 0,
      status: f.status || "Sedang Diproses",
      itemsDescription: f.items_description || "",
    })),
    work_orders: (tables.work_orders || []).map((w) => ({
      id: w.id || w.wo_number || `wo-${Date.now()}`,
      woNumber: w.wo_number || "",
      product: w.product_name || "",
      bomLevel: w.bom_level || "",
      qtyTarget: Number(w.qty_target) || 0,
      qtyDone: Number(w.qty_done) || 0,
      status: w.status || "Proses",
    })),
    personal_notes: (tables.personal_notes || []).map((t) => ({
      id: t.id || `note-${Date.now()}`,
      title: t.title || "Catatan",
      type: t.note_type || "Catatan",
      severity: t.severity || "Sedang",
      assignee: t.assignee || "Semua",
      author: t.author || "Owner",
      dueDate: t.due_date || "",
      relatedDoc: t.related_doc || "",
      content: t.content || "",
    })),
    audit_logs: (tables.audit_logs || []).map((l) => ({
      time: l.logged_at || "",
      user: l.actor || "System",
      module: l.module || "Sistem",
      action: l.action_detail || "",
    })),
  };

  return {
    collections,
    metaName: meta?.nama_versi ? String(meta.nama_versi) : undefined,
    metaDesc: meta?.deskripsi ? String(meta.deskripsi) : undefined,
  };
}

/**
 * Parses an uploaded .sql or .json database file and returns a preview summary
 * along with normalized RTDB collections ready to be imported.
 */
export async function parseDatabaseImportFile(file: File): Promise<ParsedDatabaseImport> {
  const text = await file.text();
  const lowerName = file.name.toLowerCase();
  const baseName = file.name.replace(/\.(sql|json)$/i, "").replace(/^AsiaPlastik_DB_/i, "").replace(/_\d{4}-\d{2}-\d{2}$/, "").replace(/_/g, " ").trim();

  if (lowerName.endsWith(".sql")) {
    const tables = parseSqlDumpToTables(text);
    const { collections, metaName, metaDesc } = buildCollectionsFromSqlTables(tables);

    const counts: Record<string, number> = {};
    let totalRecords = 0;
    Object.entries(collections).forEach(([k, arr]) => {
      counts[k] = arr.length;
      totalRecords += arr.length;
    });

    return {
      format: "sql",
      fileName: file.name,
      suggestedName: metaName ? `${metaName} (Impor)` : baseName || "Versi Impor SQL",
      suggestedDescription: metaDesc || `Diimpor dari file SQL: ${file.name}`,
      collections,
      counts,
      totalRecords,
    };
  }

  if (lowerName.endsWith(".json")) {
    const parsed = JSON.parse(text);
    const d = parsed?.data || parsed || {};
    const collections: Record<string, any[]> = {
      bank_accounts: toCleanArray(d.rekening_kas_bank ?? d.bank_accounts),
      vendors: toCleanArray(d.daftar_vendor ?? d.vendors),
      sales_docs: toCleanArray(d.faktur_penjualan ?? d.sales_docs),
      purchase_docs: toCleanArray(d.pembelian_po ?? d.purchase_docs),
      expenses: toCleanArray(d.biaya_operasional ?? d.expenses),
      bank_mutations: toCleanArray(d.mutasi_bank ?? d.bank_mutations),
      products: toCleanArray(d.inventori_produk ?? d.products),
      coa_accounts: toCleanArray(d.bagan_akun_coa ?? d.coa_accounts),
      journal_entries: toCleanArray(d.jurnal_umum ?? d.journal_entries),
      fixed_assets: toCleanArray(d.aset_tetap ?? d.fixed_assets),
      giro_docs: toCleanArray(d.giro_cek ?? d.giro_docs),
      tax_records: toCleanArray(d.pajak_coretax ?? d.tax_records),
      fulfillments: toCleanArray(d.pemenuhan_logistik ?? d.fulfillments),
      work_orders: toCleanArray(d.spk_produksi ?? d.work_orders),
      personal_notes: toCleanArray(d.tugas_catatan ?? d.personal_notes),
      budget_rows: toCleanArray(d.anggaran ?? d.budget_rows),
      purchase_catalog: toCleanArray(d.katalog_pembelian ?? d.purchase_catalog),
      boms: toCleanArray(d.bom_produksi ?? d.boms),
      closing_history: toCleanArray(d.riwayat_tutup_buku ?? d.closing_history),
      approval_rules: toCleanArray(d.aturan_approval ?? d.approval_rules),
      audit_logs: toCleanArray(d.audit_log ?? d.audit_logs),
    };

    const counts: Record<string, number> = {};
    let totalRecords = 0;
    Object.entries(collections).forEach(([k, arr]) => {
      counts[k] = arr.length;
      totalRecords += arr.length;
    });

    const metaName = parsed?.metadata?.nama_versi;
    const metaDesc = parsed?.metadata?.deskripsi;

    return {
      format: "json",
      fileName: file.name,
      suggestedName: metaName ? `${metaName} (Impor)` : baseName || "Versi Impor JSON",
      suggestedDescription: metaDesc || `Diimpor dari file JSON: ${file.name}`,
      collections,
      counts,
      totalRecords,
    };
  }

  throw new Error("Format file tidak didukung. Gunakan file .sql atau .json hasil ekspor sistem.");
}

/**
 * Writes parsed database collections into a target workspace in Firebase RTDB.
 */
export async function writeImportedDatabaseToWorkspace(
  workspaceId: string,
  parsed: ParsedDatabaseImport,
  importedBy: string
): Promise<boolean> {
  const basePath =
    workspaceId === "default" ? "finance_data" : `workspaces_data/${workspaceId}`;

  const now = new Date();
  const timeStr = `${now.getDate()} ${now.toLocaleString("id-ID", {
    month: "short",
  })} ${now.getFullYear()} ${now.getHours().toString().padStart(2, "0")}:${now
    .getMinutes()
    .toString()
    .padStart(2, "0")}`;

  const payload: Record<string, any> = {};

  // Ensure every operational collection is cleanly populated or marked empty
  WORKSPACE_SCOPED_COLLECTIONS.forEach((col) => {
    const arr = parsed.collections[col];
    if (Array.isArray(arr) && arr.length > 0) {
      payload[col] = JSON.parse(JSON.stringify(arr));
    } else {
      payload[col] = { __empty__: true };
    }
  });

  const existingLogs = Array.isArray(parsed.collections.audit_logs)
    ? parsed.collections.audit_logs
    : [];
  payload["audit_logs"] = [
    {
      time: timeStr,
      user: importedBy || "Owner",
      action: `IMPOR DATABASE (${parsed.format.toUpperCase()}): ${parsed.totalRecords} record dari "${parsed.fileName}" berhasil dipulihkan`,
      module: "Manajemen Versi",
    },
    ...existingLogs,
  ];

  // Write each collection cleanly to RTDB
  await Promise.all(
    Object.entries(payload).map(([col, val]) => set(ref(db, `${basePath}/${col}`), val))
  );

  // Clear local RTDB cache so all active screens immediately sync the imported data
  clearRtdbCache();
  return true;
}
