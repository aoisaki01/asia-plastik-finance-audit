"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { onValue, ref, remove } from "firebase/database";
import {
  Activity,
  Download,
  Eye,
  PlusCircle,
  Pencil,
  Trash2,
  Upload,
  Layers,
  Bot,
  ShieldAlert,
  Search,
  Filter,
  User,
  ArrowUpRight,
  RefreshCw,
} from "lucide-react";
import { db } from "@/lib/firebase";
import { useAuth } from "@/components/AuthProvider";
import { useAppContext } from "@/components/AppShell";
import {
  PageHeader,
  Card,
  StatTile,
  PrimaryButton,
  SecondaryButton,
} from "@/components/ui/Primitives";
import type {
  SystemActivityLog,
  ActivityActionType,
} from "@/lib/activity-logger";

const ACTION_BADGE_META: Record<
  ActivityActionType,
  { label: string; cls: string; icon: React.ComponentType<{ className?: string }> }
> = {
  VIEW: {
    label: "Lihat",
    cls: "bg-sky-50 text-sky-700 border-sky-200",
    icon: Eye,
  },
  CREATE: {
    label: "Tambah",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: PlusCircle,
  },
  UPDATE: {
    label: "Ubah",
    cls: "bg-amber-50 text-amber-700 border-amber-200",
    icon: Pencil,
  },
  DELETE: {
    label: "Hapus",
    cls: "bg-rose-50 text-rose-700 border-rose-200",
    icon: Trash2,
  },
  DOWNLOAD: {
    label: "Unduh",
    cls: "bg-teal-50 text-teal-700 border-teal-200",
    icon: Download,
  },
  IMPORT: {
    label: "Impor",
    cls: "bg-indigo-50 text-indigo-700 border-indigo-200",
    icon: Upload,
  },
  WORKSPACE: {
    label: "Versi",
    cls: "bg-purple-50 text-purple-700 border-purple-200",
    icon: Layers,
  },
  AI: {
    label: "Nala AI",
    cls: "bg-cyan-50 text-cyan-700 border-cyan-200",
    icon: Bot,
  },
  AUTH: {
    label: "Auth",
    cls: "bg-slate-100 text-slate-700 border-slate-200",
    icon: User,
  },
};

function getRoleBadgeClass(role: string): string {
  switch (role) {
    case "Owner":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "Finance Manager":
      return "bg-indigo-50 text-indigo-700 border-indigo-200";
    case "Accounting Staff":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "Staff Gudang":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "Restricted Banker":
      return "bg-slate-100 text-slate-700 border-slate-200";
    default:
      return "bg-slate-50 text-slate-600 border-slate-200";
  }
}

export default function LogAktivitasPage() {
  const { authorizedRecord } = useAuth();
  const { notify, confirmAction } = useAppContext();
  const userRole = authorizedRecord?.role;
  const isOwner = userRole === "Owner";

  const [logs, setLogs] = useState<SystemActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [actionFilter, setActionFilter] = useState<string>("semua");
  const [roleFilter, setRoleFilter] = useState<string>("semua");
  const [userFilter, setUserFilter] = useState<string>("semua");
  const [workspaceFilter, setWorkspaceFilter] = useState<string>("semua");

  useEffect(() => {
    if (!isOwner) {
      setLoading(false);
      return;
    }

    const logsRef = ref(db, "system_activity_logs");
    const unsub = onValue(
      logsRef,
      (snap) => {
        if (snap.exists()) {
          const val = snap.val();
          const list: SystemActivityLog[] = Object.entries(val || {})
            .map(([id, item]: [string, any]) => ({
              id,
              timestamp: item?.timestamp || "",
              timeWib: item?.timeWib || "-",
              userName: item?.userName || "Pengguna",
              userEmail: item?.userEmail || "-",
              userRole: item?.userRole || "Unknown",
              actionType: (item?.actionType || "VIEW") as ActivityActionType,
              module: item?.module || "Sistem",
              workspaceId: item?.workspaceId || "default",
              workspaceName: item?.workspaceName || "Data Utama",
              description: item?.description || "-",
              target: item?.target,
            }))
            .sort((a, b) => (b.timestamp || "").localeCompare(a.timestamp || ""));
          setLogs(list);
        } else {
          setLogs([]);
        }
        setLoading(false);
      },
      () => {
        setLoading(false);
      }
    );

    return () => unsub();
  }, [isOwner]);

  // Unique filter values
  const uniqueUsers = useMemo(() => {
    const map = new Map<string, string>();
    logs.forEach((l) => {
      if (l.userEmail && l.userEmail !== "-") {
        map.set(l.userEmail, l.userName || l.userEmail);
      }
    });
    return Array.from(map.entries());
  }, [logs]);

  const uniqueWorkspaces = useMemo(() => {
    const set = new Set<string>();
    logs.forEach((l) => {
      if (l.workspaceName) set.add(l.workspaceName);
    });
    return Array.from(set);
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((l) => {
      if (actionFilter !== "semua" && l.actionType !== actionFilter) return false;
      if (roleFilter !== "semua" && l.userRole !== roleFilter) return false;
      if (userFilter !== "semua" && l.userEmail !== userFilter) return false;
      if (workspaceFilter !== "semua" && l.workspaceName !== workspaceFilter) return false;
      if (q) {
        const hay = `${l.userName} ${l.userEmail} ${l.userRole} ${l.module} ${l.description} ${l.target || ""} ${l.workspaceName} ${l.timeWib}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [logs, searchQuery, actionFilter, roleFilter, userFilter, workspaceFilter]);

  const stats = useMemo(() => {
    const views = logs.filter((l) => l.actionType === "VIEW").length;
    const cruds = logs.filter((l) =>
      ["CREATE", "UPDATE", "DELETE"].includes(l.actionType)
    ).length;
    const exportsImports = logs.filter((l) =>
      ["DOWNLOAD", "IMPORT"].includes(l.actionType)
    ).length;
    return { total: logs.length, views, cruds, exportsImports };
  }, [logs]);

  const handleExportCsv = () => {
    const headers = [
      "Waktu (WIB)",
      "Pengguna",
      "Email",
      "Role",
      "Aksi",
      "Modul",
      "Versi Data",
      "Rincian Aktivitas",
      "Target",
    ];
    const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = filteredLogs.map((l) =>
      [
        l.timeWib,
        l.userName,
        l.userEmail,
        l.userRole,
        l.actionType,
        l.module,
        l.workspaceName,
        l.description,
        l.target || "",
      ]
        .map(esc)
        .join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `AsiaPlastik_Log_Aktivitas_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify(`Berhasil mengunduh ${filteredLogs.length} baris Log Aktivitas ke CSV.`);
  };

  const handleClearLogs = () => {
    confirmAction({
      title: "Bersihkan Seluruh Log Aktivitas?",
      message:
        "Seluruh riwayat log aktivitas pengguna akan dihapus permanen dari database. Pastikan Anda sudah mengunduh cadangan CSV jika diperlukan.",
      confirmText: "Ya, Bersihkan Log",
      cancelText: "Batal",
      isDanger: true,
      onConfirm: async () => {
        try {
          await remove(ref(db, "system_activity_logs"));
          notify("Seluruh riwayat Log Aktivitas berhasil dibersihkan.");
        } catch {
          notify("Gagal membersihkan Log Aktivitas.");
        }
      },
    });
  };

  if (!isOwner) {
    return (
      <div className="mx-auto mt-12 max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-500/20">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-base font-bold text-slate-900">
          Akses Khusus Pemilik (Owner)
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
          Halaman <strong>Log Aktivitas Sistem</strong> hanya dapat dilihat oleh pemegang peran{" "}
          <span className="font-semibold text-blue-600">Owner</span>. Peran Anda saat ini:{" "}
          <span className="font-semibold text-slate-700">{userRole || "-"}</span>.
        </p>
        <Link
          href="/"
          className="mt-5 inline-block rounded-full bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition-colors"
        >
          Kembali ke Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Log Aktivitas"
        description="Riwayat aktivitas pengguna di sistem (buka halaman, ubah data, unduh/impor, pindah versi, dan AI). Khusus Owner."
        actions={
          <div className="flex items-center gap-2">
            <SecondaryButton onClick={handleExportCsv} disabled={filteredLogs.length === 0}>
              <Download className="h-3.5 w-3.5" />
              <span>Unduh Log CSV</span>
            </SecondaryButton>
            {logs.length > 0 && (
              <button
                type="button"
                onClick={handleClearLogs}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Bersihkan</span>
              </button>
            )}
          </div>
        }
      />

      {/* KPI Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile
          label="Total Aktivitas"
          value={stats.total.toLocaleString("id-ID")}
          subtext="Semua pengguna"
          tone="sky"
        />
        <StatTile
          label="Operasi CRUD (Tambah/Ubah/Hapus)"
          value={stats.cruds.toLocaleString("id-ID")}
          subtext="Perubahan data di seluruh modul"
          tone="positive"
        />
        <StatTile
          label="Aktivitas Lihat (Halaman / Dokumen)"
          value={stats.views.toLocaleString("id-ID")}
          subtext="Kunjungan modul & dokumen"
        />
        <StatTile
          label="Unduh & Impor Database"
          value={stats.exportsImports.toLocaleString("id-ID")}
          subtext="Ekspor SQL/Excel/JSON & Impor"
          tone="warning"
        />
      </div>

      {/* Main Filter & Activity Table */}
      <Card padding={false}>
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama pengguna, email, modul, dokumen, atau aktivitas..."
              className="w-full rounded-xl border border-slate-200 bg-white py-1.5 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="semua">Semua Aksi</option>
            <option value="VIEW">Lihat (VIEW)</option>
            <option value="CREATE">Tambah (CREATE)</option>
            <option value="UPDATE">Ubah (UPDATE)</option>
            <option value="DELETE">Hapus (DELETE)</option>
            <option value="DOWNLOAD">Unduh (DOWNLOAD)</option>
            <option value="IMPORT">Impor (IMPORT)</option>
            <option value="WORKSPACE">Versi Data (WORKSPACE)</option>
            <option value="AI">Nala AI</option>
          </select>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="semua">Semua Role</option>
            <option value="Owner">Owner</option>
            <option value="Finance Manager">Finance Manager</option>
            <option value="Accounting Staff">Accounting Staff</option>
            <option value="Staff Gudang">Staff Gudang</option>
            <option value="Restricted Banker">Restricted Banker</option>
          </select>

          <select
            value={userFilter}
            onChange={(e) => setUserFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none max-w-[180px]"
          >
            <option value="semua">Semua Pengguna</option>
            {uniqueUsers.map(([email, name]) => (
              <option key={email} value={email}>
                {name} ({email})
              </option>
            ))}
          </select>

          <select
            value={workspaceFilter}
            onChange={(e) => setWorkspaceFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none max-w-[160px]"
          >
            <option value="semua">Semua Versi</option>
            {uniqueWorkspaces.map((ws) => (
              <option key={ws} value={ws}>
                {ws}
              </option>
            ))}
          </select>

          {(searchQuery ||
            actionFilter !== "semua" ||
            roleFilter !== "semua" ||
            userFilter !== "semua" ||
            workspaceFilter !== "semua") && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setActionFilter("semua");
                setRoleFilter("semua");
                setUserFilter("semua");
                setWorkspaceFilter("semua");
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Waktu (WIB)</th>
                <th className="px-5 py-3">Pengguna & Role</th>
                <th className="px-5 py-3">Aksi</th>
                <th className="px-5 py-3">Modul & Versi</th>
                <th className="px-5 py-3">Rincian Aktivitas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                    Memuat log aktivitas real-time...
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-slate-400">
                    <Activity className="h-6 w-6 mx-auto mb-2 text-slate-300" />
                    <div className="font-semibold text-slate-600">
                      Belum ada aktivitas yang cocok dengan filter
                    </div>
                    <p className="text-[11px] mt-0.5">
                      Setiap kunjungan halaman, CRUD, unduh/impor database, dan prompt AI akan
                      langsung tercatat di sini secara otomatis.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredLogs.slice(0, 300).map((item) => {
                  const meta = ACTION_BADGE_META[item.actionType] || ACTION_BADGE_META.VIEW;
                  const ActionIcon = meta.icon;
                  const isLinkTarget =
                    item.target &&
                    (item.target.startsWith("/") ||
                      /^(?:INV|PO|PR|SJ|DO|EXP|SPK|WO|BG)-/i.test(item.target));
                  const targetHref = item.target?.startsWith("/")
                    ? item.target
                    : item.target
                    ? `/dokumen?id=${encodeURIComponent(item.target)}`
                    : null;

                  return (
                    <tr
                      key={item.id || item.timestamp}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="px-5 py-3.5 whitespace-nowrap font-mono text-[11px] text-slate-500">
                        {item.timeWib}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-slate-900">{item.userName}</div>
                        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                          <span className="text-[11px] text-slate-400">{item.userEmail}</span>
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.2 text-[10px] font-bold ${getRoleBadgeClass(
                              item.userRole
                            )}`}
                          >
                            {item.userRole}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.cls}`}
                        >
                          <ActionIcon className="h-3 w-3" />
                          <span>{meta.label}</span>
                        </span>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="font-semibold text-slate-800">{item.module}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          Versi: {item.workspaceName}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 max-w-md">
                        <div className="text-slate-700 leading-relaxed">{item.description}</div>
                        {item.target && (
                          <div className="mt-1">
                            {isLinkTarget && targetHref ? (
                              <Link
                                href={targetHref}
                                className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-mono font-semibold text-blue-700 hover:bg-blue-100 transition-colors"
                              >
                                <span>{item.target}</span>
                                <ArrowUpRight className="h-2.5 w-2.5" />
                              </Link>
                            ) : (
                              <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-mono text-slate-600">
                                {item.target}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {filteredLogs.length > 300 && (
          <div className="px-5 py-2.5 border-t border-slate-100 bg-slate-50/50 text-[11px] text-slate-500 text-center">
            Menampilkan 300 aktivitas terbaru dari total {filteredLogs.length} hasil. Gunakan filter
            atau tombol Unduh Log CSV untuk melihat semuanya.
          </div>
        )}
      </Card>
    </div>
  );
}
