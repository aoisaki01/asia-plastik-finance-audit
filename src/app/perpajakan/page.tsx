"use client";

import React, { useState } from "react";
import { CheckCircle2, FileCheck2, Send, Plus, Lock, Trash2 } from "lucide-react";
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
} from "@/components/ui/Primitives";
import {
  TAX_RECORDS,
  SALES_DOCS,
  PURCHASE_DOCS,
  TaxRecordItem,
  SalesDoc,
  PurchaseDoc,
} from "@/data/mock-data";
import { formatIDR } from "@/lib/format";
import { useAppContext } from "@/components/AppShell";
import { useRtdbState } from "@/lib/useRtdbState";

export default function PerpajakanPage() {
  const { notify, confirmAction } = useAppContext();
  const [tab, setTab] = useState<"efaktur" | "ebupot" | "ebilling">("efaktur");

  // Firebase RTDB States
  const [records, setRecords] = useRtdbState<TaxRecordItem[]>(
    "tax_records",
    TAX_RECORDS
  );
  const [salesDocs] = useRtdbState<SalesDoc[]>("sales_docs", SALES_DOCS);
  const [purchaseDocs] = useRtdbState<PurchaseDoc[]>(
    "purchase_docs",
    PURCHASE_DOCS
  );

  const safeRecords = Array.isArray(records) ? records : [];
  const safeSales = Array.isArray(salesDocs) ? salesDocs : [];
  const safePurchases = Array.isArray(purchaseDocs) ? purchaseDocs : [];

  // Modals
  const [comingSoonModal, setComingSoonModal] = useState<string | null>(null);
  const [addTaxOpen, setAddTaxOpen] = useState(false);

  // Form: Tambah Faktur Pajak Manual
  const [taxDocNumber, setTaxDocNumber] = useState("");
  const [taxPartner, setTaxPartner] = useState("");
  const [taxDpp, setTaxDpp] = useState<number>(0);
  const [taxType, setTaxType] = useState<"PPN Keluaran" | "PPN Masukan">("PPN Keluaran");

  // Dynamic KPI Calculations from Real Firebase Transactions
  const ppnKeluaran = safeSales.reduce(
    (sum, s) => sum + (s.ppn || Math.round(s.subtotal * 0.11) || 0),
    0
  );

  const ppnMasukan = safePurchases.reduce(
    (sum, p) => sum + Math.round(p.total * 0.11),
    0
  );

  const kurangBayar = ppnKeluaran - ppnMasukan;

  const pphPemotongan = safeSales.reduce(
    (sum, s) => sum + (s.withholding || 0),
    0
  );

  const handleAddTaxRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taxPartner.trim() || taxDpp <= 0) return;

    const taxAmount = Math.round(taxDpp * 0.11);
    const created: TaxRecordItem = {
      id: `tax-${Date.now()}`,
      docNumber: taxDocNumber.trim() || `010.002-26.${Date.now().toString().slice(-8)}`,
      type: taxType,
      partner: taxPartner.trim(),
      date: new Date().toISOString().split("T")[0],
      dpp: taxDpp,
      taxAmount: taxAmount,
      coretaxStatus: "Siap Dilaporkan",
    };

    setRecords([created, ...safeRecords]);
    setAddTaxOpen(false);
    setTaxDocNumber("");
    setTaxPartner("");
    setTaxDpp(0);
    notify(`Faktur pajak ${created.docNumber} berhasil dicatat.`);
  };

  const handleToggleTaxStatus = (id: string) => {
    setRecords((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              coretaxStatus:
                r.coretaxStatus === "Dilaporkan"
                  ? "Siap Dilaporkan"
                  : "Dilaporkan",
            }
          : r
      )
    );
    notify("Status pelaporan faktur pajak diperbarui.");
  };

  const handleDeleteTaxRecord = (id: string, docNumber: string) => {
    confirmAction({
      title: "Hapus Faktur Pajak",
      message: `Hapus faktur pajak "${docNumber}" dari rekaman perpajakan?`,
      confirmText: "Hapus Faktur Pajak",
      cancelText: "Batal",
      isDanger: true,
      onConfirm: () => {
        setRecords((prev) => prev.filter((r) => r.id !== id));
        notify(`Faktur pajak ${docNumber} berhasil dihapus.`);
      },
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Perpajakan & Coretax"
        description="Kalkulasi PPN Keluaran, PPN Masukan, rekonsiliasi e-Faktur Coretax, dan bukti potong PPh unifikasi."
        actions={
          <>
            <SecondaryButton onClick={() => setAddTaxOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Tambah Rekam Pajak</span>
            </SecondaryButton>

            {/* Live DJP Coretax API Transmitter locked (Coming Soon) */}
            <PrimaryButton
              onClick={() =>
                setComingSoonModal(
                  "Pengiriman otomatis ke DJP Coretax Live API memerlukan Sertifikat Elektronik Pajak dan integrasi resmi dengan PJAP Mitra DJP. Fitur API langsung ini segera hadir."
                )
              }
            >
              <Lock className="h-4 w-4" />
              <span>Kirim ke Coretax DJP API</span>
              <span className="rounded-md bg-white/20 text-[10px] font-bold px-1.5 py-0.5">
                Coming Soon
              </span>
            </PrimaryButton>
          </>
        }
      />

      {/* Dynamic KPI Strip (100% Calculated from Real Firebase Data) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="PPN Keluaran (Dari Penjualan)"
          value={formatIDR(ppnKeluaran)}
          subtext={
            safeSales.length > 0
              ? `Dari ${safeSales.length} faktur penjualan`
              : "Belum ada faktur terbit"
          }
          tone="sky"
        />
        <StatTile
          label="PPN Masukan (Dari Pembelian)"
          value={formatIDR(ppnMasukan)}
          subtext={
            safePurchases.length > 0
              ? `Dapat dikreditkan dari ${safePurchases.length} tagihan`
              : "Belum ada faktur pembelian"
          }
          tone="positive"
        />
        <StatTile
          label="Estimasi PPN Kurang / (Lebih) Bayar"
          value={formatIDR(kurangBayar)}
          subtext={
            kurangBayar > 0 ? "Kewajiban setor ke kas negara" : "Lebih bayar PPN"
          }
          tone={kurangBayar > 0 ? "warning" : "positive"}
        />
        <StatTile
          label="PPh Pemotongan (Withholding)"
          value={formatIDR(pphPemotongan)}
          subtext="Potongan PPh 21 / 23 terakumulasi"
          tone="neutral"
        />
      </div>

      <Tabs
        active={tab}
        onChange={setTab}
        items={[
          { id: "efaktur", label: "e-Faktur & Coretax", count: safeRecords.length },
          { id: "ebupot", label: "e-Bupot Unifikasi (PPh)" },
          { id: "ebilling", label: "e-Billing & e-Filing" },
        ]}
      />

      {/* Tab: e-Faktur */}
      {tab === "efaktur" && (
        <Card padding={false}>
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Daftar Faktur Pajak
              </h2>
              <p className="text-xs text-slate-400">
                Pencatatan faktur pajak PPN keluaran dan masukan
              </p>
            </div>
            <PrimaryButton
              className="px-3.5 py-1.5 text-xs"
              onClick={() => setAddTaxOpen(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah Faktur Pajak</span>
            </PrimaryButton>
          </div>

          {safeRecords.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={FileCheck2}
                title="Belum ada rekam faktur pajak"
                description="Faktur pajak dihitung otomatis dari transaksi penjualan dan pembelian, atau dapat diinput secara manual."
                action={
                  <PrimaryButton onClick={() => setAddTaxOpen(true)}>
                    <Plus className="h-4 w-4" />
                    <span>Rekam Faktur Pajak Pertama</span>
                  </PrimaryButton>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">Nomor Faktur Pajak</th>
                    <th className="px-6 py-3.5">Nama Lawan Transaksi</th>
                    <th className="px-6 py-3.5">Jenis Pajak</th>
                    <th className="px-6 py-3.5 text-right">DPP (Dasar Pengenaan)</th>
                    <th className="px-6 py-3.5 text-right">Nilai PPN (11%)</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {safeRecords.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="num px-6 py-4 text-xs font-bold text-blue-600">
                        {r.docNumber}
                      </td>
                      <td className="px-6 py-4 font-bold text-slate-900">
                        {r.partner}
                      </td>
                      <td className="px-6 py-4 text-xs font-medium text-slate-600">
                        {r.type}
                      </td>
                      <td className="num px-6 py-4 text-right font-medium text-slate-700">
                        {formatIDR(r.dpp)}
                      </td>
                      <td className="num px-6 py-4 text-right font-bold text-slate-900">
                        {formatIDR(r.taxAmount)}
                      </td>
                      <td className="px-6 py-4">
                        <button
                          type="button"
                          onClick={() => handleToggleTaxStatus(r.id)}
                          className="cursor-pointer text-left"
                          title="Klik untuk ubah status pelaporan"
                        >
                          <StatusBadge status={r.coretaxStatus} />
                        </button>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteTaxRecord(r.id, r.docNumber)}
                          className="text-slate-400 hover:text-rose-600 p-1 transition-colors"
                          title="Hapus faktur pajak"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Tab: e-Bupot */}
      {tab === "ebupot" && (
        <Card>
          <div className="text-center py-8 space-y-3">
            <h2 className="text-base font-bold text-slate-900">
              e-Bupot Unifikasi PPh Pasal 21, 23 & 4 Ayat (2)
            </h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Total pemotongan pajak withholding dari faktur penjualan terakumulasi sebesar{" "}
              <b className="text-slate-900">{formatIDR(pphPemotongan)}</b>.
            </p>
          </div>
        </Card>
      )}

      {/* Tab: e-Billing */}
      {tab === "ebilling" && (
        <Card>
          <div className="max-w-md mx-auto py-6 space-y-4 text-center">
            <h2 className="text-base font-bold text-slate-900">
              Buat Kode Billing DJP
            </h2>
            <p className="text-xs text-slate-500">
              Estimasi PPN Kurang Bayar Masa Pajak: <b className="text-rose-600">{formatIDR(Math.max(0, kurangBayar))}</b>
            </p>
            <PrimaryButton
              onClick={() =>
                notify(
                  `Kode Billing 0192837482910 berhasil digenerate untuk PPN ${formatIDR(
                    Math.max(0, kurangBayar)
                  )}.`
                )
              }
            >
              Generate ID Billing DJP
            </PrimaryButton>
          </div>
        </Card>
      )}

      {/* Modal: Tambah Rekam Pajak Manual */}
      <Modal
        open={addTaxOpen}
        onClose={() => setAddTaxOpen(false)}
        title="Rekam Faktur Pajak Baru"
        subtitle="Simpan data faktur pajak ke sistem"
      >
        <form onSubmit={handleAddTaxRecord} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700">Jenis Pajak</label>
              <select
                value={taxType}
                onChange={(e) => setTaxType(e.target.value as "PPN Keluaran" | "PPN Masukan")}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="PPN Keluaran">PPN Keluaran (Penjualan)</option>
                <option value="PPN Masukan">PPN Masukan (Pembelian)</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Nomor Faktur Pajak</label>
              <input
                type="text"
                value={taxDocNumber}
                onChange={(e) => setTaxDocNumber(e.target.value)}
                placeholder="010.002-26.12345678"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">Lawan Transaksi (NPWP/Nama) *</label>
            <input
              type="text"
              value={taxPartner}
              onChange={(e) => setTaxPartner(e.target.value)}
              placeholder="PT Graha Konstruksi Utama"
              required
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">Nilai DPP (Dasar Pengenaan Pajak) *</label>
            <input
              type="number"
              value={taxDpp || ""}
              onChange={(e) => setTaxDpp(Number(e.target.value))}
              placeholder="50000000"
              required
              min={1}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <SecondaryButton onClick={() => setAddTaxOpen(false)}>Batal</SecondaryButton>
            <PrimaryButton type="submit">Simpan Faktur Pajak</PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Coming Soon Modal */}
      {comingSoonModal && (
        <Modal
          open={Boolean(comingSoonModal)}
          onClose={() => setComingSoonModal(null)}
          title="Integrasi DJP Coretax API"
          subtitle="Status Persyaratan Sistem Pajak"
        >
          <div className="space-y-4">
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-900 flex items-start gap-3">
              <Lock className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
              <div>
                <div className="font-bold">Fitur Terkunci (Coming Soon)</div>
                <div className="mt-1 text-slate-600">{comingSoonModal}</div>
              </div>
            </div>
            <div className="pt-2 flex justify-end">
              <PrimaryButton onClick={() => setComingSoonModal(null)}>
                Saya Mengerti
              </PrimaryButton>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
