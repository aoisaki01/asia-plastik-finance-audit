"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  CreditCard,
  Wallet,
  Percent,
  CheckCircle2,
  Clock,
  AlertCircle,
  ArrowRight,
  Info,
} from "lucide-react";
import { Modal, PrimaryButton, SecondaryButton } from "@/components/ui/Primitives";
import { formatIDR } from "@/lib/format";
import type { BankAccount } from "@/data/mock-data";

export interface PaymentConfirmData {
  amount: number;
  accountId: string;
  note: string;
  newPaid: number;
  remainingAfter: number;
  nextStatus: "Lunas" | "Terbayar Sebagian" | "Belum Dibayar";
}

interface PaymentModalProps {
  open: boolean;
  onClose: () => void;
  docNumber: string;
  partyName: string;
  partyRole?: string; // "Pelanggan", "Vendor", atau "Pemasok"
  direction: "in" | "out"; // "in" = terima dari customer, "out" = bayar ke vendor
  total: number;
  alreadyPaid: number;
  bankAccounts: BankAccount[];
  initialNote?: string;
  onConfirm: (data: PaymentConfirmData) => void;
}

export function PaymentModal({
  open,
  onClose,
  docNumber,
  partyName,
  partyRole = "Rekanan",
  direction,
  total,
  alreadyPaid,
  bankAccounts,
  initialNote = "",
  onConfirm,
}: PaymentModalProps) {
  const currentRemaining = useMemo(
    () => Math.max(0, total - alreadyPaid),
    [total, alreadyPaid]
  );

  const [paymentMode, setPaymentMode] = useState<"full" | "partial">("partial");
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payAccountId, setPayAccountId] = useState<string>("");
  const [payNote, setPayNote] = useState<string>(initialNote);
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);

  // Initialize or reset state when modal opens
  useEffect(() => {
    if (open) {
      // Default: If already partially paid, suggest remaining. If not yet paid, suggest DP 30% or full.
      if (alreadyPaid > 0) {
        setPaymentMode("partial");
        setPayAmount(currentRemaining);
        setSelectedPreset("remaining");
      } else {
        setPaymentMode("partial");
        const defaultDp = Math.round(total * 0.3);
        setPayAmount(defaultDp > 0 ? defaultDp : currentRemaining);
        setSelectedPreset("dp30");
      }
      setPayNote(initialNote || "");
    }
  }, [open, total, alreadyPaid, currentRemaining, initialNote]);

  // Derived calculations
  const actualPay = Math.min(Math.max(0, payAmount), currentRemaining);
  const newPaid = alreadyPaid + actualPay;
  const remainingAfter = Math.max(0, total - newPaid);
  const progressBefore = total > 0 ? Math.round((alreadyPaid / total) * 100) : 0;
  const progressAfter = total > 0 ? Math.round((newPaid / total) * 100) : 0;
  const nextStatus: "Lunas" | "Terbayar Sebagian" | "Belum Dibayar" =
    newPaid >= total ? "Lunas" : newPaid > 0 ? "Terbayar Sebagian" : "Belum Dibayar";

  // Check bank balance if paying out
  const selectedAccount = useMemo(
    () => bankAccounts.find((a) => a.id === payAccountId),
    [bankAccounts, payAccountId]
  );
  const isInsufficientFund =
    direction === "out" &&
    selectedAccount &&
    selectedAccount.balanceBank < actualPay;

  // Preset button handler
  const handleApplyPreset = (presetId: string, calcAmount: number, label: string) => {
    setSelectedPreset(presetId);
    setPaymentMode(calcAmount >= currentRemaining ? "full" : "partial");
    setPayAmount(calcAmount);

    // Auto suggest smart note if note is empty or previously generated
    if (!payNote || payNote.startsWith("Pembayaran DP") || payNote.startsWith("Pelunasan") || payNote.startsWith("Termin")) {
      if (calcAmount >= currentRemaining) {
        setPayNote(`Pelunasan sisa tagihan ${docNumber} (${partyName})`);
      } else {
        setPayNote(`Pembayaran ${label} ${docNumber} (${partyName})`);
      }
    }
  };

  const handleModeSwitch = (mode: "full" | "partial") => {
    setPaymentMode(mode);
    if (mode === "full") {
      setPayAmount(currentRemaining);
      setSelectedPreset("remaining");
      if (!payNote || payNote.startsWith("Pembayaran DP") || payNote.startsWith("Termin")) {
        setPayNote(`Pelunasan penuh tagihan ${docNumber} (${partyName})`);
      }
    } else {
      setSelectedPreset(null);
      // default 50% of remaining if switching to partial
      const half = Math.round(currentRemaining / 2);
      setPayAmount(half > 0 ? half : currentRemaining);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (actualPay <= 0) return;
    if (isInsufficientFund) return;

    onConfirm({
      amount: actualPay,
      accountId: payAccountId,
      note: payNote.trim(),
      newPaid,
      remainingAfter,
      nextStatus,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Catat Pembayaran — ${docNumber}`}
      subtitle={`${partyRole}: ${partyName} · Fasilitas Pembayaran Parsial (DP / Termin) & Pelunasan`}
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {/* Ringkasan Status Tagihan Saat Ini */}
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 block">
                Total Tagihan
              </span>
              <span className="font-mono text-xs font-bold text-slate-900 block mt-0.5">
                {formatIDR(total)}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700 block">
                Sudah Terbayar
              </span>
              <span className="font-mono text-xs font-bold text-emerald-700 block mt-0.5">
                {formatIDR(alreadyPaid)}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-700 block">
                Sisa Tagihan
              </span>
              <span className="font-mono text-xs font-extrabold text-blue-700 block mt-0.5">
                {formatIDR(currentRemaining)}
              </span>
            </div>
          </div>

          {/* Progress Bar Pelunasan */}
          <div>
            <div className="flex justify-between items-center text-[10px] text-slate-500 mb-1">
              <span>Progress Pembayaran:</span>
              <span className="font-semibold text-slate-700">
                {progressBefore}% → {progressAfter}%
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden relative">
              {/* Existing paid bar */}
              <div
                className="absolute top-0 bottom-0 left-0 bg-slate-400"
                style={{ width: `${Math.min(100, progressBefore)}%` }}
              />
              {/* New addition preview bar */}
              <div
                className="absolute top-0 bottom-0 left-0 bg-emerald-500 transition-all duration-300"
                style={{ width: `${Math.min(100, progressAfter)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Pilihan Mode Pembayaran (Parsial vs Pelunasan Penuh) */}
        <div>
          <label className="text-xs font-bold text-slate-800 block mb-1.5">
            Pilih Skema Pembayaran
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleModeSwitch("partial")}
              className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                paymentMode === "partial"
                  ? "border-blue-600 bg-blue-50/80 text-blue-700 shadow-2xs"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Percent className="h-3.5 w-3.5" />
              <span>Bayar Parsial (DP / Termin)</span>
            </button>

            <button
              type="button"
              onClick={() => handleModeSwitch("full")}
              className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                paymentMode === "full"
                  ? "border-emerald-600 bg-emerald-50/80 text-emerald-800 shadow-2xs"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Pelunasan Penuh (100%)</span>
            </button>
          </div>
        </div>

        {/* Quick Presets untuk Pembayaran Parsial */}
        {paymentMode === "partial" && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-600">
                Pilihan Cepat Nominal Parsial:
              </span>
              <span className="text-[10px] text-slate-400">Pilih atau isi manual</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() =>
                  handleApplyPreset(
                    "dp20",
                    Math.min(currentRemaining, Math.round(total * 0.2)),
                    "DP 20%"
                  )
                }
                className={`px-2 py-1.5 rounded-lg border text-[11px] font-medium transition-colors text-center cursor-pointer ${
                  selectedPreset === "dp20"
                    ? "border-blue-600 bg-blue-600 text-white font-bold"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                DP 20%
              </button>

              <button
                type="button"
                onClick={() =>
                  handleApplyPreset(
                    "dp30",
                    Math.min(currentRemaining, Math.round(total * 0.3)),
                    "DP 30%"
                  )
                }
                className={`px-2 py-1.5 rounded-lg border text-[11px] font-medium transition-colors text-center cursor-pointer ${
                  selectedPreset === "dp30"
                    ? "border-blue-600 bg-blue-600 text-white font-bold"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                DP 30%
              </button>

              <button
                type="button"
                onClick={() =>
                  handleApplyPreset(
                    "dp50",
                    Math.min(currentRemaining, Math.round(total * 0.5)),
                    "Termin 50%"
                  )
                }
                className={`px-2 py-1.5 rounded-lg border text-[11px] font-medium transition-colors text-center cursor-pointer ${
                  selectedPreset === "dp50"
                    ? "border-blue-600 bg-blue-600 text-white font-bold"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                Termin 50%
              </button>

              <button
                type="button"
                onClick={() =>
                  handleApplyPreset("remaining", currentRemaining, "Pelunasan Penuh")
                }
                className={`px-2 py-1.5 rounded-lg border text-[11px] font-medium transition-colors text-center cursor-pointer ${
                  selectedPreset === "remaining"
                    ? "border-blue-600 bg-blue-600 text-white font-bold"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                Sisa 100%
              </button>
            </div>
          </div>
        )}

        {/* Input Nominal Pembayaran */}
        <div>
          <label className="text-xs font-semibold text-slate-700 block mb-1">
            Nominal yang {direction === "in" ? "Diterima" : "Dibayarkan"} (IDR) *
          </label>
          <div className="relative">
            <span className="absolute left-3 top-2 text-xs font-bold text-slate-400">
              Rp
            </span>
            <input
              type="number"
              required
              min={1}
              max={currentRemaining}
              value={payAmount || ""}
              onChange={(e) => {
                setSelectedPreset(null);
                const val = Number(e.target.value) || 0;
                setPayAmount(val);
                if (val >= currentRemaining) {
                  setPaymentMode("full");
                } else {
                  setPaymentMode("partial");
                }
              }}
              className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs font-mono font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
              placeholder="0"
            />
          </div>
          <div className="flex justify-between items-center text-[10px] text-slate-500 mt-1">
            <span>Terbilang: {formatIDR(payAmount)}</span>
            <span className="text-slate-400">Maksimal: {formatIDR(currentRemaining)}</span>
          </div>
        </div>

        {/* Live Simulation Card: Status Setelah Transaksi */}
        <div className="rounded-xl border border-indigo-100 bg-gradient-to-r from-indigo-50/60 to-blue-50/40 p-3 space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-indigo-900">
            <Info className="h-3.5 w-3.5 text-indigo-600" />
            <span>Simulasi Dampak Pembayaran Ini:</span>
          </div>
          <div className="flex items-center justify-between text-xs pt-1 border-t border-indigo-200/50">
            <span className="text-slate-600">Sisa Tagihan Setelah Ini:</span>
            <span
              className={`font-mono font-bold ${
                remainingAfter === 0 ? "text-emerald-600" : "text-indigo-700"
              }`}
            >
              {formatIDR(remainingAfter)}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-600">Status Dokumen Berikutnya:</span>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                nextStatus === "Lunas"
                  ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                  : "bg-indigo-100 text-indigo-800 border-indigo-300"
              }`}
            >
              {nextStatus === "Lunas" ? (
                <>
                  <CheckCircle2 className="h-3 w-3" />
                  <span>Lunas (100%)</span>
                </>
              ) : (
                <>
                  <Clock className="h-3 w-3" />
                  <span>Terbayar Sebagian ({progressAfter}%)</span>
                </>
              )}
            </span>
          </div>
        </div>

        {/* Pilih Rekening Kas / Bank */}
        <div>
          <label className="text-xs font-semibold text-slate-700 block mb-1">
            {direction === "in"
              ? "Pilih Rekening Penerima (Kas / Bank)"
              : "Pilih Rekening Sumber Dana (Kas / Bank)"}
          </label>
          <select
            value={payAccountId}
            onChange={(e) => setPayAccountId(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
          >
            <option value="">-- Catat Transaksi Saja (Tanpa Potong/Tambah Rekening Bank) --</option>
            {bankAccounts.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.code}) — Saldo: {formatIDR(b.balanceBank)}
              </option>
            ))}
          </select>

          {isInsufficientFund && (
            <div className="flex items-center gap-1.5 mt-1.5 text-[11px] text-rose-600 font-semibold">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>
                Saldo rekening tidak mencukupi untuk pembayaran senilai {formatIDR(actualPay)}.
              </span>
            </div>
          )}
        </div>

        {/* Catatan / Keterangan Pembayaran */}
        <div>
          <label className="text-xs font-semibold text-slate-700 block mb-1">
            Catatan / Referensi Bukti Transfer
          </label>
          <input
            type="text"
            value={payNote}
            onChange={(e) => setPayNote(e.target.value)}
            placeholder="Contoh: Transfer termin 1 via BCA ref #89281, DP 30%..."
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
          />
        </div>

        {/* Modal Actions */}
        <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
          <SecondaryButton onClick={onClose}>Batal</SecondaryButton>
          <PrimaryButton
            type="submit"
            disabled={actualPay <= 0 || isInsufficientFund}
            className={
              nextStatus === "Lunas"
                ? "bg-emerald-600 hover:bg-emerald-700"
                : "bg-blue-600 hover:bg-blue-700"
            }
          >
            <CreditCard className="h-3.5 w-3.5" />
            <span>
              {nextStatus === "Lunas" ? "Konfirmasi Pelunasan" : "Konfirmasi Bayar Parsial"} (
              {formatIDR(actualPay)})
            </span>
          </PrimaryButton>
        </div>
      </form>
    </Modal>
  );
}
