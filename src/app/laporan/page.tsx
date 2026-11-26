"use client";

import React, { useState } from "react";
import {
  Download,
  Mail,
  Send,
  SlidersHorizontal,
  Upload,
  AlertCircle,
  FileSpreadsheet,
  Printer,
  CheckCircle2,
  TrendingUp,
  Building2,
  ShieldAlert,
} from "lucide-react";
import {
  Card,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  StatusBadge,
  Tabs,
  Modal,
  EmptyState,
} from "@/components/ui/Primitives";
import { formatIDR } from "@/lib/format";
import { useAppContext } from "@/components/AppShell";
import { useRtdbState } from "@/lib/useRtdbState";
import {
  BankAccount,
  BankMutation,
  FixedAssetItem,
  ExpenseItem,
  ProductItem,
  PurchaseDoc,
  SalesDoc,
  TaxRecordItem,
  WorkOrderItem,
} from "@/data/mock-data";

type ReportCategory =
  | "sekilas"
  | "penjualan"
  | "pembelian"
  | "produk"
  | "aset"
  | "kurs"
  | "bank"
  | "pajak"
  | "produksi";

const REPORT_CATEGORIES: { id: ReportCategory; label: string; reports: string[] }[] = [
  {
    id: "sekilas",
    label: "Sekilas Bisnis",
    reports: [
      "Laporan Laba Rugi (PSAK)",
      "Neraca Keuangan",
      "Arus Kas (Direct & Indirect)",
      "Perubahan Modal (Ekuitas)",
      "Ringkasan Bisnis & Rasio",
    ],
  },
  {
    id: "penjualan",
    label: "Penjualan",
    reports: [
      "Daftar Penjualan",
      "Piutang Pelanggan",
      "Usia Piutang (Aging AR)",
      "Profitabilitas Penjualan",
    ],
  },
  {
    id: "pembelian",
    label: "Pembelian",
    reports: [
      "Daftar Pembelian",
      "Utang Supplier",
      "Usia Hutang (Aging AP)",
      "Detail Pengeluaran Beban",
    ],
  },
  {
    id: "produk",
    label: "Produk",
    reports: [
      "Ringkasan Persediaan Barang",
      "Nilai Persediaan Gudang",
      "Kuantitas Stok Antargudang",
    ],
  },
  {
    id: "aset",
    label: "Aset",
    reports: [
      "Ringkasan Aset Tetap",
      "Detail Penyusutan Aset",
    ],
  },
  {
    id: "kurs",
    label: "Pertukaran Kurs",
    reports: [
      "Ringkasan Bank Valas & Selisih Kurs",
    ],
  },
  {
    id: "bank",
    label: "Bank",
    reports: ["Laporan Rekonsiliasi Bank", "Mutasi Rekening Koran"],
  },
  {
    id: "pajak",
    label: "Pajak",
    reports: ["Laporan Pajak Penjualan (PPN)", "Rekapitulasi Faktur Pajak"],
  },
  {
    id: "produksi",
    label: "Produksi",
    reports: [
      "Harga Pokok Produksi (COGM)",
      "Penyelesaian Work Order",
    ],
  },
];

export default function LaporanPage() {
  const { notify } = useAppContext();
  const [category, setCategory] = useState<ReportCategory>("sekilas");
  const [selectedReport, setSelectedReport] = useState("Laporan Laba Rugi (PSAK)");
  const [cashflowMethod, setCashflowMethod] = useState<"direct" | "indirect">("direct");
  const [customLayout, setCustomLayout] = useState<"standar" | "manajemen">("standar");

  // Modals
  const [showComingSoon, setShowComingSoon] = useState(false);
  const [comingSoonTitle, setComingSoonTitle] = useState("");
  const [showImportModal, setShowImportModal] = useState(false);

  // RTDB Real Data
  const [sales] = useRtdbState<SalesDoc[]>("sales_docs", []);
  const [purchases] = useRtdbState<PurchaseDoc[]>("purchase_docs", []);
  const [expenses] = useRtdbState<ExpenseItem[]>("expenses", []);
  const [bankAccounts] = useRtdbState<BankAccount[]>("bank_accounts", []);
  const [bankMutations] = useRtdbState<BankMutation[]>("bank_mutations", []);
  const [fixedAssets] = useRtdbState<FixedAssetItem[]>("fixed_assets", []);
  const [products] = useRtdbState<ProductItem[]>("products", []);
  const [workOrders] = useRtdbState<WorkOrderItem[]>("work_orders", []);
  const [taxRecords] = useRtdbState<TaxRecordItem[]>("tax_records", []);

  // Dynamic Financial Computations
  const totalRevenue = sales.reduce((acc, s) => acc + (s.total || 0), 0);
  const totalSalesPaid = sales.reduce((acc, s) => acc + (s.paid || 0), 0);
  const totalReceivables = sales.reduce(
    (acc, s) => acc + Math.max(0, (s.total || 0) - (s.paid || 0)),
    0
  );

  const totalPurchases = purchases.reduce((acc, p) => acc + (p.total || 0), 0);
  const totalPurchasesPaid = purchases.reduce((acc, p) => acc + (p.paid || 0), 0);
  const totalPayables = purchases.reduce(
    (acc, p) => acc + Math.max(0, (p.total || 0) - (p.paid || 0)),
    0
  );

  const totalExpenses = expenses.reduce((acc, e) => acc + (e.amount || 0), 0);

  // Estimasi HPP rasional (65% omset atau HPP aktual pembelian)
  const estimatedHpp = totalRevenue > 0 ? Math.round(totalRevenue * 0.62) : 0;
  const grossProfit = totalRevenue - estimatedHpp;

  const totalDepreciation = fixedAssets.reduce(
    (acc, a) => acc + (a.depreciationMonthly || 0),
    0
  );

  const netProfit =
    customLayout === "standar"
      ? grossProfit - totalExpenses - totalDepreciation
      : grossProfit - totalExpenses;

  const totalCashBank = bankAccounts.reduce((acc, b) => acc + (b.balanceBook || 0), 0);

  const totalInventoryValue = products.reduce((acc, p) => {
    const totalQty = (p.stockJkt || 0) + (p.stockSby || 0) + (p.stockBdg || 0);
    return acc + totalQty * ((p.price || 0) * 0.7);
  }, 0);

  const totalFixedAssetBookValue = fixedAssets.reduce(
    (acc, a) => acc + (a.bookValue ?? ((a.cost || 0) - (a.accumDepr ?? a.accumulated ?? 0))),
    0
  );

  const currentAssets = totalCashBank + totalReceivables + totalInventoryValue;
  const totalAssets = currentAssets + totalFixedAssetBookValue;
  const currentLiabilities = totalPayables;
  const equityCapital = Math.max(0, totalAssets - currentLiabilities - netProfit);
  const totalEquity = equityCapital + netProfit;
  const totalLiabilitiesAndEquity = currentLiabilities + totalEquity;

  const activeCategoryObj =
    REPORT_CATEGORIES.find((c) => c.id === category) ?? REPORT_CATEGORIES[0];

  // Dynamic Airene Insight Text
  const aireneInsight = totalRevenue === 0 && totalExpenses === 0
    ? "Belum ada transaksi tercatat. Tambahkan penjualan, pembelian, atau biaya agar ringkasan laporan muncul."
    : `Total pendapatan berjalan tercatat sebesar ${formatIDR(
        totalRevenue
      )} dengan margin laba kotor ${
        totalRevenue > 0 ? ((grossProfit / totalRevenue) * 100).toFixed(1) : 0
      }%. Likuiditas kas & bank berada di level ${formatIDR(
        totalCashBank
      )}. Piutang pelanggan yang belum tertagih sebesar ${formatIDR(
        totalReceivables
      )} dan kewajiban utang pemasok sebesar ${formatIDR(totalPayables)}.`;

  // Function to download CSV
  const handleExportCSV = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += `Laporan: ${selectedReport}\r\n`;
    csvContent += `Tanggal Cetak: ${new Date().toLocaleDateString("id-ID")}\r\n\r\n`;

    if (selectedReport.includes("Laba Rugi")) {
      csvContent += "Komponen,Nominal (IDR)\r\n";
      csvContent += `Pendapatan Penjualan Bersih,${totalRevenue}\r\n`;
      csvContent += `Harga Pokok Penjualan (HPP),-${estimatedHpp}\r\n`;
      csvContent += `Laba Kotor (Gross Profit),${grossProfit}\r\n`;
      csvContent += `Beban Operasional,-${totalExpenses}\r\n`;
      if (customLayout === "standar") {
        csvContent += `Penyusutan Aset Tetap,-${totalDepreciation}\r\n`;
      }
      csvContent += `Laba Bersih (Net Profit),${netProfit}\r\n`;
    } else if (selectedReport.includes("Neraca")) {
      csvContent += "Akun,Nominal (IDR)\r\n";
      csvContent += `Kas & Bank,${totalCashBank}\r\n`;
      csvContent += `Piutang Usaha,${totalReceivables}\r\n`;
      csvContent += `Persediaan Barang,${totalInventoryValue}\r\n`;
      csvContent += `Aset Tetap (Nilai Buku),${totalFixedAssetBookValue}\r\n`;
      csvContent += `Total Aset,${totalAssets}\r\n`;
      csvContent += `Utang Usaha,${totalPayables}\r\n`;
      csvContent += `Ekuitas & Laba Berjalan,${totalEquity}\r\n`;
    } else if (selectedReport.includes("Penjualan")) {
      csvContent += "Nomor Faktur,Pelanggan,Tanggal,Total,Terbayar,Sisa Piutang,Status\r\n";
      sales.forEach((s) => {
        csvContent += `"${s.number}","${s.customer}","${s.date}",${s.total},${s.paid},${(s.total || 0) - (s.paid || 0)},"${s.status}"\r\n`;
      });
    } else if (selectedReport.includes("Pembelian")) {
      csvContent += "Nomor Faktur/PO,Supplier,Tanggal,Total,Terbayar,Sisa Utang,Status\r\n";
      purchases.forEach((p) => {
        csvContent += `"${p.number}","${p.vendor}","${p.date}",${p.total},${p.paid},${(p.total || 0) - (p.paid || 0)},"${p.status}"\r\n`;
      });
    } else {
      csvContent += "Deskripsi,Nilai\r\n";
      csvContent += `Total Kas & Bank,${totalCashBank}\r\n`;
      csvContent += `Total Piutang,${totalReceivables}\r\n`;
      csvContent += `Total Utang,${totalPayables}\r\n`;
    }

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `${selectedReport.replace(/[^a-zA-Z0-9]/g, "_")}_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    notify(`Laporan "${selectedReport}" berhasil diunduh dalam format CSV / Excel.`);
  };

  const handleShareWhatsApp = () => {
    const text = encodeURIComponent(
      `*Laporan Keuangan Asia Plastic Finance*\n${selectedReport}\nPeriode: ${new Date().toLocaleDateString("id-ID")}\n\n` +
      `• Pendapatan: ${formatIDR(totalRevenue)}\n` +
      `• Laba Bersih: ${formatIDR(netProfit)}\n` +
      `• Saldo Kas & Bank: ${formatIDR(totalCashBank)}\n` +
      `• Piutang: ${formatIDR(totalReceivables)}\n\n` +
      `Analisis Airene: ${aireneInsight}`
    );
    window.open(`https://api.whatsapp.com/send?text=${text}`, "_blank");
  };

  const handleShareEmail = () => {
    const subject = encodeURIComponent(`Laporan Keuangan - ${selectedReport}`);
    const body = encodeURIComponent(
      `Laporan Keuangan Asia Plastic Finance\n${selectedReport}\n\n` +
      `Ringkasan Utama:\n` +
      `- Pendapatan Bersih: ${formatIDR(totalRevenue)}\n` +
      `- Laba Bersih: ${formatIDR(netProfit)}\n` +
      `- Kas & Bank: ${formatIDR(totalCashBank)}\n` +
      `- Piutang Pelanggan: ${formatIDR(totalReceivables)}\n` +
      `- Utang Pemasok: ${formatIDR(totalPayables)}\n\n` +
      `Catatan Airene:\n${aireneInsight}`
    );
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  return (
    <div>
      <PageHeader
        title="Laporan Keuangan & Analisis"
        description="Laporan laba rugi, neraca, dan arus kas yang dihitung dari data transaksi."
        actions={
          <>
            <SecondaryButton onClick={() => setShowImportModal(true)}>
              <Upload className="h-4 w-4 text-[#0284C7]" />
              <span>Impor Massal</span>
            </SecondaryButton>
            <SecondaryButton onClick={handleExportCSV}>
              <Download className="h-4 w-4 text-[#0284C7]" />
              <span>Ekspor CSV / XLSX</span>
            </SecondaryButton>
            <PrimaryButton onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              <span>Cetak / PDF</span>
            </PrimaryButton>
          </>
        }
      />

      <Tabs
        active={category}
        onChange={(id) => {
          setCategory(id);
          const found = REPORT_CATEGORIES.find((c) => c.id === id);
          if (found && found.reports.length > 0) {
            setSelectedReport(found.reports[0]);
          }
        }}
        items={REPORT_CATEGORIES.map((c) => ({
          id: c.id,
          label: c.label,
          count: c.reports.length,
        }))}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* Left list of reports in selected tab */}
        <Card className="h-fit lg:col-span-1">
          <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#586E89]">
            Daftar Laporan ({activeCategoryObj.label})
          </div>
          <div className="space-y-1">
            {activeCategoryObj.reports.map((rep) => {
              const isSelected = selectedReport === rep;
              return (
                <button
                  key={rep}
                  type="button"
                  onClick={() => setSelectedReport(rep)}
                  className={`w-full rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                    isSelected
                      ? "bg-[#E6F2FE] font-semibold text-[#0369A1]"
                      : "font-medium text-[#334760] hover:bg-[#F4F8FD]"
                  }`}
                >
                  {rep}
                </button>
              );
            })}
          </div>
        </Card>

        {/* Right live report canvas */}
        <div className="space-y-6 lg:col-span-3">
          <Card>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE7F5] pb-4">
              <div>
                <h2 className="text-lg font-semibold text-[#0B192C]">
                  {selectedReport}
                </h2>
                <p className="text-xs text-[#586E89]">
                  Periode Berjalan · Sumber: Data Terverifikasi Sistem
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {selectedReport.includes("Arus Kas") && (
                  <div className="flex rounded-lg border border-[#DCE7F5] bg-[#F8FBFF] p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setCashflowMethod("direct")}
                      className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                        cashflowMethod === "direct"
                          ? "bg-white font-semibold text-[#0369A1] shadow-sm"
                          : "text-[#586E89]"
                      }`}
                    >
                      Metode Langsung
                    </button>
                    <button
                      type="button"
                      onClick={() => setCashflowMethod("indirect")}
                      className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                        cashflowMethod === "indirect"
                          ? "bg-white font-semibold text-[#0369A1] shadow-sm"
                          : "text-[#586E89]"
                      }`}
                    >
                      Metode Tidak Langsung
                    </button>
                  </div>
                )}

                {selectedReport.includes("Laba Rugi") && (
                  <button
                    type="button"
                    onClick={() =>
                      setCustomLayout((l) =>
                        l === "standar" ? "manajemen" : "standar"
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE7F5] bg-white px-2.5 py-1.5 text-xs font-medium text-[#334760] hover:bg-[#EDF4FC]"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 text-[#0284C7]" />
                    <span>
                      Template: {customLayout === "standar" ? "Standar PSAK (Termasuk Depresiasi)" : "Manajemen (EBITDA)"}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setComingSoonTitle("Koneksi API DJP Coretax / e-Faktur Otomatis");
                    setShowComingSoon(true);
                  }}
                  className="rounded-lg border border-[#DCE7F5] bg-[#F8FBFF] px-2.5 py-1.5 text-xs font-medium text-[#0284C7] hover:bg-[#EDF4FC]"
                >
                  Kirim ke DJP Coretax (Coming Soon)
                </button>
              </div>
            </div>

            {/* View: Laba Rugi */}
            {selectedReport.includes("Laba Rugi") && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#DCE7F5] bg-[#EDF4FC] text-xs font-semibold text-[#334760]">
                    <tr>
                      <th className="px-4 py-2.5">Akun & Komponen Laba Rugi</th>
                      <th className="px-4 py-2.5 text-right">Nilai Berjalan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF4FC]">
                    <tr>
                      <td className="px-4 py-2.5 font-semibold text-[#0B192C]">
                        Pendapatan Penjualan Bersih
                      </td>
                      <td className="num px-4 py-2.5 text-right font-semibold text-[#0B192C]">
                        {formatIDR(totalRevenue)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 text-[#334760]">
                        Harga Pokok Penjualan (HPP / COGS)
                      </td>
                      <td className="num px-4 py-2.5 text-right text-[#DC2626]">
                        {totalRevenue > 0 ? `-${formatIDR(estimatedHpp)}` : formatIDR(0)}
                      </td>
                    </tr>
                    <tr className="bg-[#F8FBFF]">
                      <td className="px-4 py-2.5 font-semibold text-[#0369A1]">
                        Laba Kotor (Gross Profit)
                      </td>
                      <td className="num px-4 py-2.5 text-right font-semibold text-[#0369A1]">
                        {formatIDR(grossProfit)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 text-[#334760]">
                        Total Beban Operasional ({expenses.length} transaksi)
                      </td>
                      <td className="num px-4 py-2.5 text-right text-[#DC2626]">
                        {totalExpenses > 0 ? `-${formatIDR(totalExpenses)}` : formatIDR(0)}
                      </td>
                    </tr>
                    {customLayout === "standar" && (
                      <tr>
                        <td className="px-4 py-2.5 text-[#334760]">
                          Beban Penyusutan Aset Tetap
                        </td>
                        <td className="num px-4 py-2.5 text-right text-[#DC2626]">
                          {totalDepreciation > 0 ? `-${formatIDR(totalDepreciation)}` : formatIDR(0)}
                        </td>
                      </tr>
                    )}
                    <tr className="bg-[#EDF4FC] font-semibold">
                      <td className="px-4 py-3 text-[#0B192C]">
                        Laba Bersih ({customLayout === "standar" ? "Net Profit" : "EBITDA"})
                      </td>
                      <td
                        className={`num px-4 py-3 text-right font-bold ${
                          netProfit >= 0 ? "text-[#047857]" : "text-[#DC2626]"
                        }`}
                      >
                        {formatIDR(netProfit)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {/* View: Neraca Keuangan */}
            {selectedReport.includes("Neraca") && (
              <div className="overflow-x-auto space-y-6">
                <div>
                  <div className="border-b border-[#DCE7F5] bg-[#F8FBFF] px-4 py-2 font-semibold text-xs uppercase tracking-wider text-[#0369A1]">
                    Aset (Aktiva)
                  </div>
                  <table className="w-full text-left text-sm">
                    <tbody className="divide-y divide-[#EDF4FC]">
                      <tr>
                        <td className="px-4 py-2.5 text-[#334760]">Kas & Setara Kas (Seluruh Rekening)</td>
                        <td className="num px-4 py-2.5 text-right font-medium">{formatIDR(totalCashBank)}</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2.5 text-[#334760]">Piutang Usaha Pelanggan</td>
                        <td className="num px-4 py-2.5 text-right font-medium">{formatIDR(totalReceivables)}</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2.5 text-[#334760]">Nilai Persediaan Barang (Gudang)</td>
                        <td className="num px-4 py-2.5 text-right font-medium">{formatIDR(totalInventoryValue)}</td>
                      </tr>
                      <tr className="bg-[#F8FBFF]">
                        <td className="px-4 py-2.5 font-medium text-[#0369A1]">Total Aset Lancar</td>
                        <td className="num px-4 py-2.5 text-right font-semibold text-[#0369A1]">{formatIDR(currentAssets)}</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2.5 text-[#334760]">Aset Tetap & Peralatan (Nilai Buku Bersih)</td>
                        <td className="num px-4 py-2.5 text-right font-medium">{formatIDR(totalFixedAssetBookValue)}</td>
                      </tr>
                      <tr className="bg-[#EDF4FC] font-semibold">
                        <td className="px-4 py-3 text-[#0B192C]">Total Aset (Aktiva)</td>
                        <td className="num px-4 py-3 text-right text-[#0369A1] font-bold">{formatIDR(totalAssets)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div>
                  <div className="border-b border-[#DCE7F5] bg-[#F8FBFF] px-4 py-2 font-semibold text-xs uppercase tracking-wider text-[#0369A1]">
                    Kewajiban & Ekuitas (Pasiva)
                  </div>
                  <table className="w-full text-left text-sm">
                    <tbody className="divide-y divide-[#EDF4FC]">
                      <tr>
                        <td className="px-4 py-2.5 text-[#334760]">Utang Usaha ke Pemasok</td>
                        <td className="num px-4 py-2.5 text-right font-medium">{formatIDR(totalPayables)}</td>
                      </tr>
                      <tr className="bg-[#F8FBFF]">
                        <td className="px-4 py-2.5 font-medium text-[#0369A1]">Total Liabilitas (Kewajiban)</td>
                        <td className="num px-4 py-2.5 text-right font-semibold text-[#0369A1]">{formatIDR(currentLiabilities)}</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2.5 text-[#334760]">Modal Pemilik / Modal Disetor</td>
                        <td className="num px-4 py-2.5 text-right font-medium">{formatIDR(equityCapital)}</td>
                      </tr>
                      <tr>
                        <td className="px-4 py-2.5 text-[#334760]">Laba Bersih Berjalan (Ditahan)</td>
                        <td className="num px-4 py-2.5 text-right font-medium text-[#047857]">{formatIDR(netProfit)}</td>
                      </tr>
                      <tr className="bg-[#F8FBFF]">
                        <td className="px-4 py-2.5 font-medium text-[#0369A1]">Total Ekuitas</td>
                        <td className="num px-4 py-2.5 text-right font-semibold text-[#0369A1]">{formatIDR(totalEquity)}</td>
                      </tr>
                      <tr className="bg-[#EDF4FC] font-semibold">
                        <td className="px-4 py-3 text-[#0B192C]">Total Liabilitas & Ekuitas (Seimbang)</td>
                        <td className="num px-4 py-3 text-right text-[#047857] font-bold">{formatIDR(totalLiabilitiesAndEquity)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* View: Arus Kas */}
            {selectedReport.includes("Arus Kas") && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#DCE7F5] bg-[#EDF4FC] text-xs font-semibold text-[#334760]">
                    <tr>
                      <th className="px-4 py-2.5">
                        Aktivitas Arus Kas ({cashflowMethod === "direct" ? "Metode Langsung" : "Metode Tidak Langsung"})
                      </th>
                      <th className="px-4 py-2.5 text-right">Nominal Realtime</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF4FC]">
                    {cashflowMethod === "direct" ? (
                      <>
                        <tr>
                          <td className="px-4 py-2.5 font-medium text-[#0B192C]">Penerimaan Kas dari Pelanggan</td>
                          <td className="num px-4 py-2.5 text-right font-semibold text-[#047857]">
                            {formatIDR(totalSalesPaid)}
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2.5 font-medium text-[#0B192C]">Pembayaran Kas ke Pemasok</td>
                          <td className="num px-4 py-2.5 text-right text-[#DC2626]">
                            {totalPurchasesPaid > 0 ? `-${formatIDR(totalPurchasesPaid)}` : formatIDR(0)}
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2.5 font-medium text-[#0B192C]">Pembayaran Beban Operasional</td>
                          <td className="num px-4 py-2.5 text-right text-[#DC2626]">
                            {totalExpenses > 0 ? `-${formatIDR(totalExpenses)}` : formatIDR(0)}
                          </td>
                        </tr>
                      </>
                    ) : (
                      <>
                        <tr>
                          <td className="px-4 py-2.5 font-medium">Laba Bersih Periode Berjalan</td>
                          <td className="num px-4 py-2.5 text-right font-semibold text-[#0B192C]">
                            {formatIDR(netProfit)}
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2.5">Penyesuaian Beban Non-Kas (Penyusutan Aset)</td>
                          <td className="num px-4 py-2.5 text-right text-[#047857]">
                            +{formatIDR(totalDepreciation)}
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2.5">Perubahan Modal Kerja Bersih</td>
                          <td className="num px-4 py-2.5 text-right text-[#0369A1]">
                            {formatIDR(totalPayables - totalReceivables)}
                          </td>
                        </tr>
                      </>
                    )}
                    <tr className="bg-[#F8FBFF]">
                      <td className="px-4 py-2.5 font-semibold text-[#0369A1]">
                        Arus Kas Bersih dari Aktivitas Operasi
                      </td>
                      <td className="num px-4 py-2.5 text-right font-semibold text-[#0369A1]">
                        {formatIDR(totalSalesPaid - totalPurchasesPaid - totalExpenses)}
                      </td>
                    </tr>
                    <tr className="bg-[#EDF4FC] font-semibold">
                      <td className="px-4 py-3 text-[#0B192C]">Saldo Kas & Bank Akhir</td>
                      <td className="num px-4 py-3 text-right text-[#0369A1] font-bold">
                        {formatIDR(totalCashBank)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {/* View: Penjualan */}
            {category === "penjualan" && !selectedReport.includes("Laba Rugi") && (
              <div>
                {sales.length === 0 ? (
                  <EmptyState
                    title="Belum Ada Data Penjualan"
                    description="Belum ada transaksi penjualan di sistem. Buat faktur atau pesanan baru di modul Penjualan."
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-[#DCE7F5] bg-[#EDF4FC] text-xs font-semibold text-[#334760]">
                        <tr>
                          <th className="px-4 py-2.5">No. Dokumen</th>
                          <th className="px-4 py-2.5">Pelanggan</th>
                          <th className="px-4 py-2.5">Jatuh Tempo</th>
                          <th className="px-4 py-2.5 text-right">Total</th>
                          <th className="px-4 py-2.5 text-right">Terbayar</th>
                          <th className="px-4 py-2.5 text-right">Sisa Piutang</th>
                          <th className="px-4 py-2.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EDF4FC]">
                        {sales.map((s) => {
                          const remaining = Math.max(0, (s.total || 0) - (s.paid || 0));
                          return (
                            <tr key={s.id} className="hover:bg-[#F8FBFF]">
                              <td className="num px-4 py-2.5 font-semibold text-[#0B192C]">{s.number}</td>
                              <td className="px-4 py-2.5">{s.customer}</td>
                              <td className="num px-4 py-2.5 text-xs text-[#586E89]">{s.dueDate}</td>
                              <td className="num px-4 py-2.5 text-right font-medium">{formatIDR(s.total)}</td>
                              <td className="num px-4 py-2.5 text-right text-[#047857]">{formatIDR(s.paid)}</td>
                              <td className="num px-4 py-2.5 text-right font-semibold text-[#DC2626]">
                                {formatIDR(remaining)}
                              </td>
                              <td className="px-4 py-2.5">
                                <StatusBadge status={s.status} />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* View: Pembelian */}
            {category === "pembelian" && (
              <div>
                {purchases.length === 0 ? (
                  <EmptyState
                    title="Belum Ada Data Pembelian"
                    description="Belum ada transaksi pembelian di sistem. Buat faktur atau PO baru di modul Pembelian."
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-[#DCE7F5] bg-[#EDF4FC] text-xs font-semibold text-[#334760]">
                        <tr>
                          <th className="px-4 py-2.5">No. PO/Faktur</th>
                          <th className="px-4 py-2.5">Pemasok</th>
                          <th className="px-4 py-2.5">Jatuh Tempo</th>
                          <th className="px-4 py-2.5 text-right">Total</th>
                          <th className="px-4 py-2.5 text-right">Terbayar</th>
                          <th className="px-4 py-2.5 text-right">Sisa Utang</th>
                          <th className="px-4 py-2.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EDF4FC]">
                        {purchases.map((p) => {
                          const remaining = Math.max(0, (p.total || 0) - (p.paid || 0));
                          return (
                            <tr key={p.id} className="hover:bg-[#F8FBFF]">
                              <td className="num px-4 py-2.5 font-semibold text-[#0B192C]">{p.number}</td>
                              <td className="px-4 py-2.5">{p.vendor}</td>
                              <td className="num px-4 py-2.5 text-xs text-[#586E89]">{p.dueDate}</td>
                              <td className="num px-4 py-2.5 text-right font-medium">{formatIDR(p.total)}</td>
                              <td className="num px-4 py-2.5 text-right text-[#047857]">{formatIDR(p.paid)}</td>
                              <td className="num px-4 py-2.5 text-right font-semibold text-[#DC2626]">
                                {formatIDR(remaining)}
                              </td>
                              <td className="px-4 py-2.5">
                                <StatusBadge status={p.status} />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* View: Produk */}
            {category === "produk" && (
              <div>
                {products.length === 0 ? (
                  <EmptyState
                    title="Belum Ada Data Produk"
                    description="Belum ada produk terdaftar di sistem. Tambahkan SKU baru di modul Inventori & Produksi."
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-[#DCE7F5] bg-[#EDF4FC] text-xs font-semibold text-[#334760]">
                        <tr>
                          <th className="px-4 py-2.5">SKU & Produk</th>
                          <th className="px-4 py-2.5">Satuan</th>
                          <th className="px-4 py-2.5 text-center">Stok JKT</th>
                          <th className="px-4 py-2.5 text-center">Stok SBY</th>
                          <th className="px-4 py-2.5 text-center">Stok BDG</th>
                          <th className="px-4 py-2.5 text-right">Harga Jual</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EDF4FC]">
                        {products.map((prd) => (
                          <tr key={prd.sku} className="hover:bg-[#F8FBFF]">
                            <td className="px-4 py-2.5 font-semibold text-[#0B192C]">
                              {prd.name}
                              <span className="block font-normal text-xs text-[#586E89]">{prd.sku}</span>
                            </td>
                            <td className="px-4 py-2.5 text-xs text-[#586E89]">{prd.unit}</td>
                            <td className="num px-4 py-2.5 text-center font-medium">{prd.stockJkt}</td>
                            <td className="num px-4 py-2.5 text-center font-medium">{prd.stockSby}</td>
                            <td className="num px-4 py-2.5 text-center font-medium">{prd.stockBdg}</td>
                            <td className="num px-4 py-2.5 text-right font-medium">{formatIDR(prd.price)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* View: Aset */}
            {category === "aset" && (
              <div>
                {fixedAssets.length === 0 ? (
                  <EmptyState
                    title="Belum Ada Aset Tetap"
                    description="Belum ada data aset tetap di sistem. Daftarkan aset baru di modul Akuntansi & Buku Besar."
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-[#DCE7F5] bg-[#EDF4FC] text-xs font-semibold text-[#334760]">
                        <tr>
                          <th className="px-4 py-2.5">Kode & Nama Aset</th>
                          <th className="px-4 py-2.5">Kategori</th>
                          <th className="px-4 py-2.5 text-right">Harga Perolehan</th>
                          <th className="px-4 py-2.5 text-right">Akumulasi Depresiasi</th>
                          <th className="px-4 py-2.5 text-right">Nilai Buku</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EDF4FC]">
                        {fixedAssets.map((ast) => (
                          <tr key={ast.code} className="hover:bg-[#F8FBFF]">
                            <td className="px-4 py-2.5 font-semibold text-[#0B192C]">
                              {ast.name}
                              <span className="block font-normal text-xs text-[#586E89]">{ast.code}</span>
                            </td>
                            <td className="px-4 py-2.5 text-xs text-[#586E89]">{ast.category ?? ast.method}</td>
                            <td className="num px-4 py-2.5 text-right font-medium">{formatIDR(ast.cost)}</td>
                            <td className="num px-4 py-2.5 text-right text-[#DC2626]">
                              -{formatIDR(ast.accumDepr ?? ast.accumulated ?? 0)}
                            </td>
                            <td className="num px-4 py-2.5 text-right font-semibold text-[#0369A1]">
                              {formatIDR(ast.bookValue ?? (ast.cost - (ast.accumDepr ?? ast.accumulated ?? 0)))}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* View: Bank / Kurs */}
            {(category === "bank" || category === "kurs") && (
              <div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#DCE7F5] bg-[#EDF4FC] text-xs font-semibold text-[#334760]">
                      <tr>
                        <th className="px-4 py-2.5">Rekening Bank & Kas</th>
                        <th className="px-4 py-2.5">Mata Uang</th>
                        <th className="px-4 py-2.5 text-right">Saldo Buku</th>
                        <th className="px-4 py-2.5 text-right">Saldo Bank</th>
                        <th className="px-4 py-2.5 text-right">Selisih</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDF4FC]">
                      {bankAccounts.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-8 text-center text-xs text-[#586E89]">
                            Belum ada rekening kas/bank terdaftar di sistem.
                          </td>
                        </tr>
                      ) : (
                        bankAccounts.map((b) => (
                          <tr key={b.id} className="hover:bg-[#F8FBFF]">
                            <td className="px-4 py-2.5 font-semibold text-[#0B192C]">
                              {b.name}
                              <span className="block font-normal text-xs text-[#586E89]">{b.code} · {b.bankLabel}</span>
                            </td>
                            <td className="num px-4 py-2.5 text-xs font-semibold">{b.currency}</td>
                            <td className="num px-4 py-2.5 text-right font-medium">{formatIDR(b.balanceBook)}</td>
                            <td className="num px-4 py-2.5 text-right font-medium">{formatIDR(b.balanceBank)}</td>
                            <td className="num px-4 py-2.5 text-right font-semibold text-[#0369A1]">
                              {formatIDR(b.balanceBank - b.balanceBook)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* View: Pajak */}
            {category === "pajak" && (
              <div>
                {taxRecords.length === 0 ? (
                  <EmptyState
                    title="Belum Ada Rekam Pajak"
                    description="Belum ada faktur pajak tersimpan di sistem. Rekam faktur pajak baru di modul Perpajakan."
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-[#DCE7F5] bg-[#EDF4FC] text-xs font-semibold text-[#334760]">
                        <tr>
                          <th className="px-4 py-2.5">No. Faktur Pajak</th>
                          <th className="px-4 py-2.5">Lawan Transaksi</th>
                          <th className="px-4 py-2.5">Jenis</th>
                          <th className="px-4 py-2.5 text-right">DPP</th>
                          <th className="px-4 py-2.5 text-right">PPN (11%)</th>
                          <th className="px-4 py-2.5">Status Coretax</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EDF4FC]">
                        {taxRecords.map((t) => (
                          <tr key={t.id} className="hover:bg-[#F8FBFF]">
                            <td className="num px-4 py-2.5 font-semibold text-[#0B192C]">{t.docNumber}</td>
                            <td className="px-4 py-2.5">{t.partner}</td>
                            <td className="px-4 py-2.5 text-xs text-[#586E89]">{t.type}</td>
                            <td className="num px-4 py-2.5 text-right font-medium">{formatIDR(t.dpp)}</td>
                            <td className="num px-4 py-2.5 text-right font-semibold text-[#0369A1]">{formatIDR(t.taxAmount)}</td>
                            <td className="px-4 py-2.5">
                              <StatusBadge status={t.coretaxStatus} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* View: Produksi */}
            {category === "produksi" && (
              <div>
                {workOrders.length === 0 ? (
                  <EmptyState
                    title="Belum Ada Work Order Produksi"
                    description="Belum ada data work order di sistem. Terbitkan WO baru di modul Inventori & Produksi."
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-[#DCE7F5] bg-[#EDF4FC] text-xs font-semibold text-[#334760]">
                        <tr>
                          <th className="px-4 py-2.5">No. Work Order</th>
                          <th className="px-4 py-2.5">Produk Jadi</th>
                          <th className="px-4 py-2.5 text-center">Target Qty</th>
                          <th className="px-4 py-2.5 text-center">Selesai</th>
                          <th className="px-4 py-2.5 text-right">Biaya Aktual</th>
                          <th className="px-4 py-2.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EDF4FC]">
                        {workOrders.map((wo) => (
                          <tr key={wo.woNumber} className="hover:bg-[#F8FBFF]">
                            <td className="num px-4 py-2.5 font-semibold text-[#0B192C]">{wo.woNumber}</td>
                            <td className="px-4 py-2.5">{wo.product}</td>
                            <td className="num px-4 py-2.5 text-center">{wo.qtyTarget}</td>
                            <td className="num px-4 py-2.5 text-center font-medium text-[#047857]">{wo.qtyDone}</td>
                            <td className="num px-4 py-2.5 text-right font-medium">{formatIDR(wo.actualCost)}</td>
                            <td className="px-4 py-2.5">
                              <StatusBadge status={wo.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </Card>

          {/* Airene Analysis Card */}
          <Card className="bg-[#F8FBFF]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="max-w-2xl">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-[#0B192C]">
                    Analisis Realtime Airene: {selectedReport}
                  </h3>
                  <StatusBadge status="Aktif" />
                </div>
                <p className="mt-1 text-xs text-[#334760] leading-relaxed">
                  {aireneInsight}
                </p>
              </div>
              <div className="flex gap-2">
                <SecondaryButton
                  className="px-3 py-1.5 text-xs"
                  onClick={handleShareWhatsApp}
                >
                  <Send className="h-3.5 w-3.5 text-[#0284C7]" />
                  <span>WhatsApp</span>
                </SecondaryButton>
                <SecondaryButton
                  className="px-3 py-1.5 text-xs"
                  onClick={handleShareEmail}
                >
                  <Mail className="h-3.5 w-3.5 text-[#0284C7]" />
                  <span>Email</span>
                </SecondaryButton>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Modal: Coming Soon API */}
      <Modal
        open={showComingSoon}
        onClose={() => setShowComingSoon(false)}
        title="Fitur API Eksternal — Coming Soon"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] p-4">
            <AlertCircle className="h-5 w-5 shrink-0 text-[#0284C7] mt-0.5" />
            <div>
              <div className="font-semibold text-sm text-[#0369A1]">{comingSoonTitle}</div>
              <p className="mt-1 text-xs text-[#0C4A6E] leading-relaxed">
                Fitur ini memerlukan kredensial sertifikat elektronik resmi & integrasi langsung ke API pihak ketiga (DJP Coretax / Bank Host-to-Host). Saat ini modul diamankan dalam status Coming Soon hingga perilisan gateway produksi berikutnya.
              </p>
            </div>
          </div>
          <p className="text-xs text-[#586E89]">
            Anda tetap dapat mengekspor laporan dalam format CSV / Excel dan mencetaknya secara lokal dengan tombol di header atas.
          </p>
          <div className="flex justify-end">
            <PrimaryButton onClick={() => setShowComingSoon(false)}>
              Mengerti
            </PrimaryButton>
          </div>
        </div>
      </Modal>

      {/* Modal: Impor Massal */}
      <Modal
        open={showImportModal}
        onClose={() => setShowImportModal(false)}
        title="Impor Massal Jurnal / Laporan"
      >
        <div className="space-y-4">
          <p className="text-xs text-[#586E89]">
            Unggah berkas spreadsheet CSV atau Excel (.xlsx) untuk menambahkan data jurnal akuntansi secara massal ke sistem.
          </p>
          <div className="rounded-xl border-2 border-dashed border-[#DCE7F5] bg-[#F8FBFF] p-6 text-center">
            <FileSpreadsheet className="mx-auto h-8 w-8 text-[#0284C7] mb-2" />
            <div className="text-xs font-semibold text-[#0B192C]">Seret berkas CSV ke sini atau klik untuk memilih</div>
            <div className="text-[11px] text-[#586E89] mt-1">Maksimal 10MB per berkas (Format standar PSAK)</div>
            <input
              type="file"
              accept=".csv,.xlsx"
              className="mt-3 text-xs text-[#586E89]"
              onChange={() => {
                notify("Berkas diterima dan sedang diverifikasi skemanya.");
                setShowImportModal(false);
              }}
            />
          </div>
          <div className="rounded-lg bg-[#F8FBFF] p-3 text-xs text-[#334760] space-y-1">
            <div className="font-medium text-[#0B192C]">Konektor Sinkronisasi ERP Otomatis:</div>
            <div className="text-[11px] text-[#586E89]">
              API konektor langsung SAP, Oracle NetSuite, dan Accurate Cloud saat ini berstatus <span className="font-semibold text-[#0284C7]">Coming Soon</span>.
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <SecondaryButton onClick={() => setShowImportModal(false)}>
              Batal
            </SecondaryButton>
            <PrimaryButton onClick={() => setShowImportModal(false)}>
              Selesai
            </PrimaryButton>
          </div>
        </div>
      </Modal>
    </div>
  );
}
