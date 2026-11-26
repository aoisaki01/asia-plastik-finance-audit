"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import {
  FileText,
  Search,
  Sparkles,
  Check,
  X,
  Plus,
  ArrowUpRight,
  HelpCircle,
  Lightbulb,
  Command,
  ShoppingCart,
  Receipt,
  Truck,
  Building2,
  DollarSign,
  Landmark,
  BookOpen,
  SlidersHorizontal,
  Package,
} from "lucide-react";
import { formatIDR } from "@/lib/format";

export type SlashDocCategory =
  | "Pembelian"
  | "Penjualan"
  | "Logistik"
  | "Vendor"
  | "Biaya"
  | "Kas & Bank"
  | "Akuntansi"
  | "SPK"
  | "PO"
  | "Faktur"
  | "Mutasi"
  | "Giro"
  | "Lainnya";

export interface SlashDocOption {
  code: string;
  category: SlashDocCategory;
  title: string;
  party?: string;
  amount?: number;
  status?: string;
  note?: string;
}

interface SlashDocumentTextareaProps {
  value: string;
  onChange: (val: string) => void;
  availableDocs: SlashDocOption[];
  placeholder?: string;
  rows?: number;
  className?: string;
  id?: string;
}

const CATEGORY_TABS = [
  { id: "semua", label: "Semua", icon: FileText },
  { id: "pembelian", label: "Pembelian", icon: ShoppingCart },
  { id: "penjualan", label: "Penjualan", icon: Receipt },
  { id: "logistik", label: "Logistik & SJ", icon: Truck },
  { id: "vendor", label: "Vendor", icon: Building2 },
  { id: "biaya", label: "Biaya", icon: DollarSign },
  { id: "kas", label: "Kas & Bank", icon: Landmark },
  { id: "akuntansi", label: "Akuntansi", icon: BookOpen },
];

export default function SlashDocumentTextarea({
  value,
  onChange,
  availableDocs,
  placeholder = "Tuliskan detail instruksi kerja, pihak terkait, atau ketik '/' untuk menyisipkan dokumen pembelian, penjualan, logistik, vendor, dll...",
  rows = 4,
  className = "",
  id,
}: SlashDocumentTextareaProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [cursorPos, setCursorPos] = useState<number>(0);
  const [slashMenuOpen, setSlashMenuOpen] = useState(false);
  const [slashQuery, setSlashQuery] = useState("");
  const [activeCategoryTab, setActiveCategoryTab] = useState("semua");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [modalPickerOpen, setModalPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");

  // Inspect cursor and detect slash command trigger
  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newVal = e.target.value;
    const pos = e.target.selectionStart;
    onChange(newVal);
    setCursorPos(pos);

    const textBeforeCursor = newVal.slice(0, pos);
    const lastSlashIdx = textBeforeCursor.lastIndexOf("/");

    if (
      lastSlashIdx !== -1 &&
      (lastSlashIdx === 0 || /[\s\(\[\{]/.test(textBeforeCursor[lastSlashIdx - 1]))
    ) {
      const queryCandidate = textBeforeCursor.slice(lastSlashIdx + 1);
      if (!/[\s\r\n]/.test(queryCandidate)) {
        setSlashQuery(queryCandidate);
        setSlashMenuOpen(true);
        setSelectedIndex(0);

        // Auto-switch active tab if user types category shorthand
        const qLow = queryCandidate.toLowerCase();
        if (qLow.startsWith("sj") || qLow.startsWith("do") || qLow.startsWith("log") || qLow.startsWith("bgr")) {
          setActiveCategoryTab("logistik");
        } else if (qLow.startsWith("vnd") || qLow.startsWith("ven")) {
          setActiveCategoryTab("vendor");
        } else if (qLow.startsWith("inv") || qLow.startsWith("jual") || qLow.startsWith("fak")) {
          setActiveCategoryTab("penjualan");
        } else if (qLow.startsWith("po") || qLow.startsWith("pr") || qLow.startsWith("beli")) {
          setActiveCategoryTab("pembelian");
        } else if (qLow.startsWith("exp") || qLow.startsWith("biaya") || qLow.startsWith("beb")) {
          setActiveCategoryTab("biaya");
        } else if (qLow.startsWith("jv") || qLow.startsWith("jrn") || qLow.startsWith("akun")) {
          setActiveCategoryTab("akuntansi");
        } else if (qLow.startsWith("mut") || qLow.startsWith("tf") || qLow.startsWith("bg") || qLow.startsWith("kas")) {
          setActiveCategoryTab("kas");
        }
        return;
      }
    }

    setSlashMenuOpen(false);
  };

  const handleKeyUpOrClick = (
    e: React.KeyboardEvent<HTMLTextAreaElement> | React.MouseEvent<HTMLTextAreaElement>
  ) => {
    const target = e.currentTarget;
    const pos = target.selectionStart;
    setCursorPos(pos);

    const textBeforeCursor = target.value.slice(0, pos);
    const lastSlashIdx = textBeforeCursor.lastIndexOf("/");

    if (
      lastSlashIdx !== -1 &&
      (lastSlashIdx === 0 || /[\s\(\[\{]/.test(textBeforeCursor[lastSlashIdx - 1]))
    ) {
      const queryCandidate = textBeforeCursor.slice(lastSlashIdx + 1);
      if (!/[\s\r\n]/.test(queryCandidate)) {
        setSlashQuery(queryCandidate);
        setSlashMenuOpen(true);
        return;
      }
    }

    setSlashMenuOpen(false);
  };

  // Helper to match category tab
  const matchCategory = (doc: SlashDocOption, tab: string) => {
    if (tab === "semua") return true;
    const cat = doc.category.toLowerCase();
    const c = doc.code.toUpperCase();
    if (tab === "pembelian") {
      return cat === "pembelian" || cat === "po" || c.startsWith("PO") || c.startsWith("PR");
    }
    if (tab === "penjualan") {
      return cat === "penjualan" || cat === "faktur" || c.startsWith("INV") || c.startsWith("SO");
    }
    if (tab === "logistik") {
      return cat === "logistik" || c.startsWith("SJ") || c.startsWith("DO") || c.startsWith("BGR") || c.startsWith("BL");
    }
    if (tab === "vendor") {
      return cat === "vendor" || c.startsWith("VND") || c.startsWith("V-");
    }
    if (tab === "biaya") {
      return cat === "biaya" || c.startsWith("EXP");
    }
    if (tab === "kas") {
      return cat === "kas & bank" || cat === "mutasi" || cat === "giro" || c.startsWith("MUT") || c.startsWith("TF") || c.startsWith("BG");
    }
    if (tab === "akuntansi") {
      return cat === "akuntansi" || c.startsWith("JV") || c.startsWith("JRN");
    }
    return true;
  };

  // Filter available documents based on query and active tab
  const filteredDocs = useMemo(() => {
    const q = slashQuery.toLowerCase().trim();
    return availableDocs
      .filter((d) => {
        if (!matchCategory(d, activeCategoryTab)) return false;
        if (!q) return true;
        return (
          d.code.toLowerCase().includes(q) ||
          d.title.toLowerCase().includes(q) ||
          (d.party && d.party.toLowerCase().includes(q)) ||
          d.category.toLowerCase().includes(q) ||
          (d.note && d.note.toLowerCase().includes(q))
        );
      })
      .slice(0, 12);
  }, [availableDocs, slashQuery, activeCategoryTab]);

  // Insert document code into textarea
  const insertDocument = (docCode: string) => {
    const textarea = textareaRef.current;
    const pos = textarea ? textarea.selectionStart : cursorPos;
    const textBeforeCursor = value.slice(0, pos);
    const textAfterCursor = value.slice(pos);

    let newVal = value;
    let newCursorPos = pos;

    if (slashMenuOpen) {
      const lastSlashIdx = textBeforeCursor.lastIndexOf("/");
      if (lastSlashIdx !== -1) {
        const beforeSlash = textBeforeCursor.slice(0, lastSlashIdx);
        newVal = `${beforeSlash}${docCode} ${textAfterCursor}`;
        newCursorPos = lastSlashIdx + docCode.length + 1;
      } else {
        newVal = `${textBeforeCursor}${docCode} ${textAfterCursor}`;
        newCursorPos = pos + docCode.length + 1;
      }
    } else {
      // Direct insertion from button/chip
      const needsSpaceBefore =
        textBeforeCursor.length > 0 && !/[\s\(\[\{]$/.test(textBeforeCursor);
      const insertText = `${needsSpaceBefore ? " " : ""}${docCode} `;
      newVal = `${textBeforeCursor}${insertText}${textAfterCursor}`;
      newCursorPos = pos + insertText.length;
    }

    onChange(newVal);
    setSlashMenuOpen(false);
    setModalPickerOpen(false);

    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(newCursorPos, newCursorPos);
      }
    }, 10);
  };

  // Handle keyboard navigation inside slash menu
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!slashMenuOpen || filteredDocs.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % filteredDocs.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredDocs.length) % filteredDocs.length);
    } else if (e.key === "Enter" || e.key === "Tab") {
      e.preventDefault();
      const selected = filteredDocs[selectedIndex];
      if (selected) {
        insertDocument(selected.code);
      }
    } else if (e.key === "Escape") {
      setSlashMenuOpen(false);
    }
  };

  // Balanced quick chips representing multiple categories (Pembelian, Penjualan, Logistik, Vendor, Biaya, Akuntansi)
  const topQuickChips = useMemo(() => {
    const selected: SlashDocOption[] = [];
    const categoriesSeen = new Set<string>();

    const targetCategories = ["PO", "Pembelian", "Penjualan", "Faktur", "Logistik", "Vendor", "Biaya", "Akuntansi", "Kas & Bank"];
    
    // First, pick 1 from each distinct category
    for (const cat of targetCategories) {
      const found = availableDocs.find((d) => {
        const c = d.category;
        if (cat === "Pembelian" || cat === "PO") return (c === "Pembelian" || c === "PO") && !selected.includes(d);
        if (cat === "Penjualan" || cat === "Faktur") return (c === "Penjualan" || c === "Faktur") && !selected.includes(d);
        if (cat === "Logistik") return (c === "Logistik" || d.code.startsWith("SJ") || d.code.startsWith("DO")) && !selected.includes(d);
        if (cat === "Vendor") return (c === "Vendor" || d.code.startsWith("VND")) && !selected.includes(d);
        if (cat === "Biaya") return (c === "Biaya" || d.code.startsWith("EXP")) && !selected.includes(d);
        if (cat === "Akuntansi") return (c === "Akuntansi" || d.code.startsWith("JV")) && !selected.includes(d);
        return false;
      });
      if (found && selected.length < 6) {
        selected.push(found);
      }
    }

    // Fill remaining up to 6 if needed
    for (const d of availableDocs) {
      if (selected.length >= 6) break;
      if (!selected.includes(d)) {
        selected.push(d);
      }
    }

    return selected;
  }, [availableDocs]);

  // Modal picker filter
  const modalFilteredDocs = useMemo(() => {
    const q = pickerSearch.toLowerCase().trim();
    return availableDocs.filter((d) => {
      if (!matchCategory(d, activeCategoryTab)) return false;
      if (!q) return true;
      return (
        d.code.toLowerCase().includes(q) ||
        d.title.toLowerCase().includes(q) ||
        (d.party && d.party.toLowerCase().includes(q)) ||
        d.category.toLowerCase().includes(q) ||
        (d.note && d.note.toLowerCase().includes(q))
      );
    });
  }, [availableDocs, pickerSearch, activeCategoryTab]);

  const getCategoryBadgeColor = (category: string, code?: string) => {
    const cUpper = (code || "").toUpperCase();
    if (category === "Pembelian" || category === "PO" || cUpper.startsWith("PO") || cUpper.startsWith("PR")) {
      return "bg-amber-100 text-amber-800 border-amber-200";
    }
    if (category === "Penjualan" || category === "Faktur" || cUpper.startsWith("INV") || cUpper.startsWith("SO")) {
      return "bg-blue-100 text-blue-800 border-blue-200";
    }
    if (category === "Logistik" || cUpper.startsWith("SJ") || cUpper.startsWith("DO") || cUpper.startsWith("BGR")) {
      return "bg-emerald-100 text-emerald-800 border-emerald-200";
    }
    if (category === "Vendor" || cUpper.startsWith("VND") || cUpper.startsWith("V-")) {
      return "bg-purple-100 text-purple-800 border-purple-200";
    }
    if (category === "Biaya" || cUpper.startsWith("EXP")) {
      return "bg-rose-100 text-rose-800 border-rose-200";
    }
    if (category === "Kas & Bank" || category === "Mutasi" || category === "Giro" || cUpper.startsWith("MUT") || cUpper.startsWith("TF") || cUpper.startsWith("BG")) {
      return "bg-indigo-100 text-indigo-800 border-indigo-200";
    }
    if (category === "Akuntansi" || cUpper.startsWith("JV")) {
      return "bg-teal-100 text-teal-800 border-teal-200";
    }
    if (category === "SPK" || cUpper.startsWith("SPK") || cUpper.startsWith("WO")) {
      return "bg-cyan-100 text-cyan-800 border-cyan-200";
    }
    return "bg-slate-100 text-slate-800 border-slate-200";
  };

  const getCategoryIcon = (category: string, code?: string) => {
    const cUpper = (code || "").toUpperCase();
    if (category === "Pembelian" || category === "PO" || cUpper.startsWith("PO") || cUpper.startsWith("PR")) {
      return <ShoppingCart className="h-3 w-3" />;
    }
    if (category === "Penjualan" || category === "Faktur" || cUpper.startsWith("INV") || cUpper.startsWith("SO")) {
      return <Receipt className="h-3 w-3" />;
    }
    if (category === "Logistik" || cUpper.startsWith("SJ") || cUpper.startsWith("DO") || cUpper.startsWith("BGR")) {
      return <Truck className="h-3 w-3" />;
    }
    if (category === "Vendor" || cUpper.startsWith("VND") || cUpper.startsWith("V-")) {
      return <Building2 className="h-3 w-3" />;
    }
    if (category === "Biaya" || cUpper.startsWith("EXP")) {
      return <DollarSign className="h-3 w-3" />;
    }
    if (category === "Kas & Bank" || category === "Mutasi" || category === "Giro") {
      return <Landmark className="h-3 w-3" />;
    }
    if (category === "Akuntansi" || cUpper.startsWith("JV")) {
      return <BookOpen className="h-3 w-3" />;
    }
    return <FileText className="h-3 w-3" />;
  };

  return (
    <div className="relative space-y-2">
      {/* Helper & Quick Insert Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setModalPickerOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold border border-blue-200 text-[11px] transition-colors shadow-2xs cursor-pointer"
            title="Klik untuk memilih dan menyisipkan dokumen (Pembelian, Penjualan, Logistik, Vendor, Biaya, Akuntansi)"
          >
            <Command className="h-3 w-3 text-blue-600" />
            <span>Sisipkan Dokumen (Ketik /)</span>
          </button>

          <span className="text-[11px] text-slate-400 hidden sm:inline">Pintasan Cepat:</span>
          {topQuickChips.map((d) => (
            <button
              key={d.code}
              type="button"
              onClick={() => insertDocument(d.code)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-700 text-[11px] font-semibold border border-slate-200/80 transition-colors cursor-pointer group"
              title={`Sisipkan ${d.code} (${d.category}: ${d.party || d.title})`}
            >
              <Plus className="h-2.5 w-2.5 opacity-60 group-hover:opacity-100" />
              <span>{d.code}</span>
              <span className="text-[9px] opacity-60 group-hover:opacity-90 font-normal">({d.category})</span>
            </button>
          ))}
        </div>

        <span className="text-[11px] text-slate-400 font-normal flex items-center gap-1">
          <Lightbulb className="h-3 w-3 text-amber-500" />
          <span>Ketik <strong className="text-blue-600 font-mono">/</strong> untuk cari dokumen & vendor</span>
        </span>
      </div>

      {/* Main Textarea */}
      <div className="relative">
        <textarea
          ref={textareaRef}
          id={id}
          rows={rows}
          value={value}
          onChange={handleTextareaChange}
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyUpOrClick}
          onClick={handleKeyUpOrClick}
          placeholder={placeholder}
          className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-blue-500 leading-relaxed font-normal transition-all ${className}`}
        />

        {/* Floating Slash Autocomplete Menu */}
        {slashMenuOpen && (
          <div className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-2xl border border-slate-200/90 bg-white/95 backdrop-blur-md shadow-xl overflow-hidden animate-scale-in">
            {/* Header with Title & Query */}
            <div className="px-3.5 py-2 bg-slate-50/90 border-b border-slate-100 flex items-center justify-between text-[11px]">
              <div className="flex items-center gap-1.5 font-bold text-slate-700">
                <Command className="h-3.5 w-3.5 text-blue-600" />
                <span>Pilih Dokumen / Vendor untuk Ditautkan:</span>
                {slashQuery && (
                  <span className="text-blue-600 font-mono bg-blue-50 px-1.5 py-0.2 rounded">
                    /{slashQuery}
                  </span>
                )}
              </div>
              <span className="text-slate-400 text-[10px]">
                ↑↓ navigasi, [Enter] pilih, [Esc] tutup
              </span>
            </div>

            {/* Interactive Category Filter Tabs */}
            <div className="px-3 py-1.5 bg-slate-100/70 border-b border-slate-200/60 flex items-center gap-1 overflow-x-auto scrollbar-none text-[11px]">
              {CATEGORY_TABS.map((tab) => {
                const TabIcon = tab.icon;
                const isActive = activeCategoryTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveCategoryTab(tab.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-medium whitespace-nowrap transition-colors cursor-pointer text-[11px] ${
                      isActive
                        ? "bg-blue-600 text-white font-bold shadow-xs"
                        : "bg-white text-slate-600 hover:bg-slate-200/70 border border-slate-200/70"
                    }`}
                  >
                    <TabIcon className="h-3 w-3" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Document List */}
            <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
              {filteredDocs.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-500">
                  Tidak ada dokumen atau vendor yang cocok dengan "<strong>{slashQuery}</strong>" pada kategori ini.
                </div>
              ) : (
                filteredDocs.map((doc, idx) => {
                  const isSelected = idx === selectedIndex;
                  return (
                    <button
                      key={`${doc.code}-${idx}`}
                      type="button"
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => insertDocument(doc.code)}
                      className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        isSelected ? "bg-blue-50/80 text-blue-900" : "hover:bg-slate-50 text-slate-800"
                      }`}
                    >
                      <div className="min-w-0 flex items-center gap-2.5">
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded border shrink-0 ${getCategoryBadgeColor(
                            doc.category,
                            doc.code
                          )}`}
                        >
                          {getCategoryIcon(doc.category, doc.code)}
                          <span>{doc.category}</span>
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-xs text-slate-900 font-mono">
                              {doc.code}
                            </span>
                            {doc.party && (
                              <span className="text-xs text-slate-600 truncate font-semibold">
                                • {doc.party}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate mt-0.5">
                            {doc.title} {doc.amount ? `(${formatIDR(doc.amount)})` : ""}
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 flex items-center gap-1 text-[11px] font-semibold text-blue-600">
                        <span>Pilih</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            <div className="px-3 py-1.5 bg-slate-50 border-t border-slate-100 text-[10px] text-slate-500 flex items-center justify-between">
              <span>💡 Mendukung dokumen Pembelian (PO/PR), Penjualan (INV/SO), Logistik (SJ/DO), Vendor (VND), Biaya (EXP), Kas/Bank (MUT/BG), dan Akuntansi (JV).</span>
              <button
                type="button"
                onClick={() => setSlashMenuOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-medium cursor-pointer"
              >
                Tutup [Esc]
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Helper guide banner */}
      <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-2.5 text-[11px] text-blue-900 flex items-start gap-2 leading-relaxed">
        <Lightbulb className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">Pintasan Dokumen Lintas Modul:</span> Ketik slash{" "}
          <code className="bg-white px-1.5 py-0.5 rounded border border-blue-200 font-bold font-mono text-blue-700">
            /
          </code>{" "}
          untuk menyisipkan dokumen apa saja:{" "}
          <strong className="font-mono text-blue-700">PO-0892</strong> (Pembelian),{" "}
          <strong className="font-mono text-blue-700">INV-4746</strong> (Penjualan),{" "}
          <strong className="font-mono text-blue-700">SJ-2026-001</strong> (Surat Jalan Logistik),{" "}
          <strong className="font-mono text-blue-700">VND-001</strong> (Vendor Rekanan),{" "}
          <strong className="font-mono text-blue-700">EXP-6655</strong> (Biaya), atau{" "}
          <strong className="font-mono text-blue-700">JV-2025-0001</strong> (Akuntansi). Saat disimpan, kode dokumen berubah jadi tautan ke halaman detail dokumen.
        </div>
      </div>

      {/* Full Modal Picker when clicking "Sisipkan Dokumen (/)" button */}
      {modalPickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-fade-in">
          <div className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4 animate-scale-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Command className="h-4 w-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Pilih Dokumen Finansial & Operasional
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalPickerOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Category Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {CATEGORY_TABS.map((tab) => {
                const TabIcon = tab.icon;
                const isActive = activeCategoryTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveCategoryTab(tab.id)}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl font-medium whitespace-nowrap transition-colors cursor-pointer text-xs ${
                      isActive
                        ? "bg-blue-600 text-white font-bold shadow-xs"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200/80"
                    }`}
                  >
                    <TabIcon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                autoFocus
                value={pickerSearch}
                onChange={(e) => setPickerSearch(e.target.value)}
                placeholder="Cari kode (PO, INV, SJ, VND, EXP, JV), nama vendor, atau pelanggan..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 pr-1">
              {modalFilteredDocs.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Tidak ada dokumen yang sesuai dengan pencarian Anda pada kategori ini.
                </div>
              ) : (
                modalFilteredDocs.map((doc, idx) => (
                  <button
                    key={`${doc.code}-modal-${idx}`}
                    type="button"
                    onClick={() => insertDocument(doc.code)}
                    className="w-full p-2.5 text-left rounded-xl hover:bg-blue-50 transition-colors flex items-center justify-between gap-3 group cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded border ${getCategoryBadgeColor(
                            doc.category,
                            doc.code
                          )}`}
                        >
                          {getCategoryIcon(doc.category, doc.code)}
                          <span>{doc.category}</span>
                        </span>
                        <span className="font-bold text-xs text-slate-900 font-mono">
                          {doc.code}
                        </span>
                        {doc.party && (
                          <span className="text-xs text-slate-600 truncate font-semibold">
                            {doc.party}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate mt-1">
                        {doc.title} {doc.amount ? `• ${formatIDR(doc.amount)}` : ""}
                      </div>
                    </div>

                    <span className="text-[11px] font-bold text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 flex items-center gap-1">
                      <span>Sisipkan</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </span>
                  </button>
                ))
              )}
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Menampilkan {modalFilteredDocs.length} rekaman tersedia</span>
              <button
                type="button"
                onClick={() => setModalPickerOpen(false)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
