"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  X,
  Clock,
} from "lucide-react";

export interface DatePickerProps {
  value?: string; // YYYY-MM-DD
  onChange: (date: string) => void;
  placeholder?: string;
  className?: string;
  minDate?: string;
  maxDate?: string;
  disabled?: boolean;
  required?: boolean;
}

const MONTH_NAMES_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const MONTH_NAMES_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

const DAY_NAMES_ID = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

// Format "YYYY-MM-DD" to "15 Nov 2026"
function formatReadableDate(isoDateStr?: string): string {
  if (!isoDateStr) return "";
  const parts = isoDateStr.split("-");
  if (parts.length !== 3) return isoDateStr;
  const year = parts[0];
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  if (isNaN(monthIdx) || isNaN(day)) return isoDateStr;
  return `${day} ${MONTH_NAMES_SHORT[monthIdx] || ""} ${year}`;
}

export function DatePicker({
  value = "",
  onChange,
  placeholder = "Pilih tanggal...",
  className = "",
  minDate,
  maxDate,
  disabled = false,
  required = false,
}: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Parse current value
  const parsedDate = useMemo(() => {
    if (!value) return null;
    const parts = value.split("-");
    if (parts.length === 3) {
      const y = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10) - 1;
      const d = parseInt(parts[2], 10);
      if (!isNaN(y) && !isNaN(m) && !isNaN(d)) {
        return new Date(y, m, d);
      }
    }
    return null;
  }, [value]);

  const today = useMemo(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }, []);

  // Current view year & month in calendar popup
  const [viewYear, setViewYear] = useState<number>(() => {
    return parsedDate ? parsedDate.getFullYear() : today.getFullYear();
  });
  const [viewMonth, setViewMonth] = useState<number>(() => {
    return parsedDate ? parsedDate.getMonth() : today.getMonth();
  });

  // Sync view when opened
  useEffect(() => {
    if (isOpen) {
      if (parsedDate) {
        setViewYear(parsedDate.getFullYear());
        setViewMonth(parsedDate.getMonth());
      } else {
        setViewYear(today.getFullYear());
        setViewMonth(today.getMonth());
      }

      // Check space above vs below
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        if (spaceBelow < 330 && rect.top > 330) {
          setOpenUpward(true);
        } else {
          setOpenUpward(false);
        }
      }
    }
  }, [isOpen, parsedDate, today]);

  // Click outside listener
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Handle keyboard ESC
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  // Navigation handlers
  const handlePrevMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  // Generate days in month view (including trailing/leading days)
  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const daysInCurrentMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const cells: {
      dateStr: string;
      dayNumber: number;
      isCurrentMonth: boolean;
      isToday: boolean;
      isSelected: boolean;
      isDisabled: boolean;
    }[] = [];

    // Leading days from previous month
    for (let i = firstDayOfMonth - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      const prevM = viewMonth === 0 ? 11 : viewMonth - 1;
      const prevY = viewMonth === 0 ? viewYear - 1 : viewYear;
      const dateStr = `${prevY}-${String(prevM + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({
        dateStr,
        dayNumber: d,
        isCurrentMonth: false,
        isToday: false,
        isSelected: value === dateStr,
        isDisabled: Boolean(
          (minDate && dateStr < minDate) || (maxDate && dateStr > maxDate)
        ),
      });
    }

    // Days in current month
    for (let d = 1; d <= daysInCurrentMonth; d++) {
      const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const isToday =
        today.getFullYear() === viewYear &&
        today.getMonth() === viewMonth &&
        today.getDate() === d;

      cells.push({
        dateStr,
        dayNumber: d,
        isCurrentMonth: true,
        isToday,
        isSelected: value === dateStr,
        isDisabled: Boolean(
          (minDate && dateStr < minDate) || (maxDate && dateStr > maxDate)
        ),
      });
    }

    // Trailing days from next month to complete 35 or 42 grid cells
    const remaining = (7 - (cells.length % 7)) % 7;
    for (let d = 1; d <= remaining; d++) {
      const nextM = viewMonth === 11 ? 0 : viewMonth + 1;
      const nextY = viewMonth === 11 ? viewYear + 1 : viewYear;
      const dateStr = `${nextY}-${String(nextM + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({
        dateStr,
        dayNumber: d,
        isCurrentMonth: false,
        isToday: false,
        isSelected: value === dateStr,
        isDisabled: Boolean(
          (minDate && dateStr < minDate) || (maxDate && dateStr > maxDate)
        ),
      });
    }

    return cells;
  }, [viewYear, viewMonth, today, value, minDate, maxDate]);

  const handleSelectDate = (dateStr: string, disabledCell: boolean) => {
    if (disabledCell) return;
    onChange(dateStr);
    setIsOpen(false);
  };

  const handleQuickPreset = (offsetDays: number) => {
    const target = new Date();
    target.setDate(target.getDate() + offsetDays);
    const y = target.getFullYear();
    const m = String(target.getMonth() + 1).padStart(2, "0");
    const d = String(target.getDate()).padStart(2, "0");
    const formatted = `${y}-${m}-${d}`;
    onChange(formatted);
    setViewYear(y);
    setViewMonth(target.getMonth());
    setIsOpen(false);
  };

  const handleEndOfMonth = () => {
    const lastDay = new Date(viewYear, viewMonth + 1, 0).getDate();
    const y = viewYear;
    const m = String(viewMonth + 1).padStart(2, "0");
    const d = String(lastDay).padStart(2, "0");
    onChange(`${y}-${m}-${d}`);
    setIsOpen(false);
  };

  const handleClear = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    onChange("");
  };

  return (
    <div ref={containerRef} className={`relative inline-block w-full ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`group flex items-center justify-between w-full px-3 py-2 rounded-xl border text-xs text-left transition-all ${
          isOpen
            ? "border-blue-500 bg-white ring-2 ring-blue-500/10 shadow-xs"
            : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
        } ${disabled ? "opacity-60 cursor-not-allowed bg-slate-50" : "cursor-pointer"}`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`flex h-6 w-6 items-center justify-center rounded-lg transition-colors ${
              value
                ? "bg-blue-50 text-blue-600"
                : "bg-slate-100 text-slate-400 group-hover:text-slate-600"
            }`}
          >
            <CalendarIcon className="h-3.5 w-3.5" />
          </div>
          {value ? (
            <span className="font-semibold text-slate-800 truncate">
              {formatReadableDate(value)}
            </span>
          ) : (
            <span className="text-slate-400 truncate">{placeholder}</span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0 ml-2">
          {value && !disabled && (
            <span
              onClick={handleClear}
              className="p-1 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-md transition-colors"
              title="Hapus tanggal"
            >
              <X className="h-3 w-3" />
            </span>
          )}
        </div>
      </button>

      {/* Hidden input for form validity */}
      {required && (
        <input
          type="text"
          value={value}
          required={required}
          readOnly
          className="sr-only"
          tabIndex={-1}
        />
      )}

      {/* Popover Calendar Modal */}
      {isOpen && (
        <div
          className={`absolute left-0 z-50 w-72 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xl shadow-slate-900/15 animate-in fade-in zoom-in-95 duration-100 ${
            openUpward ? "bottom-full mb-1.5" : "top-full mt-1.5"
          }`}
          style={{ minWidth: "284px" }}
        >
          {/* Quick Presets Bar */}
          <div className="flex items-center gap-1 pb-3 border-b border-slate-100">
            <button
              type="button"
              onClick={() => handleQuickPreset(0)}
              className="flex-1 py-1 px-1 text-[10px] font-bold text-slate-600 hover:text-blue-700 bg-slate-50 hover:bg-blue-50 rounded-lg transition-colors text-center border border-slate-200/60"
            >
              Hari Ini
            </button>
            <button
              type="button"
              onClick={() => handleQuickPreset(1)}
              className="flex-1 py-1 px-1 text-[10px] font-bold text-slate-600 hover:text-blue-700 bg-slate-50 hover:bg-blue-50 rounded-lg transition-colors text-center border border-slate-200/60"
            >
              Besok
            </button>
            <button
              type="button"
              onClick={() => handleQuickPreset(7)}
              className="flex-1 py-1 px-1 text-[10px] font-bold text-slate-600 hover:text-blue-700 bg-slate-50 hover:bg-blue-50 rounded-lg transition-colors text-center border border-slate-200/60"
            >
              +7 Hari
            </button>
            <button
              type="button"
              onClick={handleEndOfMonth}
              className="flex-1 py-1 px-1 text-[10px] font-bold text-slate-600 hover:text-blue-700 bg-slate-50 hover:bg-blue-50 rounded-lg transition-colors text-center border border-slate-200/60"
            >
              Akhir Bln
            </button>
          </div>

          {/* Month & Year Navigation Header */}
          <div className="flex items-center justify-between py-2.5 px-1">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors cursor-pointer"
              title="Bulan sebelumnya"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="text-xs font-bold text-slate-800 flex items-center gap-1">
              <span>{MONTH_NAMES_ID[viewMonth]}</span>
              <span className="text-slate-500">{viewYear}</span>
            </div>

            <button
              type="button"
              onClick={handleNextMonth}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors cursor-pointer"
              title="Bulan selanjutnya"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Days of Week Header */}
          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {DAY_NAMES_ID.map((day, idx) => (
              <div
                key={day}
                className={`text-[10px] font-bold py-1 ${
                  idx === 0 ? "text-rose-500" : "text-slate-400"
                }`}
              >
                {day}
              </div>
            ))}
          </div>

          {/* Day Grid */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {calendarCells.map((cell, idx) => {
              const {
                dateStr,
                dayNumber,
                isCurrentMonth,
                isToday,
                isSelected,
                isDisabled,
              } = cell;

              let btnClasses =
                "h-8 w-8 mx-auto flex items-center justify-center text-xs rounded-xl font-medium transition-all ";

              if (isDisabled) {
                btnClasses += "text-slate-300 cursor-not-allowed bg-slate-50";
              } else if (isSelected) {
                btnClasses +=
                  "bg-blue-600 text-white font-bold shadow-sm shadow-blue-500/25 scale-105 cursor-pointer";
              } else if (isToday) {
                btnClasses +=
                  "text-blue-700 font-bold bg-blue-50 ring-1 ring-blue-300 hover:bg-blue-100 cursor-pointer";
              } else if (!isCurrentMonth) {
                btnClasses +=
                  "text-slate-300 hover:text-slate-600 hover:bg-slate-100 cursor-pointer";
              } else {
                btnClasses +=
                  "text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer";
              }

              return (
                <button
                  key={`${dateStr}-${idx}`}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => handleSelectDate(dateStr, isDisabled)}
                  className={btnClasses}
                >
                  {dayNumber}
                </button>
              );
            })}
          </div>

          {/* Footer Bottom Bar */}
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] px-1">
            <button
              type="button"
              onClick={() => handleQuickPreset(0)}
              className="text-blue-600 hover:text-blue-800 font-bold hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Clock className="h-3 w-3" />
              <span>Hari Ini</span>
            </button>

            {value && (
              <button
                type="button"
                onClick={handleClear}
                className="text-slate-400 hover:text-rose-600 font-medium hover:underline cursor-pointer"
              >
                Hapus Pilihan
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}