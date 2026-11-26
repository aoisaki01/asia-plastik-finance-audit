"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Layers,
  ChevronDown,
  Plus,
  Check,
  Pencil,
  Trash2,
  Sparkles,
  AlertTriangle,
  Loader2,
  Download,
  Upload,
  Database,
  FileSpreadsheet,
  FileJson,
} from "lucide-react";
import {
  useWorkspace,
  WORKSPACE_COLORS,
  type DataWorkspace,
} from "@/components/WorkspaceProvider";
import { useAuth } from "@/components/AuthProvider";
import {
  downloadWorkspaceAsSql,
  downloadWorkspaceAsExcel,
  downloadWorkspaceAsJson,
  parseDatabaseImportFile,
  writeImportedDatabaseToWorkspace,
  type ParsedDatabaseImport,
} from "@/lib/workspace-export";
import { logUserActivity } from "@/lib/activity-logger";
import { Modal, PrimaryButton, SecondaryButton } from "@/components/ui/Primitives";

interface WorkspaceSwitcherProps {
  onNotify?: (msg: string) => void;
  onSwitched?: () => void;
}

export function WorkspaceSwitcher({ onNotify, onSwitched }: WorkspaceSwitcherProps) {
  const { authorizedRecord, user } = useAuth();
  const {
    workspaces,
    activeWorkspaceId,
    activeWorkspace,
    isSwitching,
    switchWorkspace,
    createWorkspace,
    renameWorkspace,
    deleteWorkspace,
  } = useWorkspace();

  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Create Modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newColor, setNewColor] = useState("#059669");
  const [submitting, setSubmitting] = useState(false);

  // Rename Modal state
  const [editTarget, setEditTarget] = useState<DataWorkspace | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editColor, setEditColor] = useState("#0369A1");

  // Delete Confirm Modal state
  const [deleteTarget, setDeleteTarget] = useState<DataWorkspace | null>(null);

  // Download Database Modal state
  const [downloadTarget, setDownloadTarget] = useState<DataWorkspace | null>(null);
  const [downloadingFormat, setDownloadingFormat] = useState<"sql" | "xlsx" | "json" | null>(null);

  // Import Database Modal state
  const [importOpen, setImportOpen] = useState(false);
  const [importMode, setImportMode] = useState<"new" | "overwrite">("new");
  const [importVersionName, setImportVersionName] = useState("");
  const [importVersionColor, setImportVersionColor] = useState("#4F46E5");
  const [parsedImport, setParsedImport] = useState<ParsedDatabaseImport | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleSelectWorkspace = (ws: DataWorkspace) => {
    setMenuOpen(false);
    if (ws.id === activeWorkspaceId) return;
    switchWorkspace(ws.id);
    logUserActivity({
      userName: authorizedRecord?.name || user?.email,
      userEmail: authorizedRecord?.email || user?.email,
      userRole: authorizedRecord?.role,
      actionType: "WORKSPACE",
      module: "Manajemen Versi",
      workspaceId: ws.id,
      workspaceName: ws.name,
      description: `Berpindah versi data dari "${activeWorkspace.name}" ke "${ws.name}"`,
      target: ws.id,
    });
    onNotify?.(`Beralih ke versi: ${ws.name}`);
    onSwitched?.();
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || submitting) return;
    setSubmitting(true);
    const created = await createWorkspace({
      name: newName,
      description: newDesc,
      color: newColor,
      switchImmediately: true,
    });
    setSubmitting(false);
    if (created) {
      setCreateOpen(false);
      setNewName("");
      setNewDesc("");
      setNewColor("#059669");
      onNotify?.(`Versi bersih "${created.name}" berhasil dibuat dan diaktifkan.`);
      onSwitched?.();
    } else {
      onNotify?.("Gagal membuat versi baru. Coba lagi.");
    }
  };

  const handleOpenEdit = (ws: DataWorkspace, e: React.MouseEvent) => {
    e.stopPropagation();
    setMenuOpen(false);
    setEditTarget(ws);
    setEditName(ws.name);
    setEditDesc(ws.description || "");
    setEditColor(ws.color || "#0369A1");
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget || !editName.trim() || submitting) return;
    setSubmitting(true);
    const ok = await renameWorkspace(editTarget.id, editName, editDesc, editColor);
    setSubmitting(false);
    if (ok) {
      onNotify?.(`Nama versi diperbarui menjadi "${editName.trim()}".`);
      setEditTarget(null);
    } else {
      onNotify?.("Gagal memperbarui nama versi.");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || submitting) return;
    setSubmitting(true);
    const deletedName = deleteTarget.name;
    const ok = await deleteWorkspace(deleteTarget.id);
    setSubmitting(false);
    if (ok) {
      onNotify?.(`Versi "${deletedName}" berhasil dihapus.`);
      setDeleteTarget(null);
    } else {
      onNotify?.("Gagal menghapus versi.");
    }
  };

  const handleDownload = async (format: "sql" | "xlsx" | "json") => {
    if (!downloadTarget || downloadingFormat) return;
    setDownloadingFormat(format);
    const exporter = authorizedRecord?.name || user?.email || "Owner";
    try {
      const filename =
        format === "sql"
          ? await downloadWorkspaceAsSql(downloadTarget, exporter)
          : format === "xlsx"
          ? await downloadWorkspaceAsExcel(downloadTarget, exporter)
          : await downloadWorkspaceAsJson(downloadTarget, exporter);
      logUserActivity({
        userName: authorizedRecord?.name || user?.email,
        userEmail: authorizedRecord?.email || user?.email,
        userRole: authorizedRecord?.role,
        actionType: "DOWNLOAD",
        module: "Database & Versi",
        workspaceId: downloadTarget.id,
        workspaceName: downloadTarget.name,
        description: `Mengunduh database versi "${downloadTarget.name}" dalam format ${format.toUpperCase()}`,
        target: filename,
      });
      onNotify?.(`Database versi "${downloadTarget.name}" berhasil diunduh (${filename}).`);
      setDownloadTarget(null);
    } catch (err) {
      console.error("Failed to download workspace database:", err);
      onNotify?.("Gagal mengunduh database. Coba lagi.");
    } finally {
      setDownloadingFormat(null);
    }
  };

  const handleImportFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const parsed = await parseDatabaseImportFile(file);
      setParsedImport(parsed);
      setImportVersionName(parsed.suggestedName);
    } catch (err: any) {
      setParsedImport(null);
      setImportError(err?.message || "File database tidak valid atau rusak.");
    } finally {
      if (importInputRef.current) importInputRef.current.value = "";
    }
  };

  const handleExecuteImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsedImport || isImporting) return;
    if (importMode === "new" && !importVersionName.trim()) return;

    setIsImporting(true);
    const importer = authorizedRecord?.name || user?.email || "Owner";

    try {
      let targetWsId = activeWorkspaceId;
      let targetWsName = activeWorkspace.name;

      if (importMode === "new") {
        const created = await createWorkspace({
          name: importVersionName.trim(),
          description: parsedImport.suggestedDescription,
          color: importVersionColor,
          switchImmediately: false,
        });
        if (!created) throw new Error("Gagal membuat versi baru untuk impor.");
        targetWsId = created.id;
        targetWsName = created.name;
      }

      await writeImportedDatabaseToWorkspace(targetWsId, parsedImport, importer);
      switchWorkspace(targetWsId);
      logUserActivity({
        userName: authorizedRecord?.name || user?.email,
        userEmail: authorizedRecord?.email || user?.email,
        userRole: authorizedRecord?.role,
        actionType: "IMPORT",
        module: "Database & Versi",
        workspaceId: targetWsId,
        workspaceName: targetWsName,
        description: `Mengimpor ${parsedImport.totalRecords} record (${parsedImport.format.toUpperCase()}) ke versi "${targetWsName}" (${importMode === "new" ? "Versi Baru" : "Timpa Versi Aktif"})`,
        target: parsedImport.fileName,
      });

      setImportOpen(false);
      setParsedImport(null);
      setImportVersionName("");
      setImportError(null);
      onNotify?.(
        `Impor berhasil! ${parsedImport.totalRecords} record dimuat ke versi "${targetWsName}".`
      );
      onSwitched?.();
    } catch (err: any) {
      setImportError(err?.message || "Gagal mengimpor database. Coba lagi.");
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <>
      <div ref={containerRef} className="relative mb-5">
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="w-full flex items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-slate-50/80 hover:bg-slate-100/80 hover:border-slate-300 px-3 py-2 text-left transition-all cursor-pointer group"
          title="Ganti atau buat versi data baru"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="h-2.5 w-2.5 rounded-full shrink-0 ring-2 ring-white shadow-2xs"
              style={{ backgroundColor: activeWorkspace.color || "#0369A1" }}
            />
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 leading-none mb-0.5">
                Versi Data
              </div>
              <div className="text-xs font-bold text-slate-800 truncate leading-tight">
                {isSwitching ? "Memuat..." : activeWorkspace.name}
              </div>
            </div>
          </div>
          <ChevronDown
            className={`h-3.5 w-3.5 text-slate-400 shrink-0 transition-transform duration-150 ${
              menuOpen ? "rotate-180 text-slate-600" : ""
            }`}
          />
        </button>

        {menuOpen && (
          <div className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl">
            <div className="px-2.5 py-1.5 flex items-center justify-between border-b border-slate-100 mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Layers className="h-3 w-3" />
                Pilih Versi ({workspaces.length})
              </span>
            </div>

            <div className="max-h-56 overflow-y-auto space-y-0.5">
              {workspaces.map((ws) => {
                const isActive = ws.id === activeWorkspaceId;
                return (
                  <div
                    key={ws.id}
                    onClick={() => handleSelectWorkspace(ws)}
                    className={`group flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 cursor-pointer transition-colors ${
                      isActive
                        ? "bg-blue-50/90 text-blue-900"
                        : "hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: ws.color || "#0369A1" }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold truncate flex items-center gap-1.5">
                          <span className="truncate">{ws.name}</span>
                        </div>
                        {ws.description && (
                          <div className="text-[10px] text-slate-400 truncate">
                            {ws.description}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuOpen(false);
                          setDownloadTarget(ws);
                        }}
                        className="p-1 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 opacity-0 group-hover:opacity-100 transition-opacity"
                        title={`Unduh database versi ${ws.name}`}
                      >
                        <Download className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleOpenEdit(ws, e)}
                        className="p-1 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-100/70 opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Ubah nama versi"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      {ws.id !== "default" && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setMenuOpen(false);
                            setDeleteTarget(ws);
                          }}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 opacity-0 group-hover:opacity-100 transition-opacity"
                          title="Hapus versi ini"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                      {isActive && (
                        <Check className="h-3.5 w-3.5 text-blue-600 ml-0.5 shrink-0" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-1.5 pt-1.5 border-t border-slate-100 space-y-1">
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setDownloadTarget(activeWorkspace);
                  }}
                  className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-700 text-slate-700 px-2 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer"
                  title="Unduh database versi aktif (.sql / .xlsx / .json)"
                >
                  <Download className="h-3 w-3" />
                  <span>Unduh DB</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setParsedImport(null);
                    setImportError(null);
                    setImportMode("new");
                    setImportOpen(true);
                  }}
                  className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700 text-slate-700 px-2 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer"
                  title="Impor file database (.sql atau .json)"
                >
                  <Upload className="h-3 w-3" />
                  <span>Impor DB</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setCreateOpen(true);
                }}
                className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-[#0369A1] hover:bg-[#0284C7] text-white px-3 py-2 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Buat Versi Baru (Bersih)</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal: Buat Versi Baru (Bersih) */}
      <Modal
        open={createOpen}
        onClose={() => !submitting && setCreateOpen(false)}
        title="Buat Versi Data Baru (Bersih)"
        subtitle="Mulai pembukuan baru dari nol tanpa menghapus atau mengubah versi data yang sudah ada."
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 flex items-start gap-2.5 text-emerald-900">
            <Sparkles className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <span className="font-bold">Mulai dari kosong:</span> Transaksi, faktur, PO,
              kas/bank, vendor, inventori, dan laporan di versi baru ini dimulai dari nol.
              Data di <strong>{activeWorkspace.name}</strong> tetap aman dan bisa dibuka lagi
              kapan saja.
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Nama Versi *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Contoh: Pembukuan Real 2026, Cabang Surabaya, Versi Bersih..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Catatan / Deskripsi <span className="text-slate-400 font-normal">(Opsional)</span>
            </label>
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Contoh: Mulai pencatatan real bulan November"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">
              Warna Penanda Versi
            </label>
            <div className="flex items-center gap-2 flex-wrap">
              {WORKSPACE_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setNewColor(c.value)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-all cursor-pointer ${
                    newColor === c.value
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: c.value }}
                  />
                  <span>{c.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
            <SecondaryButton onClick={() => setCreateOpen(false)} disabled={submitting}>
              Batal
            </SecondaryButton>
            <PrimaryButton type="submit" disabled={!newName.trim() || submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Membuat...</span>
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" />
                  <span>Buat & Pindah ke Versi Ini</span>
                </>
              )}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Modal: Ubah Nama Versi */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => !submitting && setEditTarget(null)}
        title="Ubah Nama & Info Versi"
        subtitle="Sesuaikan nama atau warna penanda agar mudah dikenali saat berpindah versi."
      >
        <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Nama Versi *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Catatan / Deskripsi
            </label>
            <input
              type="text"
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">
              Warna Penanda
            </label>
            <div className="flex items-center gap-2 flex-wrap">
              {WORKSPACE_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setEditColor(c.value)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-all cursor-pointer ${
                    editColor === c.value
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: c.value }}
                  />
                  <span>{c.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
            <SecondaryButton onClick={() => setEditTarget(null)} disabled={submitting}>
              Batal
            </SecondaryButton>
            <PrimaryButton type="submit" disabled={!editName.trim() || submitting}>
              {submitting ? "Menyimpan..." : "Simpan Perubahan"}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      {/* Modal: Konfirmasi Hapus Versi */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !submitting && setDeleteTarget(null)}
        title={`Hapus Versi "${deleteTarget?.name || ""}"?`}
        subtitle="Tindakan ini akan menghapus seluruh data di dalam versi tersebut secara permanen."
      >
        <div className="space-y-4 text-xs">
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 flex items-start gap-2.5 text-rose-800">
            <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              Seluruh transaksi, faktur, PO, vendor, dan laporan yang tersimpan di versi{" "}
              <strong>{deleteTarget?.name}</strong> akan dihapus permanen. Versi data lainnya
              (termasuk Data Utama) <strong>tidak akan terpengaruh</strong>.
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
            <SecondaryButton onClick={() => setDeleteTarget(null)} disabled={submitting}>
              Batal
            </SecondaryButton>
            <button
              type="button"
              disabled={submitting}
              onClick={handleConfirmDelete}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{submitting ? "Menghapus..." : "Ya, Hapus Versi Ini"}</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal: Unduh Database Terstruktur Berdasarkan Versi */}
      <Modal
        open={Boolean(downloadTarget)}
        onClose={() => !downloadingFormat && setDownloadTarget(null)}
        title={`Unduh Database — ${downloadTarget?.name || ""}`}
        subtitle="Pilih format file untuk mengunduh data versi ini."
      >
        <div className="space-y-3 text-xs">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: downloadTarget?.color || "#0369A1" }}
              />
              <span className="font-bold text-slate-800 truncate">
                {downloadTarget?.name}
              </span>
            </div>
            <span className="font-mono text-[10px] text-slate-400 shrink-0">
              ID: {downloadTarget?.id}
            </span>
          </div>

          <button
            type="button"
            disabled={Boolean(downloadingFormat)}
            onClick={() => handleDownload("sql")}
            className="w-full text-left rounded-2xl border border-blue-200 bg-blue-50/60 hover:bg-blue-50 p-3.5 transition-all flex items-start gap-3 cursor-pointer disabled:opacity-60"
          >
            <div className="h-9 w-9 rounded-xl bg-[#0369A1] text-white flex items-center justify-center shrink-0">
              {downloadingFormat === "sql" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Database className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-bold text-slate-900 flex items-center gap-2">
                <span>SQL Database Dump (.sql)</span>
                <span className="rounded-full bg-blue-100 text-blue-800 px-2 py-0.5 text-[10px] font-bold">
                  Utama
                </span>
              </div>
              <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                File SQL berisi 19 tabel (<code>CREATE TABLE</code> dan <code>INSERT INTO</code>).
                Bisa diimpor ke PostgreSQL, MySQL, atau SQLite.
              </p>
            </div>
          </button>

          <button
            type="button"
            disabled={Boolean(downloadingFormat)}
            onClick={() => handleDownload("xlsx")}
            className="w-full text-left rounded-2xl border border-emerald-200 bg-emerald-50/40 hover:bg-emerald-50 p-3.5 transition-all flex items-start gap-3 cursor-pointer disabled:opacity-60"
          >
            <div className="h-9 w-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              {downloadingFormat === "xlsx" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileSpreadsheet className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-bold text-slate-900">
                Excel Workbook Multi-Sheet (.xlsx)
              </div>
              <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                17 sheet per modul, siap dibuka di Excel atau Google Sheets.
              </p>
            </div>
          </button>

          <button
            type="button"
            disabled={Boolean(downloadingFormat)}
            onClick={() => handleDownload("json")}
            className="w-full text-left rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 p-3.5 transition-all flex items-start gap-3 cursor-pointer disabled:opacity-60"
          >
            <div className="h-9 w-9 rounded-xl bg-slate-800 text-white flex items-center justify-center shrink-0">
              {downloadingFormat === "json" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileJson className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-bold text-slate-900">
                File Backup JSON (.json)
              </div>
              <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                Cadangan data dalam format JSON (<code>metadata</code>, <code>ringkasan</code>,
                dan <code>data</code> per modul).
              </p>
            </div>
          </button>

          <div className="pt-2 flex justify-end border-t border-slate-100">
            <SecondaryButton
              onClick={() => setDownloadTarget(null)}
              disabled={Boolean(downloadingFormat)}
            >
              Tutup
            </SecondaryButton>
          </div>
        </div>
      </Modal>

      {/* Modal: Impor Database (.sql / .json) */}
      <Modal
        open={importOpen}
        onClose={() => !isImporting && setImportOpen(false)}
        title="Impor Database (.sql / .json)"
        subtitle="Pulihkan atau muat file database hasil ekspor ke versi baru atau versi yang sedang aktif."
      >
        <form onSubmit={handleExecuteImport} className="space-y-4 text-xs">
          <input
            ref={importInputRef}
            type="file"
            accept=".sql,.json"
            onChange={handleImportFileChange}
            className="hidden"
          />

          {/* Drop / Pick File Box */}
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            disabled={isImporting}
            className="w-full rounded-2xl border-2 border-dashed border-slate-300 hover:border-blue-500 hover:bg-blue-50/40 bg-slate-50/60 p-5 text-center transition-all cursor-pointer disabled:opacity-50"
          >
            <div className="mx-auto mb-2 h-10 w-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
              <Upload className="h-5 w-5" />
            </div>
            <div className="font-bold text-slate-800">
              {parsedImport ? parsedImport.fileName : "Klik untuk memilih file .sql atau .json"}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {parsedImport
                ? `Format ${parsedImport.format.toUpperCase()} terdeteksi · ${parsedImport.totalRecords} total record siap diimpor`
                : "Mendukung file SQL Database Dump (.sql) maupun Backup JSON (.json)"}
            </p>
          </button>

          {importError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 flex items-start gap-2 text-rose-700">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{importError}</span>
            </div>
          )}

          {parsedImport && (
            <>
              {/* Preview Record Counts */}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 space-y-2">
                <div className="flex items-center justify-between font-bold text-emerald-900">
                  <span>Pratinjau Data Terbaca:</span>
                  <span>{parsedImport.totalRecords} Record</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(parsedImport.counts)
                    .filter(([, count]) => count > 0)
                    .map(([key, count]) => (
                      <span
                        key={key}
                        className="inline-flex items-center gap-1 rounded-lg bg-white border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-slate-700"
                      >
                        <span>{key.replace(/_/g, " ")}:</span>
                        <span className="font-bold text-emerald-700">{count}</span>
                      </span>
                    ))}
                  {parsedImport.totalRecords === 0 && (
                    <span className="text-[11px] text-slate-500 italic">
                      File ini berisi struktur database kosong (0 record).
                    </span>
                  )}
                </div>
              </div>

              {/* Target Destination Choice */}
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                  Tujuan Impor Database
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setImportMode("new")}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      importMode === "new"
                        ? "border-blue-600 bg-blue-50/80 text-blue-900"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <div className="font-bold text-xs">Buat Versi Baru</div>
                    <div className="text-[10px] opacity-75 mt-0.5">
                      Aman, tidak menimpa data aktif
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode("overwrite")}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      importMode === "overwrite"
                        ? "border-amber-600 bg-amber-50/80 text-amber-900"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <div className="font-bold text-xs">Timpa Versi Aktif</div>
                    <div className="text-[10px] opacity-75 mt-0.5 truncate">
                      Ganti isi &ldquo;{activeWorkspace.name}&rdquo;
                    </div>
                  </button>
                </div>
              </div>

              {importMode === "new" ? (
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Nama Versi Baru *
                    </label>
                    <input
                      type="text"
                      required
                      value={importVersionName}
                      onChange={(e) => setImportVersionName(e.target.value)}
                      placeholder="Contoh: Restore Backup Nov 2026"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                      Warna Penanda
                    </label>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {WORKSPACE_COLORS.map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          onClick={() => setImportVersionColor(c.value)}
                          className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[11px] font-medium cursor-pointer ${
                            importVersionColor === c.value
                              ? "border-slate-900 bg-slate-900 text-white"
                              : "border-slate-200 bg-white text-slate-700"
                          }`}
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: c.value }}
                          />
                          <span>{c.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 flex items-start gap-2 text-amber-900">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="leading-relaxed">
                    Seluruh isi data pada versi aktif <strong>{activeWorkspace.name}</strong> akan
                    digantikan dengan data dari file <strong>{parsedImport.fileName}</strong>.
                  </div>
                </div>
              )}
            </>
          )}

          <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
            <SecondaryButton onClick={() => setImportOpen(false)} disabled={isImporting}>
              Batal
            </SecondaryButton>
            <PrimaryButton
              type="submit"
              disabled={
                !parsedImport ||
                isImporting ||
                (importMode === "new" && !importVersionName.trim())
              }
            >
              {isImporting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Mengimpor...</span>
                </>
              ) : (
                <>
                  <Upload className="h-3.5 w-3.5" />
                  <span>Mulai Impor Database</span>
                </>
              )}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </>
  );
}
