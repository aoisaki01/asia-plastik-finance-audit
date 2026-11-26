# Asia Plastik Finance & ERP Ledger

Sistem Informasi Manajemen Finansial, Akuntansi, dan Operasional Pabrik Manufaktur Plastik Terintegrasi berbasis Next.js 15, TypeScript, Tailwind CSS, dan Firebase Realtime Database dengan AI Model Context Protocol (MCP) Gateway.

---

## Ringkasan Proyek

**Asia Plastik Finance & ERP Ledger** dirancang khusus untuk memenuhi kebutuhan tata kelola keuangan pabrik manufaktur kantong dan rol plastik. Sistem ini mencakup siklus hulu-ke-hilir: dari pengadaan bahan baku resin biji plastik, manajemen multi-gudang, perintah kerja produksi (Work Order), penjualan & penagihan faktur, arus kas, rekonsiliasi bank, perpajakan e-Faktur/Coretax, hingga tutup buku dan pelaporan keuangan standar SAK/IFRS.

Dilengkapi juga dengan **Gateway Model Context Protocol (MCP)** yang memungkinkan asisten AI coding (seperti Claude Desktop, Cursor, dan Antigravity) berinteraksi langsung membaca kas, inventori, dan mencatat transaksi secara aman.

---

## Fitur Utama & Modul Sistem

### 1. Dashboard & Ringkasan Eksekutif
* Indikator kinerja utama (KPI) finansial riil: Total Saldo Kas/Bank, Piutang Belum Tertagih, Utang Usaha Jatuh Tempo, dan Laba Bersih Berjalan.
* Grafik tren arus kas masuk vs keluar.
* Pemberitahuan cepat atas tagihan macet atau stok gudang yang menipis.

### 2. Kas & Bank
* Manajemen rekening operasional bank (BCA, Mandiri, BNI, BRI, dll) dan kas kecil (*petty cash*).
* Dukungan **Mode Rekening & Kartu Virtual Sandbox (Fiktif)** untuk simulasi transaksi dan pengujian internal pabrik tanpa risiko finansial riil.
* Riwayat mutasi debit/kredit, saldo live format Rupiah, dan audit log perubahan saldo.

### 3. Rekonsiliasi Bank
* Pencocokan transaksi mutasi internal sistem dengan catatan rekening koran bank.
* Filter status transaksi (*Reconciled*, *Unreconciled*, *Pending Match*).
* Rekomendasi pencocokan otomatis berdasarkan nominal dan tanggal nota.

### 4. Penjualan & Faktur Piutang (Sales & AR)
* Penerbitan faktur penjualan (*Sales Invoice*) bernomor urut otomatis.
* Termin pembayaran fleksibel: Tunai, Net 14, Net 30, dan Net 60 hari.
* Pelunasan pembayaran bertahap atau langsung lunas dengan integrasi mutasi kas masuk.
* Status dokumen: Draft, Menunggu Persetujuan, Disetujui, Lunas, atau Jatuh Tempo.

### 5. Pembelian, Tagihan Vendor & Katalog Barang (Purchasing & AP)
* Penerbitan Purchase Order (PO) bahan baku resin (HDPE, LDPE, PP, LLDPE, Pigmen).
* **Dedicated Tab Master Vendor (Full CUD)**: Tambah, edit, dan kelola profil supplier, kontak, alamat, serta plafon kredit tempo.
* **Master Katalog Barang Pengadaan**: Simpan spesifikasi dan harga standar barang yang sering dibeli untuk seleksi cepat saat pembuatan PO.
* Multi-Item Breakdown: Pembelian dapat mencakup lebih dari satu jenis barang dalam satu dokumen PO dengan kalkulasi PPN otomatis.

### 6. Biaya & Anggaran Operasional
* Pencatatan pengeluaran operasional (listrik pabrik, BBM armada pengiriman, perawatan mesin extruder, dll).
* Pengajuan dan persetujuan reimbursement staf lapangan.
* Monitoring realisasi biaya terhadap pagu anggaran bulanan per departemen.

### 7. Inventori, Multi-Gudang & Produksi
* **Katalog Produk & Harga**: Kelola SKU barang jadi dan bahan baku, harga jual satuan, dan harga pokok penjualan (HPP).
* **Multi-Gudang (Jakarta, Surabaya, Bandung)**: Alokasi stok persediaan lintas gudang dengan fitur **Transfer Antargudang**.
* **Edit Stok Gudang (Stock Opname Fisik)**: Fasilitas penyesuaian kuantitas fisik persediaan per gudang dengan rekam selisih/delta dan alasan penyesuaian otomatis ke Audit Log.
* **Perintah Kerja (Work Orders - WO)**: Penjadwalan perakitan produksi produk jadi, pelacakan target kuantitas vs kuantitas selesai, dan kalkulasi biaya standar.

### 8. Akuntansi, Jurnal Umum & Tutup Buku
* **Bagan Akun Standar (Chart of Accounts - CoA)**: Aset lancar, aset tetap, liabilitas, ekuitas, pendapatan operasional, dan beban pokok produksi.
* **Jurnal Umum (General Journal)**: Entri transaksi berpasangan (double-entry debit/kredit seimbang).
* **Fitur Tutup Buku Periodik**: Mengunci transaksi pada bulan/tahun buku lampau untuk mencegah manipulasi data pasca-audit akuntan publik.

### 9. Perpajakan & Skema Coretax
* Rekapitulasi Pajak Pertambahan Nilai (PPN) Masukan dan PPN Keluaran tarif 11%.
* Rekap PPh Pasal 21 (karyawan), PPh Pasal 23 (jasa mesin/sewa), dan PPh Final UMKM.
* Penomoran e-Faktur Pajak dan format kesiapan sinkronisasi Coretax DJP.

### 10. Laporan Keuangan
* **Laporan Laba Rugi (Profit & Loss)**
* **Neraca Keuangan (Balance Sheet)**
* **Laporan Arus Kas (Cash Flow Statement)**
* **Laporan Perubahan Ekuitas (Statement of Changes in Equity)**
* Ekspor laporan keuangan ke format CSV/Excel.

### 11. Tata Kelola Hak Akses & Approval Center
* Segregation of Duties (Pemisahan Tugas):
  * **Owner**: Hak akses absolut, persetujuan transaksi bernilai tinggi, undang pengguna baru, dan reset database.
  * **Finance Manager**: Hak approval dokumen operasional, verifikasi jurnal, dan manajemen bank.
  * **Accounting Staff / Staff Gudang / Restricted Banker**: Hak CUD operasional tanpa wewenang approval sepihak.
* **Pusat Persetujuan (Approval Center)**: Antrean verifikasi terpusat untuk dokumen bernilai di atas ambang batas kebijakan.

### 12. Jejak Digital Audit (Audit Trail Firebase)
* Setiap pembuatan data baru, edit saldo, transfer kas, stock opname fisik, approval, hingga perubahan peran pengguna terekam otomatis dengan timestamp real-time, user ID, dan modul terkait.

### 13. Builder Custom Popup Page Load
* Konfigurasi pesan popup pengingat SOP, alert kepatuhan, atau pengumuman saat membuka halaman tertentu.
* Fitur pengurutan tayang **Drag & Drop** (multi-popup berurutan).
* 5 Pilihan tone ikon: *Peringatan (Warning)*, *Bahaya/Urgent*, *Informasi*, *Sukses*, dan *Pengumuman*.

### 14. Integrasi AI Agent Gateway (Model Context Protocol / MCP)
* Endpoint REST API & JSON-RPC: `/api/mcp`
* Mendukung koneksi autonomous coding agent (Claude Code, Claude Desktop, Cursor, Antigravity) menggunakan 8 fungsi MCP:
  1. `get_financial_summary`: Ringkasan posisi kas, piutang, dan utang.
  2. `list_bank_accounts`: Saldo rekening operasional & kartu virtual.
  3. `list_sales_invoices`: Daftar faktur penjualan dan status tempo.
  4. `list_purchase_orders`: Daftar PO bahan baku dan status pembayaran.
  5. `list_expenses`: Rekap entri biaya operasional pabrik.
  6. `get_inventory_stock`: Kuantitas fisik stok bahan baku & produk jadi di multi-gudang.
  7. `record_transaction`: Pencatatan mutasi transaksi finansial baru secara terprogram.
  8. `get_audit_trail`: Riwayat log audit aktivitas sistem.

---

## Tech Stack

* **Framework**: Next.js 15 (App Router, React 19)
* **Bahasa**: TypeScript 5
* **Styling**: Tailwind CSS v4, Lucide React Icons
* **Database & Auth**: Firebase Realtime Database (RTDB) & Firebase Authentication (Google Auth + Email Password)
* **Standard Protocol**: Model Context Protocol (MCP - JSON-RPC 2.0)

---

## Panduan Instalasi Lokal

### 1. Klon Repositori
```bash
git clone <REPOSITORY_URL>
cd finance
```

### 2. Instal Dependensi
```bash
npm install
```

### 3. Konfigurasi Environment Variables (`.env.local`)
Salin file `.env.example` menjadi `.env.local` dan isi dengan kredensial proyek Anda:
```bash
cp .env.example .env.local
```
```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key_here
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_DATABASE_URL=https://your_project-default-rtdb.asia-southeast1.firebasedatabase.app
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_firebase_app_id
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=your_measurement_id
SYSTEM_API_KEY=your_system_api_key_here
```

### 4. Jalankan Development Server
```bash
npm run dev
```
Aplikasi akan aktif di `http://localhost:3000` (atau `http://localhost:3001`).

### 5. Build Produksi
```bash
npm run build
npm run start
```

---

## Lisensi & Hak Cipta
Hak cipta © 2026 Asia Plastik Finance. Dilindungi Undang-Undang.
