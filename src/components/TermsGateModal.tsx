"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { onValue, ref, set } from "firebase/database";
import {
  ShieldCheck,
  LogOut,
  FileText,
  Loader2,
  Clock,
  PauseCircle,
} from "lucide-react";
import { db } from "@/lib/firebase";
import { useAuth } from "@/components/AuthProvider";
import { encodeEmailKey } from "@/lib/auth-policy";
import { logUserActivity } from "@/lib/activity-logger";

export const CURRENT_TERMS_VERSION = "v2.0-2026";
const REQUIRED_READ_SECONDS = 5 * 60; // 5 menit

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export interface TermsAgreementRecord {
  email: string;
  name: string;
  role: string;
  agreed: boolean;
  agreedAt: string;
  agreedAtWib: string;
  termsVersion: string;
}

function formatWibNow(): string {
  return (
    new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(new Date()) + " WIB"
  );
}

export function TermsGateModal() {
  const { user, authorizedRecord, logout } = useAuth();
  const [checking, setChecking] = useState(true);
  const [hasAgreed, setHasAgreed] = useState(true);
  const [scrolledToBottom, setScrolledToBottom] = useState(false);
  const [checked, setChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(REQUIRED_READ_SECONDS);
  const [isWindowActive, setIsWindowActive] = useState(true);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const email = authorizedRecord?.email || user?.email || "";
  const emailKey = encodeEmailKey(email);
  const isModalVisible =
    typeof document !== "undefined" &&
    !checking &&
    !hasAgreed &&
    Boolean(user) &&
    Boolean(authorizedRecord?.active);

  // Reset timer saat akun berubah
  useEffect(() => {
    setRemainingSeconds(REQUIRED_READ_SECONDS);
    setScrolledToBottom(false);
    setChecked(false);
  }, [emailKey]);

  // Deteksi pindah tab (visibilitychange) atau Alt+Tab / klik jendela lain (blur/focus)
  useEffect(() => {
    if (!isModalVisible) return;

    const syncActiveState = () => {
      const visible = document.visibilityState === "visible";
      const focused = typeof document.hasFocus === "function" ? document.hasFocus() : true;
      setIsWindowActive(visible && focused);
    };

    const handleBlur = () => setIsWindowActive(false);
    const handleFocus = () => {
      if (document.visibilityState === "visible") {
        setIsWindowActive(true);
      }
    };

    syncActiveState();
    document.addEventListener("visibilitychange", syncActiveState);
    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", handleFocus);

    return () => {
      document.removeEventListener("visibilitychange", syncActiveState);
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", handleFocus);
    };
  }, [isModalVisible]);

  // Hitung mundur 5 menit hanya ketika tab & jendela aktif
  useEffect(() => {
    if (!isModalVisible || !isWindowActive || remainingSeconds <= 0) return;

    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible" || !document.hasFocus()) {
        setIsWindowActive(false);
        return;
      }
      setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isModalVisible, isWindowActive, remainingSeconds]);

  useEffect(() => {
    if (!user || !authorizedRecord?.active || !emailKey) {
      setChecking(false);
      setHasAgreed(true);
      return;
    }

    setChecking(true);
    const agreementRef = ref(db, `system_terms_agreements/${emailKey}`);
    const unsub = onValue(
      agreementRef,
      (snap) => {
        if (snap.exists()) {
          const val = snap.val() as TermsAgreementRecord;
          const valid =
            Boolean(val?.agreed) && val?.termsVersion === CURRENT_TERMS_VERSION;
          setHasAgreed(valid);
        } else {
          setHasAgreed(false);
        }
        setChecking(false);
      },
      () => {
        setHasAgreed(false);
        setChecking(false);
      }
    );

    return () => unsub();
  }, [user, authorizedRecord?.active, emailKey]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const reached = el.scrollTop + el.clientHeight >= el.scrollHeight - 20;
    if (reached && !scrolledToBottom) {
      setScrolledToBottom(true);
    }
  };

  const handleAgreeSubmit = async () => {
    if (!scrolledToBottom || !checked || remainingSeconds > 0 || submitting || !emailKey) return;
    setSubmitting(true);
    const now = new Date();
    const record: TermsAgreementRecord = {
      email,
      name: authorizedRecord?.name || user?.displayName || email,
      role: authorizedRecord?.role || "Unknown",
      agreed: true,
      agreedAt: now.toISOString(),
      agreedAtWib: formatWibNow(),
      termsVersion: CURRENT_TERMS_VERSION,
    };

    try {
      await set(ref(db, `system_terms_agreements/${emailKey}`), record);
      logUserActivity({
        userName: record.name,
        userEmail: record.email,
        userRole: record.role,
        actionType: "AUTH",
        module: "Terms & Regulations",
        workspaceId: "default",
        workspaceName: "Sistem",
        description: `Menyetujui Ketentuan dan Peraturan Penggunaan Sistem (${CURRENT_TERMS_VERSION})`,
        target: CURRENT_TERMS_VERSION,
      });
      setHasAgreed(true);
    } catch (err) {
      console.error("Failed to save terms agreement:", err);
    } finally {
      setSubmitting(false);
    }
  };

  if (typeof document === "undefined" || checking || hasAgreed || !user || !authorizedRecord?.active) {
    return null;
  }

  return createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-[#0C4F7A] text-white flex items-center justify-center shrink-0">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold text-slate-900">
                  Ketentuan dan Peraturan Penggunaan Sistem
                </h2>
                <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-mono font-semibold text-slate-700">
                  {CURRENT_TERMS_VERSION}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Asia Plastik. Peraturan resmi penggunaan sistem keuangan dan operasional.
              </p>
            </div>
          </div>

          {remainingSeconds > 0 && (
            <div
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-mono font-semibold tabular-nums ${
                isWindowActive
                  ? "border-slate-200 bg-white text-slate-700"
                  : "border-amber-200 bg-amber-50 text-amber-700"
              }`}
              title={
                isWindowActive
                  ? "Waktu baca wajib 5 menit. Timer akan berhenti otomatis jika pindah tab atau jendela."
                  : "Timer dijeda karena Anda meninggalkan halaman ini."
              }
            >
              {isWindowActive ? (
                <Clock className="h-3.5 w-3.5 text-[#0C4F7A]" />
              ) : (
                <PauseCircle className="h-3.5 w-3.5 text-amber-600" />
              )}
              <span>{formatCountdown(remainingSeconds)}</span>
              {!isWindowActive && (
                <span className="font-sans text-[10px] font-semibold">Dijeda</span>
              )}
            </div>
          )}
        </div>

        {/* Scrollable Terms Content */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto px-6 py-5 space-y-5 text-xs text-slate-700 leading-relaxed"
        >
          <p className="text-slate-700">
            Dokumen ini merupakan peraturan resmi dan mengikat bagi setiap pengguna Sistem Finansial
            dan Akuntansi <strong>Asia Plastik</strong>. Baca seluruh 15 pasal di bawah ini sampai
            selesai sebelum menyetujui. Persetujuan Anda dicatat oleh sistem dan berlaku sebagai
            pernyataan tanggung jawab kerja yang sah.
          </p>

          <section className="space-y-1.5">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              Pasal 1. Definisi dan Ruang Lingkup
            </h3>
            <p>
              1. Peraturan ini berlaku bagi seluruh karyawan, staf operasional, manajer, pimpinan,
              auditor, maupun pihak lain yang diberikan akun untuk mengakses sistem keuangan Asia
              Plastik.
            </p>
            <p>
              2. Ruang lingkup peraturan ini mencakup seluruh penggunaan aplikasi dari perangkat apa
              pun, baik komputer kantor, laptop, tablet, maupun ponsel pribadi, serta mencakup semua
              modul di dalamnya (kas dan bank, rekonsiliasi, penjualan, pembelian, logistik, vendor,
              biaya dan anggaran, inventori dan produksi, akuntansi, perpajakan, laporan keuangan,
              manajemen versi data, impor/ekspor database, dan asisten AI).
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              Pasal 2. Kepemilikan Akun dan Keamanan Perangkat
            </h3>
            <p>
              1. Setiap akun bersifat pribadi dan hanya boleh digunakan oleh individu yang namanya
              terdaftar secara sah di sistem.
            </p>
            <p>
              2. Pengguna dilarang keras meminjamkan akun kepada rekan kerja atau pihak lain,
              membagikan kata sandi, menuliskan kata sandi di tempat terbuka, atau menyimpan sesi
              login di perangkat umum yang dipakai bersama.
            </p>
            <p>
              3. Pengguna wajib mengunci layar atau keluar (logout) setiap kali meninggalkan meja
              kerja atau perangkat.
            </p>
            <p>
              4. Apabila perangkat kerja hilang, dicuri, atau akun dicurigai diakses pihak lain,
              pengguna wajib melapor pada hari yang sama kepada pimpinan perusahaan agar akses dapat
              segera dibekukan. Selama tidak ada laporan resmi, seluruh tindakan yang tercatat atas
              nama akun tersebut dianggap sah dilakukan oleh pemegang akun dan menjadi tanggung
              jawab pribadi sepenuhnya.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              Pasal 3. Pembagian Peran (Role) dan Batas Kewenangan
            </h3>
            <p>
              1. Setiap pengguna hanya berwenang membuka, membaca, dan mengolah data pada modul yang
              telah ditentukan sesuai jabatannya.
            </p>
            <p>
              2. Dilarang mencoba mengakses halaman, URL dokumen, laporan, atau data yang dibatasi
              bagi peran Anda, termasuk meminta rekan kerja lain membukakan, memotret, atau
              mengirimkan data di luar kewenangan Anda.
            </p>
            <p>
              3. Pimpinan perusahaan berhak mengubah, membatasi, membekukan, atau mencabut hak akses
              pengguna kapan saja sesuai kebutuhan operasional, mutasi jabatan, maupun hasil audit.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              Pasal 4. Kewajiban Pencatatan Akurat dan Bukti Pendukung
            </h3>
            <p>
              1. Setiap pencatatan faktur penjualan, purchase order, surat jalan, biaya operasional,
              mutasi bank, jurnal umum, aset tetap, giro, maupun data pajak wajib berdasarkan bukti
              transaksi asli yang sah (nota fisik, invoice resmi, rekening koran, atau bukti
              transfer bank).
            </p>
            <p>
              2. Tanggal transaksi, tanggal jatuh tempo, nominal, PPN/PPh, nama pelanggan atau
              pemasok, gudang, rekening tujuan, dan nomor referensi wajib diinput dengan benar tanpa
              perkiraan sembarangan.
            </p>
            <p>
              3. Dilarang menghapus atau mengubah dokumen secara diam-diam untuk menutupi kesalahan
              input. Jika terjadi kekeliruan pencatatan, pengguna wajib segera melapor kepada atasan
              atau Finance Manager agar koreksi dilakukan secara resmi dan tercatat.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              Pasal 5. Pembayaran Parsial, Uang Muka (DP), dan Rekening Resmi
            </h3>
            <p>
              1. Pencatatan uang muka (DP), pembayaran termin, maupun pelunasan penuh hanya boleh
              dilakukan setelah dana benar-benar masuk atau keluar sesuai mutasi rekening resmi Asia
              Plastik atau bukti kas yang sah.
            </p>
            <p>
              2. Dilarang menandai tagihan sebagai Lunas atau Terbayar Sebagian jika pembayaran
              belum diterima secara nyata.
            </p>
            <p>
              3. Dilarang keras mengarahkan, menerima, atau menampung pembayaran pelanggan maupun
              pengembalian dana vendor ke rekening pribadi karyawan dengan alasan apa pun.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              Pasal 6. Alur Persetujuan (Approval) dan Larangan Pemecahan Transaksi
            </h3>
            <p>
              1. Setiap transaksi yang melewati batas nominal persetujuan wajib menunggu persetujuan
              dari pihak yang berwenang sebelum dieksekusi, dibayarkan, atau dikirim barangnya.
            </p>
            <p>
              2. Dilarang memecah satu transaksi bernilai besar menjadi beberapa dokumen bernilai
              kecil (splitting) dengan tujuan menghindari batas persetujuan atau pemeriksaan atasan.
            </p>
            <p>
              3. Pihak yang memiliki hak persetujuan wajib memeriksa keaslian dokumen, nominal, dan
              kesesuaian bukti sebelum menyetujui. Memberikan persetujuan tanpa pemeriksaan yang
              wajar menjadikan pihak penyetuju turut bertanggung jawab penuh atas kerugian yang
              timbul.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              Pasal 7. Penggunaan Asisten AI dan Kewajiban Cross-Check
            </h3>
            <p>
              1. Fitur Asisten AI (Nala) disediakan semata-mata sebagai alat bantu kerja untuk
              mempercepat pencarian data, pembacaan awal berkas, dan pembuatan draf. AI bukan
              pengambil keputusan, bukan pengganti verifikasi manusia, dan tidak menanggung tanggung
              jawab hukum atas pekerjaan pengguna.
            </p>
            <p>
              2. Hasil pembacaan foto/dokumen, perhitungan angka, ringkasan laporan, maupun draf
              transaksi dari AI dapat mengandung kekeliruan. Pengguna <strong>wajib melakukan
              cross-check (pengecekan ulang manual)</strong> terhadap setiap nominal, tanggal,
              pajak, nama vendor atau pelanggan, nomor rekening, dan rincian item sebelum menyimpan
              final, menyetujui, mencetak, mengirimkan ke klien, atau melakukan transfer pembayaran.
            </p>
            <p>
              3. Pengguna <strong>dilarang menjadikan kesalahan AI sebagai alasan atau pembelaan</strong>{" "}
              atas kesalahan pembukuan, salah bayar, salah tagih, salah kirim barang, atau kerugian
              perusahaan. Jika diketahui pengguna langsung memakai, menginput, atau menyetujui hasil
              AI tanpa melakukan cross-check, seluruh risiko dan sanksi menjadi tanggung jawab penuh
              pengguna yang bersangkutan.
            </p>
            <p>
              4. Dilarang mencoba memanipulasi perintah AI untuk mengakses data di luar wewenang,
              menghapus data massal tanpa izin, atau mengunggah dokumen yang tidak berhubungan
              dengan pekerjaan resmi Asia Plastik.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              Pasal 8. Pengelolaan Versi Data, Ekspor, dan Impor Database
            </h3>
            <p>
              1. Sebelum mencatat, mengubah, atau menghapus data, pengguna wajib memeriksa versi
              data yang sedang aktif di sidebar agar transaksi tidak salah masuk ke versi lain.
            </p>
            <p>
              2. Fitur unduh laporan (CSV/Excel) dan unduh database (SQL, Excel, JSON) hanya boleh
              digunakan untuk kepentingan kerja dan arsip resmi perusahaan. File hasil unduhan
              dilarang disimpan di akun cloud pribadi, flashdisk pribadi, atau dikirim lewat aplikasi
              pesan pribadi tanpa izin tertulis pimpinan perusahaan.
            </p>
            <p>
              3. Dilarang membuat, menimpa, mengimpor, atau menghapus versi database tanpa izin dan
              arahan resmi dari pimpinan perusahaan.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              Pasal 9. Kerahasiaan Data dan Hak Milik Perusahaan
            </h3>
            <p>
              1. Seluruh data di dalam sistem, termasuk saldo kas dan bank, mutasi rekening, daftar
              pelanggan dan pemasok, daftar harga, HPP, margin keuntungan, data perpajakan, laporan
              laba rugi, dan arsip database, merupakan rahasia dagang dan aset milik mutlak Asia
              Plastik.
            </p>
            <p>
              2. Dilarang memotret layar (kamera maupun screenshot), merekam layar, menyalin data,
              atau membocorkan informasi perusahaan kepada pihak luar, kompetitor, maupun pihak yang
              tidak berkepentingan tanpa izin tertulis dari pimpinan perusahaan.
            </p>
            <p>
              3. Kewajiban menjaga kerahasiaan ini tetap berlaku tanpa batas waktu, termasuk setelah
              hubungan kerja pengguna dengan Asia Plastik berakhir.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              Pasal 10. Perekaman Aktivitas, Audit, dan Kekuatan Alat Bukti
            </h3>
            <p>
              1. Setiap aktivitas pengguna di dalam sistem direkam secara otomatis, mencakup halaman
              yang dibuka, dokumen yang dilihat, penambahan, perubahan, dan penghapusan data,
              persetujuan transaksi, pengunduhan dan impor database, perpindahan versi data, serta
              perintah yang dikirim ke asisten AI.
            </p>
            <p>
              2. Setiap rekaman mencatat nama pengguna, email, peran, waktu kejadian (WIB), modul,
              versi data, serta rincian tindakan dan target dokumennya.
            </p>
            <p>
              3. Pimpinan perusahaan dan auditor internal maupun eksternal berhak memeriksa seluruh
              rekaman aktivitas tersebut sewaktu-waktu tanpa pemberitahuan sebelumnya. Pengguna
              mengakui bahwa rekaman log dan data elektronik pada sistem ini sah digunakan sebagai
              alat bukti dalam pemeriksaan internal, sidang pelanggaran disiplin, maupun proses
              hukum di pengadilan.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              Pasal 11. Larangan Kecurangan, Manipulasi, dan Konflik Kepentingan
            </h3>
            <p>
              1. Dilarang keras melakukan kecurangan dalam bentuk apa pun, termasuk membuat faktur,
              PO, vendor, atau pelanggan fiktif, menggelembungkan biaya atau harga beli (mark-up),
              memalsukan bukti transfer atau faktur pajak, menggelapkan uang atau barang gudang, dan
              menghapus jejak transaksi untuk menutupi selisih kas maupun stok.
            </p>
            <p>
              2. Dilarang meminta atau menerima komisi tersembunyi, suap, atau imbalan tidak resmi
              dari pemasok, pelanggan, ekspedisi, maupun pihak ketiga lainnya yang berhubungan dengan
              Asia Plastik.
            </p>
            <p>
              3. Apabila pengguna memiliki hubungan keluarga atau kepemilikan usaha dengan pemasok
              atau pelanggan perusahaan, pengguna wajib menyatakannya secara tertulis kepada pimpinan
              perusahaan sebelum transaksi dilakukan.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              Pasal 12. Kewajiban Melaporkan Pelanggaran dan Insiden
            </h3>
            <p>
              Setiap pengguna yang mengetahui adanya kesalahan serius, kebocoran data, kecurangan,
              atau penyalahgunaan sistem oleh pihak lain wajib segera melaporkannya kepada pimpinan
              perusahaan. Sengaja menutupi, membantu, atau membiarkan pelanggaran yang diketahui
              dapat dikenakan sanksi yang setara dengan pelaku.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              Pasal 13. Kewajiban Saat Berakhirnya Hubungan Kerja
            </h3>
            <p>
              1. Apabila pengguna mengundurkan diri, dimutasi, atau diberhentikan, seluruh akses
              akun sistem akan langsung dicabut oleh perusahaan.
            </p>
            <p>
              2. Pengguna wajib menyerahkan seluruh berkas kerja dan menghapus seluruh salinan file
              ekspor, laporan, maupun dokumen Asia Plastik yang pernah diakses di perangkat kerja.
            </p>
            <p>
              3. Berakhirnya hubungan kerja tidak menghapus tanggung jawab pengguna atas seluruh
              transaksi, kelalaian, atau pelanggaran yang dilakukan selama masa aktif bekerja.
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="text-xs font-bold text-rose-800 uppercase tracking-wide">
              Pasal 14. Tingkatan Sanksi dan Konsekuensi Hukum
            </h3>
            <p>
              Setiap pelanggaran terhadap ketentuan ini akan ditindak berdasarkan tingkat kesalahan
              dan dampaknya terhadap perusahaan:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Pelanggaran Ringan:</strong> Salah input akibat kurang teliti tanpa unsur
                kesengajaan, keterlambatan pencatatan, lupa keluar dari akun saat meninggalkan
                perangkat, atau bukti pendukung tidak rapi. Sanksi berupa teguran lisan atau
                tertulis serta catatan evaluasi kinerja.
              </li>
              <li>
                <strong>Pelanggaran Sedang:</strong> Mengulangi pelanggaran ringan setelah ditegur,
                melanggar prosedur persetujuan, memecah transaksi untuk menghindari batas approval,
                menggunakan hasil AI tanpa cross-check sehingga menimbulkan kesalahan pencatatan,
                berulang kali salah menginput ke versi data, atau mencoba mengakses data di luar
                kewenangan. Sanksi berupa Surat Peringatan (SP I, SP II, atau SP III), pembekuan
                akses sistem sementara, kewajiban perbaikan data, hingga peninjauan atau penurunan
                jabatan.
              </li>
              <li>
                <strong className="text-rose-700">Pelanggaran Berat:</strong> Manipulasi atau
                pemalsuan data keuangan, pembuatan transaksi fiktif, mark-up harga, penerimaan suap
                atau komisi tidak resmi, menerima pembayaran pelanggan ke rekening pribadi,
                penggelapan uang atau stok barang, penghapusan atau penimpaan database secara
                sengaja tanpa izin, mencuri atau membocorkan database dan dokumen rahasia perusahaan
                ke pihak luar, atau kelalaian berat tanpa cross-check (termasuk menyetujui hasil AI
                tanpa verifikasi) yang mengakibatkan kerugian finansial nyata bagi perusahaan.
                Konsekuensinya adalah{" "}
                <strong className="text-rose-700">
                  Pemutusan Hubungan Kerja (PHK) secara langsung
                </strong>
                , kewajiban{" "}
                <strong className="text-rose-700">
                  ganti rugi penuh atas seluruh kerugian perusahaan
                </strong>
                , serta{" "}
                <strong className="text-rose-700">
                  pelaporan dan proses hukum pidana maupun perdata
                </strong>{" "}
                sesuai peraturan perundang-undangan yang berlaku di Republik Indonesia.
              </li>
            </ul>
          </section>

          <section className="space-y-1.5 pb-2">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              Pasal 15. Perubahan Ketentuan dan Pernyataan Mengikat
            </h3>
            <p>
              1. Asia Plastik berhak mengubah atau menambah isi ketentuan ini sewaktu-waktu sesuai
              perkembangan operasional dan kebijakan perusahaan. Setiap pembaruan versi ketentuan
              wajib dibaca dan disetujui ulang oleh seluruh pengguna.
            </p>
            <p>
              2. Dengan mencentang kotak persetujuan dan menekan tombol Setuju dan Lanjutkan, saya
              menyatakan telah membaca seluruh 15 pasal di atas secara sadar tanpa paksaan, memahami
              sepenuhnya kewajiban dan batas tanggung jawab saya, serta bersedia menerima seluruh
              sanksi dan konsekuensi hukum apabila melanggar.
            </p>
          </section>
        </div>

        {/* Footer Agreement Controls */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/90 space-y-3">
          {!scrolledToBottom && (
            <p className="text-[11px] text-slate-500">
              Gulir sampai ke bagian paling bawah untuk menyetujui ketentuan.
            </p>
          )}

          <label
            className={`flex items-start gap-2.5 text-xs select-none ${
              scrolledToBottom ? "cursor-pointer text-slate-800" : "cursor-not-allowed text-slate-400"
            }`}
          >
            <input
              type="checkbox"
              disabled={!scrolledToBottom || submitting}
              checked={checked}
              onChange={(e) => setChecked(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0C4F7A] focus:ring-[#0C4F7A] disabled:opacity-50"
            />
            <span className="leading-snug font-medium">
              Saya sudah membaca, memahami, dan menyetujui seluruh 15 pasal ketentuan penggunaan
              sistem Asia Plastik beserta konsekuensinya.
            </span>
          </label>

          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => logout()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Tolak &amp; Keluar</span>
            </button>

            <button
              type="button"
              disabled={!scrolledToBottom || !checked || remainingSeconds > 0 || submitting}
              onClick={handleAgreeSubmit}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0C4F7A] hover:bg-[#093D5E] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer tabular-nums"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : remainingSeconds > 0 ? (
                <>
                  {isWindowActive ? (
                    <Clock className="h-4 w-4" />
                  ) : (
                    <PauseCircle className="h-4 w-4" />
                  )}
                  <span>
                    {isWindowActive
                      ? `Setuju & Lanjutkan (${formatCountdown(remainingSeconds)})`
                      : `Dijeda (${formatCountdown(remainingSeconds)})`}
                  </span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  <span>Setuju &amp; Lanjutkan</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
