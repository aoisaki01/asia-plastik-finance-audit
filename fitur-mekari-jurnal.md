# Daftar Fitur Mekari Jurnal

Mekari Jurnal adalah software akuntansi dan operasional bisnis berbasis cloud (SaaS) yang mengintegrasikan pembukuan, manajemen transaksi, arus kas, perpajakan, inventori, gudang, hingga rantai pasok (Supply Chain Management) dan produksi dalam satu platform.

---

## 1. Akuntansi & Pembukuan Inti
- **Daftar Akun (Chart of Accounts / CoA):** Penyusunan daftar akun otomatis dan terstruktur sesuai standar akuntansi, mendukung pengarsipan akun (*Archive*), reset akun, serta akun kontra (seperti akumulasi penyusutan).
- **Pemetaan Akun (Account Mapping):** Pengaturan akun default untuk piutang, utang, persediaan, ekuitas saldo awal, pembulatan, dan selisih kurs.
- **Pencatatan Jurnal Otomatis & Jurnal Umum Manual:**
  - Setiap transaksi penjualan, pembelian, kas/bank, retur, kredit/debit memo, hingga stok opname otomatis terjurnal ke Jurnal Umum tanpa input ulang.
  - Mendukung input **Jurnal Umum manual** untuk jurnal penyesuaian (*adjustment entry*), transaksi prive pemilik, maupun koreksi saldo (dilengkapi mekanisme pembulatan debit-kredit otomatis).
- **Buku Besar (General Ledger) & Neraca Saldo (Trial Balance):** Rincian pergerakan saldo per akun secara real-time, lengkap dengan saldo awal, mutasi debit-kredit, dan saldo akhir.
- **Saldo Awal & Migrasi Data (Conversion Balance):**
  - Pengaturan saldo awal CoA dengan jurnal *reversal* otomatis agar tanggal konversi pembukuan tetap konsisten.
  - Input rincian **Saldo Awal Piutang**, **Saldo Awal Utang**, **Saldo Awal Aset Tetap** (termasuk akumulasi penyusutan sebelumnya), dan **Stok Awal** (*Average Price*).
- **Tutup Buku (Closing the Book) & Kunci Periode (Period Lock):**
  - **Tutup Buku:** Membuat jurnal penutup (*closing entry*) otomatis untuk memindahkan laba/rugi bersih ke Laba Ditahan, sekaligus mendukung input tarif/nilai **PPh Pasal 29** terutang otomatis pada kertas kerja tutup buku. Tersedia juga fitur **Pembatalan Tutup Buku** jika diperlukan koreksi.
  - **Kunci Periode:** Mengunci transaksi pada rentang waktu tertentu (mingguan, bulanan, triwulanan, semesteran) agar tidak diubah pihak tidak berwenang tanpa harus membuat jurnal penutup.
- **Manajemen Aset Tetap (Fixed Assets):** Pencatatan aset aktif maupun aset tertunda (*pending asset*), foto dan kode aset, umur ekonomis, jadwal perhitungan penyusutan (depresiasi) otomatis (garis lurus, saldo menurun, dll.), hingga pencatatan penjualan atau pelepasan aset (*disposal*) lengkap dengan perhitungan laba/rugi pelepasan.
- **Multi-Mata Uang (Multi-Currency) & Revaluasi Kurs:**
  - Mendukung hingga 25 mata uang asing dengan kurs otomatis maupun kurs kustom.
  - Perhitungan **Revaluasi Bank & Selisih Kurs** otomatis untuk mencatat laba/rugi kurs terealisasi (*Realized Gain/Loss*) maupun belum terealisasi (*Unrealized Gain/Loss*).
- **Impor & Ekspor Massal (Bulk Import/Export):** Impor data massal via Excel/CSV (CoA, Jurnal Umum, Faktur Penjualan/Pembelian dengan pemrosesan latar belakang untuk >50 baris, Produk, Kontak, Aset Tetap, dan Rekening Koran) serta ekspor laporan ke **PDF, Excel (XLSX), dan CSV**.
- **Lampiran Transaksi Digital:** Penyimpanan bukti transaksi/nota secara paperless langsung pada setiap catatan transaksi.

## 2. Kas, Bank, Rekonsiliasi & Pembayaran
- **Manajemen Kas, Bank & Kartu Kredit:** Pemantauan saldo akhir dan mutasi dari akun kas tunai, kas kecil (*petty cash*), rekening bank, hingga akun kartu kredit perusahaan secara real-time.
- **Transaksi Kas/Bank Non-Invoice:** Mendukung pencatatan **Transfer Uang** antar rekening/kas, **Terima Uang**, dan **Kirim Uang** (untuk modal, prive, pendapatan lain-lain, atau biaya di luar faktur).
- **CashLink & Rekonsiliasi Bank Otomatis:** Sinkronisasi mutasi rekening koran dari berbagai bank lokal dengan pencocokan transaksi otomatis berdasarkan nominal, tanggal, dan deskripsi.
- **Peraturan Rekonsiliasi (Bank Rules):** Pembuatan aturan otomatis untuk menjurnal mutasi rekening koran yang berulang (seperti biaya admin bank atau bunga bank).
- **Rekonsiliasi Berbasis AI:** Percepatan pencocokan transaksi kas/bank sekaligus deteksi transaksi anomali atau potensi kecurangan.
- **CashLink Mandiri:** Transfer dana ke sesama rekening Bank Mandiri langsung dari dalam antarmuka Mekari Jurnal tanpa perlu membuka Internet/Mobile Banking terpisah.
- **Pemantauan Arus Kas 30 Hari Mendatang:** Ringkasan otomatis estimasi pemasukan (dari piutang jatuh tempo) dan pengeluaran (dari utang jatuh tempo) untuk 30 hari ke depan.
- **Pembayaran Cek / Giro Mundur:** Pencatatan pembayaran menggunakan cek atau giro dengan tanggal jatuh tempo/pencairan giro.
- **Pembayaran Digital (Mekari Pay):**
  - Terima pembayaran dari pelanggan melalui Virtual Account, Kartu Kredit (Visa/Mastercard), dan QRIS dengan pembaruan status invoice otomatis.
  - Kirim pembayaran ke lebih dari 50 bank di Indonesia (pembayaran langsung, parsial, maupun bulk payment) dengan kontrol persetujuan berlapis.

## 3. Penjualan, Pembelian, Invoice & Utang-Piutang
- **Alur Transaksi End-to-End:**
  - **Penjualan:** Penawaran (*Sales Quote*), Pesanan Penjualan (*Sales Order*), Pengiriman (*Delivery* + Surat Jalan), Faktur Penjualan (*Sales Invoice*), hingga penerimaan pembayaran.
  - **Pembelian:** Permintaan Pembelian (*Purchase Request*), Pesanan Pembelian (*Purchase Order*), Penerimaan Barang, Faktur Pembelian (*Purchase Invoice*), hingga pengiriman pembayaran ke supplier.
- **Kustomisasi, Format & Tipe Invoice:**
  - 11+ pilihan template invoice profesional yang dapat dikirim via Email, WhatsApp, atau tautan pembayaran langsung.
  - Dukungan cetak **Dot Matrix** untuk faktur dan surat jalan.
  - **Proforma Invoice:** Untuk estimasi tagihan dan penagihan uang muka.
  - **Join Invoice:** Menggabungkan beberapa transaksi/pengiriman pelanggan menjadi satu tagihan.
  - **Progress / Termin Invoice:** Penagihan bertahap berdasarkan progres proyek atau kontrak klien.
  - **Daftar Tukar Faktur:** Pelacakan dokumen tukar faktur penagihan dengan pelanggan.
- **Deposit / Uang Muka, Retur, Kredit Memo & Debit Memo:**
  - **Uang Muka (Deposit):** Pencatatan uang muka pada pemesanan penjualan (*Customer Deposit*) maupun pembelian (*Vendor Deposit*).
  - **Retur Penjualan & Pembelian:** Pencatatan pengembalian barang yang otomatis memotong nilai faktur/piutang/utang serta memperbarui stok dan HPP.
  - **Kredit Memo & Debit Memo:** Pengelolaan saldo kredit dari kelebihan bayar atau retur, yang dapat digunakan untuk memotong tagihan lain atau dicairkan kembali (*Refund*).
- **Pengaturan Harga, Diskon, Ongkir & Pemotongan di Transaksi:**
  - Diskon per baris produk maupun diskon total (berdasarkan persentase `%` atau nominal), biaya pengiriman (*shipping fee*), serta opsi pajak inklusif/eksklusif.
  - **Pemotongan Pajak (Withholding):** Input pemotongan PPh langsung pada faktur penjualan/pembelian.
- **Pengelolaan Utang & Piutang (AP/AR):**
  - Status tagihan terperinci (Belum Dibayar, Terbayar Sebagian, Jatuh Tempo, Lunas) dan laporan umur piutang/utang (*Aging Report*).
  - **Credit Limit:** Pembatasan batas kredit pelanggan untuk mencegah piutang menumpuk.
  - **Payment Reminder Otomatis:** Pengingat tagihan otomatis kepada pelanggan.

## 4. Biaya, Pengeluaran, Anggaran (RAB) & Pendanaan
- **Pencatatan Biaya & Pengeluaran:** Pencatatan biaya operasional (lunas langsung atau dicatat sebagai utang/biaya yang belum dibayar), termasuk dukungan multi-mata uang dan pemotongan pajak.
- **Transaksi Berulang (Recurring) & Duplikasi:** Otomatisasi pencatatan serta penjadwalan tagihan/biaya rutin bulanan.
- **Manajemen Anggaran (RAB / Budgeting):**
  - Penyusunan anggaran bulanan hingga **24 periode** untuk akun Pendapatan, Harga Pokok Penjualan (HPP), dan Beban, lengkap dengan fitur duplikasi atau kenaikan nilai/persentase otomatis antar bulan.
  - **Laporan Anggaran Laba Rugi (Budget vs Actual):** Pemantauan realisasi terhadap anggaran beserta selisih (*Variance*) dalam nominal dan persentase, bisa difilter per proyek/departemen menggunakan Tag.
- **Tagging Transaksi (Cost Center / Project Tracking):** Pengelompokan transaksi pendapatan, biaya, dan jurnal berdasarkan proyek, cabang, departemen, atau sales tertentu.
- **Integrasi Mekari Expense:** Sinkronisasi rekapitulasi pengeluaran operasional dan klaim karyawan langsung ke pembukuan.
- **Mekari Capital (Pendanaan Bisnis):** Fasilitas pengajuan pembiayaan modal kerja hingga Rp2 miliar yang terhubung langsung dengan data laporan keuangan (Laba Rugi, Neraca, E-statement) di Mekari Jurnal dengan fleksibilitas pembayaran di akhir tenor.

## 5. Perpajakan & Coretax
- **Kalkulasi Pajak Otomatis:** Perhitungan PPN dan PPh (PPh 21, PPh 23, PPh 4 ayat 2, dll.) otomatis saat pembuatan faktur penjualan, pembelian, maupun pencatatan biaya.
- **Laporan Pajak Instan:** Laporan **Pajak Penjualan** (PPN Masukan dan PPN Keluaran) serta **Pajak Pemotongan** (*Withholding Tax*) untuk mempercepat rekonsiliasi pajak masa.
- **Penjurnalan PPh Pasal 29 saat Tutup Buku:** Otomatisasi pencatatan utang pajak penghasilan tahunan saat proses penutupan buku akhir periode.
- **Integrasi Mekari Klikpajak (PJAP Resmi DJP) & Coretax:**
  - Pembuatan dan pengiriman faktur pajak ke e-Faktur secara otomatis dari transaksi Mekari Jurnal.
  - Dukungan e-Bupot Unifikasi, e-Billing, e-Filing, serta rekonsiliasi pajak otomatis dalam ekosistem terintegrasi.

## 6. Inventaris, Gudang & Supply Chain Management (SCM)
- **Manajemen Produk Lengkap:** Dukungan SKU tunggal, produk varian, paket/bundle, konversi satuan/unit produk, serta fitur **Konsinyasi (Titip Jual)**.
- **Pengaturan Preventif Stok:** Opsi **Tolak Penjualan Jika Kekurangan Kuantitas** untuk mencegah stok minus dan menjaga akurasi nilai HPP/persediaan.
- **Multi-Product Pricing:** Pengaturan harga berbeda berdasarkan tipe pelanggan atau kategori harga, serta pemantauan harga jual rata-rata.
- **Manajemen Multi-Gudang:** Pemantauan stok real-time lintas gudang/cabang, transfer antargudang (*Warehouse Transfer*), *Stock Opname*, *Stock Adjustment*, dan rekalkulasi nilai persediaan.
- **Pengaturan Lokasi Penyimpanan:** Pelacakan posisi barang hingga level *Row, Rack, dan Bin* di setiap gudang.
- **Pelacakan Batch, Serial Number & Expiry Date:** Kontrol stok untuk barang dengan nomor seri unik, batch produksi, atau tanggal kedaluwarsa.
- **Fulfillment Inbound & Outbound:** Pengelolaan penerimaan barang masuk (inbound) dan alur *pick, pack, and ship* (outbound) dengan segregasi stok pesanan secara real-time.
- **Notifikasi Reorder:** Peringatan otomatis saat stok menipis atau mencapai batas minimum.
- **Landed Cost:** Alokasi otomatis biaya tambahan (ongkos kirim, bea masuk, handling) ke dalam nilai pokok persediaan.

## 7. Produksi & Manufaktur
- **Bill of Materials (BOM) & Multi-Level BOM:** Dokumentasi struktur bahan baku dan komponen bertingkat untuk produk jadi.
- **Work Order (Perintah Kerja):** Perencanaan dan pemantauan proses produksi, termasuk proses perakitan (*Assembly*) dan pembongkaran (*Disassembly*).
- **Pelacakan Biaya Produksi:** Pelacakan nilai bahan baku, barang dalam proses (*Work in Progress / WIP*), hingga barang jadi beserta perhitungan Harga Pokok Produksi (COGM) otomatis.
- **Standard Costing & Analisis Selisih:** Evaluasi perbandingan biaya produksi standar dengan biaya aktual (*Variance Analysis*).

## 8. Laporan Keuangan, Rasio & Analisa Berbasis AI
Mekari Jurnal menyediakan **80+ laporan real-time** (terbagi ke dalam 55+ laporan keuangan, 20+ laporan manajemen, dan 25+ laporan operasional) yang terstruktur dalam 9 kategori tab laporan:
1. **Tab Sekilas Bisnis:**
   - **Neraca** (mendukung perbandingan hingga 11 periode mingguan/bulanan/triwulanan atau 3 periode tahunan).
   - **Laporan Laba Rugi** (mendukung perbandingan hingga 11 periode dan **Custom Template Laba Rugi** untuk mengatur ulang kategori serta perhitungan sub-akun sesuai kebutuhan manajemen).
   - **Laporan Arus Kas:** Tersedia dalam 2 metode standar akuntansi, yaitu **Metode Langsung (Direct Method)** dan **Metode Tidak Langsung (Indirect Method)**, terbagi atas Aktivitas Operasi, Investasi, dan Pendanaan.
   - **Laporan Perubahan Modal (Ekuitas):** Melacak mutasi modal awal, penambahan modal, prive, dan laba ditahan.
   - **Buku Besar**, **Jurnal**, dan **Neraca Saldo**.
   - **Manajemen Anggaran** & **Anggaran Laba Rugi**.
   - **Ringkasan Bisnis & Rasio Keuangan:** Menyajikan wawasan rasio finansial otomatis meliputi **Gross Profit Margin**, **Operating Profit Margin**, **Net Profit Margin**, **Current Ratio**, **Debt to Equity Ratio (DER)**, **Return on Assets (ROA)**, **Return on Equity (ROE)**, **Average Debtors Days** (lama konversi piutang), dan **Average Creditors Days** (lama konversi utang).
2. **Tab Penjualan:** Daftar Penjualan, Piutang Pelanggan, Usia Piutang, Pengiriman Penjualan, Penjualan per Pelanggan, Penjualan per Produk, Penyelesaian Pemesanan, **Profitabilitas Produk**, Daftar Tukar Faktur, dan Daftar Proforma Invoice.
3. **Tab Pembelian:** Daftar Pembelian, Utang Supplier, Usia Hutang, Detail & Daftar Pengeluaran, Pengiriman Pembelian, Pembelian per Supplier, Pembelian per Produk, dan Penyelesaian Pesanan Pembelian.
4. **Tab Produk:** Ringkasan Persediaan, Nilai Persediaan, Detail Persediaan, Kuantitas Stok Gudang, Nilai Stok Gudang, dan Pergerakan Barang Gudang.
5. **Tab Aset:** Ringkasan Aset Tetap, Detail Aset Tetap (beserta nilai buku & akumulasi penyusutan), serta Laporan Penjualan atau Pelepasan Aset.
6. **Tab Pertukaran Kurs (Valas):** Ringkasan Bank Valas, Devisa Laba/Rugi, Laba/Rugi Mata Uang Belum Terealisasi (*Unrealized*), dan Laba/Rugi Mata Uang Terealisasi (*Realized*).
7. **Tab Bank:** Laporan Rekonsiliasi dan Mutasi Rekening.
8. **Tab Pajak:** Laporan Pajak Pemotongan dan Laporan Pajak Penjualan.
9. **Tab Produksi:** Pemisahan Produksi, Penyusunan Produksi, dan Harga Pokok Produksi (COGM).

**Fitur Analitik & AI Tambahan:**
- **Laporan Konsolidasi Multientitas:** Menggabungkan laporan keuangan dari berbagai cabang, unit usaha, atau entitas anak perusahaan dalam satu tampilan.
- **Email Kinerja Bulanan Perusahaan:** Pengiriman otomatis laporan eksekutif setiap tanggal 1 atau 10 ke email pemilik usaha (berisi total penjualan, cash balance, analisis rasio profitabilitas 3 bulan terakhir, dan perbandingan Month-over-Month).
- **Custom Report & Custom Analytic Dashboard:** Pembuatan format laporan kustom serta dasbor analitik interaktif (hingga 15 widget per dasbor dengan filter kriteria spesifik).
- **Airene (AI Accounting Assistant):**
  - **Report Summary:** Ringkasan poin-poin penting dari laporan Laba Rugi dan Arus Kas secara instan (dapat dibagikan via Email atau WhatsApp).
  - **Profit & Loss Analyzer:** Mengidentifikasi pola margin, tren, dan anomali keuangan.
  - **Business Trends Insight:** Rekomendasi berbasis data untuk efisiensi biaya dan peluang pertumbuhan.

## 9. Kontrol Akses, Kolaborasi & Keamanan
- **Custom Roles & Predefined Roles:** Pengaturan hak akses granular hingga level menu dan aksi (Create, Read, Update, Delete / CRUD) per peran karyawan, termasuk peran khusus seperti **Restricted Banker** (dapat mencatat transaksi bank tanpa melihat saldo akhir bank).
- **Approval Workflow Berlapis:** Alur persetujuan transaksi (penjualan, pembelian, biaya, dan pembayaran supplier) untuk mencegah fraud.
- **Manajemen Akses & Audit Log:** Pembatasan waktu akses user, aktivasi/deaktivasi akun, kolom komentar transaksi antar tim, serta pencatatan riwayat aktivitas digital (*Audit Trail*).
- **Keamanan Data Standar Enterprise:**
  - Sertifikasi keamanan informasi **ISO 27001** dan manajemen mutu **ISO 9001:2015**.
  - Enkripsi data **AES-256** dan komunikasi **SSL 2048-bit**.
  - Backup data otomatis di cloud dan terdaftar resmi di Komdigi.

## 10. Integrasi, Ekosistem & Platform
- **Aplikasi Web & Mobile:** Dapat diakses melalui browser serta aplikasi mobile resmi untuk **Android** dan **iOS** (pantau laporan, approve transaksi, cek stok, buat invoice dari smartphone).
- **Open API & Event Webhook:** Mendukung integrasi kustom dengan ERP internal atau aplikasi pihak ketiga.
- **Integrasi 70+ Aplikasi Bisnis:**
  - **POS & Omnichannel/Marketplace:** Sinkronisasi otomatis penjualan kasir dan toko online (termasuk Mekari POS, Mekari Desty, dan berbagai platform e-commerce).
  - **Perbankan & Pembayaran:** Koneksi bank untuk CashLink dan Mekari Pay.
- **Ekosistem Terpadu Mekari:**
  - **Mekari Klikpajak** (perpajakan online & Coretax)
  - **Mekari Pay** (pembayaran masuk & keluar)
  - **Mekari Expense** (manajemen pengeluaran operasional)
  - **Mekari Capital** (akses pendanaan bisnis)
  - **Mekari POS** (aplikasi kasir)
  - **Mekari Desty** (manajemen omnichannel & marketplace)
  - **Mekari Talenta** (integrasi HR & payroll)
  - **Mekari Sign** (tanda tangan elektronik)

---

## Ringkasan Ketersediaan Fitur per Paket
- **Essentials:** Akuntansi inti & AI dasar, invoice kustom & proforma, manajemen produk (bundle, varian, konversi), multigudang & transfer gudang, custom role & approval workflow.
- **Plus:** Semua fitur Essentials + automasi laba rugi bulanan, BOM & Work Order, progress invoice/tagihan bertahap, multi-product pricing, transaksi multi-mata uang.
- **Jurnal 360:** Semua fitur Plus + produksi assembly/disassembly, multilevel BOM, landed cost, batch & serial number, manajemen fulfillment penuh, serta custom dashboard & custom report.
