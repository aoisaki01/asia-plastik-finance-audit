"use client";

import React, { useEffect, useState } from "react";
import { onValue, ref, remove } from "firebase/database";
import {
  ChevronDown,
  FileCheck2,
  CheckCircle2,
  Clock,
  RotateCcw,
} from "lucide-react";
import { db } from "@/lib/firebase";
import { useAuth } from "@/components/AuthProvider";
import { useAppContext } from "@/components/AppShell";
import { encodeEmailKey } from "@/lib/auth-policy";
import {
  CURRENT_TERMS_VERSION,
  type TermsAgreementRecord,
} from "@/components/TermsGateModal";

export function TermsAgreementStatusCard() {
  const { authorizedUsers, authorizedRecord } = useAuth();
  const { notify, confirmAction } = useAppContext();
  const isOwner = authorizedRecord?.role === "Owner";

  const [expanded, setExpanded] = useState(false);
  const [agreements, setAgreements] = useState<Record<string, TermsAgreementRecord>>({});

  useEffect(() => {
    const agreementsRef = ref(db, "system_terms_agreements");
    const unsub = onValue(
      agreementsRef,
      (snap) => {
        if (snap.exists() && snap.val() && typeof snap.val() === "object") {
          setAgreements(snap.val());
        } else {
          setAgreements({});
        }
      },
      () => {
        setAgreements({});
      }
    );
    return () => unsub();
  }, []);

  const rows = (authorizedUsers || []).map((u) => {
    const key = encodeEmailKey(u.email);
    const rec = agreements[key];
    const hasAgreed =
      Boolean(rec?.agreed) && rec?.termsVersion === CURRENT_TERMS_VERSION;
    return {
      user: u,
      key,
      hasAgreed,
      agreedAtWib: hasAgreed ? rec?.agreedAtWib || "-" : "-",
      termsVersion: hasAgreed ? rec?.termsVersion : "-",
    };
  });

  const agreedCount = rows.filter((r) => r.hasAgreed).length;
  const totalCount = rows.length;

  const handleResetUserAgreement = (email: string, name: string, key: string) => {
    confirmAction({
      title: `Reset Persetujuan Terms untuk ${name}?`,
      message: `Saat ${name} (${email}) membuka aplikasi berikutnya, mereka wajib membaca ulang dan menyetujui Ketentuan & Peraturan (${CURRENT_TERMS_VERSION}).`,
      confirmText: "Ya, Reset",
      cancelText: "Batal",
      isDanger: true,
      onConfirm: async () => {
        try {
          await remove(ref(db, `system_terms_agreements/${key}`));
          notify(`Persetujuan Terms untuk ${name} berhasil direset.`);
        } catch {
          notify("Gagal mereset persetujuan Terms.");
        }
      },
    });
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
      {/* Collapsible Header */}
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50/80 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center shrink-0">
            <FileCheck2 className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-slate-900">
                Status Persetujuan Terms &amp; Regulations
              </h3>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                  agreedCount === totalCount && totalCount > 0
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-amber-50 text-amber-700 border-amber-200"
                }`}
              >
                {agreedCount} / {totalCount} Sudah Setuju
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                {CURRENT_TERMS_VERSION}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Klik untuk melihat daftar pengguna yang sudah atau belum menyetujui ketentuan penggunaan sistem.
            </p>
          </div>
        </div>

        <ChevronDown
          className={`h-4 w-4 text-slate-400 shrink-0 transition-transform duration-200 ${
            expanded ? "rotate-180 text-slate-700" : ""
          }`}
        />
      </button>

      {/* Collapsible Body */}
      {expanded && (
        <div className="border-t border-slate-100 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Pengguna</th>
                <th className="px-5 py-3">Peran</th>
                <th className="px-5 py-3">Status Persetujuan</th>
                <th className="px-5 py-3">Waktu Menyetujui (WIB)</th>
                {isOwner && <th className="px-5 py-3 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.user.email} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3">
                    <div className="font-bold text-slate-900">{r.user.name}</div>
                    <div className="text-[11px] text-slate-400">{r.user.email}</div>
                  </td>
                  <td className="px-5 py-3 font-medium text-slate-700">
                    {r.user.role}
                  </td>
                  <td className="px-5 py-3">
                    {r.hasAgreed ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        <span>Sudah Setuju</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                        <Clock className="h-3 w-3" />
                        <span>Belum Setuju</span>
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3 font-mono text-[11px] text-slate-600">
                    {r.agreedAtWib}
                  </td>
                  {isOwner && (
                    <td className="px-5 py-3 text-right">
                      {r.hasAgreed ? (
                        <button
                          type="button"
                          onClick={() =>
                            handleResetUserAgreement(r.user.email, r.user.name, r.key)
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 transition-colors cursor-pointer"
                          title="Minta pengguna membaca & menyetujui ulang"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Reset</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400">—</span>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
