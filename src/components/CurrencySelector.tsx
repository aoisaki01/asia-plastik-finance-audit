"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { Search, ChevronDown, Check, X, RefreshCw, Globe, ArrowUpDown } from "lucide-react";

export interface CurrencyItem {
  code: string;
  name: string;
  flag: string;
  symbol: string;
  popular?: boolean;
}

export const WORLD_CURRENCIES: CurrencyItem[] = [
  { code: "IDR", name: "Rupiah Indonesia", flag: "🇮🇩", symbol: "Rp", popular: true },
  { code: "USD", name: "Dolar Amerika Serikat", flag: "🇺🇸", symbol: "$", popular: true },
  { code: "JPY", name: "Yen Jepang", flag: "🇯🇵", symbol: "¥", popular: true },
  { code: "CNY", name: "Yuan Renminbi Tiongkok", flag: "🇨🇳", symbol: "¥", popular: true },
  { code: "EUR", name: "Euro Uni Eropa", flag: "🇪🇺", symbol: "€", popular: true },
  { code: "SGD", name: "Dolar Singapura", flag: "🇸🇬", symbol: "S$", popular: true },
  { code: "MYR", name: "Ringgit Malaysia", flag: "🇲🇾", symbol: "RM", popular: true },
  { code: "GBP", name: "Pound Sterling Inggris", flag: "🇬🇧", symbol: "£", popular: true },
  { code: "AUD", name: "Dolar Australia", flag: "🇦🇺", symbol: "A$", popular: true },
  { code: "HKD", name: "Dolar Hong Kong", flag: "🇭🇰", symbol: "HK$", popular: true },
  { code: "KRW", name: "Won Korea Selatan", flag: "🇰🇷", symbol: "₩", popular: true },
  { code: "THB", name: "Baht Thailand", flag: "🇹🇭", symbol: "฿", popular: true },
  { code: "TWD", name: "Dolar Baru Taiwan", flag: "🇹🇼", symbol: "NT$" },
  { code: "PHP", name: "Peso Filipina", flag: "🇵🇭", symbol: "₱" },
  { code: "VND", name: "Dong Vietnam", flag: "🇻🇳", symbol: "₫" },
  { code: "INR", name: "Rupee India", flag: "🇮🇳", symbol: "₹" },
  { code: "SAR", name: "Riyal Arab Saudi", flag: "🇸🇦", symbol: "SR" },
  { code: "AED", name: "Dirham Uni Emirat Arab", flag: "🇦🇪", symbol: "AED" },
  { code: "CAD", name: "Dolar Kanada", flag: "🇨🇦", symbol: "C$" },
  { code: "CHF", name: "Franc Swiss", flag: "🇨🇭", symbol: "CHF" },
  { code: "NZD", name: "Dolar Selandia Baru", flag: "🇳🇿", symbol: "NZ$" },
  { code: "BRL", name: "Real Brasil", flag: "🇧🇷", symbol: "R$" },
  { code: "RUB", name: "Rubel Rusia", flag: "🇷🇺", symbol: "₽" },
  { code: "TRY", name: "Lira Turki", flag: "🇹🇷", symbol: "₺" },
  { code: "ZAR", name: "Rand Afrika Selatan", flag: "🇿🇦", symbol: "R" },
  { code: "SEK", name: "Krona Swedia", flag: "🇸🇪", symbol: "kr" },
  { code: "NOK", name: "Krone Norwegia", flag: "🇳🇴", symbol: "kr" },
  { code: "DKK", name: "Krone Denmark", flag: "🇩🇰", symbol: "kr" },
  { code: "PLN", name: "Zloty Polandia", flag: "🇵🇱", symbol: "zł" },
  { code: "QAR", name: "Riyal Qatar", flag: "🇶🇦", symbol: "QR" },
  { code: "KWD", name: "Dinar Kuwait", flag: "🇰🇼", symbol: "KD" },
  { code: "BHD", name: "Dinar Bahrain", flag: "🇧🇭", symbol: "BD" },
  { code: "OMR", name: "Rial Oman", flag: "🇴🇲", symbol: "RO" },
  { code: "MXN", name: "Peso Meksiko", flag: "🇲🇽", symbol: "Mex$" },
  { code: "EGP", name: "Pound Mesir", flag: "🇪🇬", symbol: "E£" },
  { code: "BND", name: "Dolar Brunei", flag: "🇧🇳", symbol: "B$" },
  { code: "PKR", name: "Rupee Pakistan", flag: "🇵🇰", symbol: "₨" },
  { code: "BDT", name: "Taka Bangladesh", flag: "🇧🇩", symbol: "৳" },
  { code: "LKR", name: "Rupee Sri Lanka", flag: "🇱🇰", symbol: "Rs" },
  { code: "CZK", name: "Koruna Ceko", flag: "🇨🇿", symbol: "Kč" },
  { code: "HUF", name: "Forint Hungaria", flag: "🇭🇺", symbol: "Ft" },
  { code: "ILS", name: "Shekel Israel", flag: "🇮🇱", symbol: "₪" },
  { code: "CLP", name: "Peso Chili", flag: "🇨🇱", symbol: "CLP$" },
  { code: "COP", name: "Peso Kolombia", flag: "🇨🇴", symbol: "COL$" },
  { code: "PEN", name: "Sol Peru", flag: "🇵🇪", symbol: "S/" },
  { code: "KZT", name: "Tenge Kazakhstan", flag: "🇰🇿", symbol: "₸" },
  { code: "UAH", name: "Hryvnia Ukraina", flag: "🇺🇦", symbol: "₴" },
];

interface CurrencySelectorProps {
  selectedCurrency: string;
  onSelectCurrency: (code: string) => void;
  rates?: Record<string, number>; // Rates against USD (rates.USD = 1, rates.IDR = 18232)
  className?: string;
}

export function formatCurrencyValue(amount: number, currencyCode: string): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";

  try {
    const formatted = new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: currencyCode,
      maximumFractionDigits: ["IDR", "JPY", "KRW", "VND", "HUF"].includes(currencyCode) ? 0 : 2,
      minimumFractionDigits: ["IDR", "JPY", "KRW", "VND", "HUF"].includes(currencyCode) ? 0 : 2,
    }).format(abs);
    return `${sign}${formatted}`;
  } catch {
    const item = WORLD_CURRENCIES.find((c) => c.code === currencyCode);
    const sym = item?.symbol || currencyCode;
    const decimals = ["IDR", "JPY", "KRW", "VND", "HUF"].includes(currencyCode) ? 0 : 2;
    const formatted = new Intl.NumberFormat("id-ID", {
      maximumFractionDigits: decimals,
      minimumFractionDigits: decimals,
    }).format(abs);
    return `${sign}${sym} ${formatted}`;
  }
}

export default function CurrencySelector({
  selectedCurrency,
  onSelectCurrency,
  rates = {},
  className = "",
}: CurrencySelectorProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  // Active currency info
  const activeCurrency = useMemo(() => {
    return (
      WORLD_CURRENCIES.find((c) => c.code === selectedCurrency) || {
        code: selectedCurrency,
        name: selectedCurrency,
        flag: "🌐",
        symbol: selectedCurrency,
      }
    );
  }, [selectedCurrency]);

  // Compute exchange rate against IDR (1 unit of currency = X IDR)
  const getRateAgainstIDR = (code: string): number => {
    if (code === "IDR") return 1;
    const idrRate = rates["IDR"] || 18232;
    const targetUsdRate = rates[code];
    if (!targetUsdRate) return 0;
    return Math.round(idrRate / targetUsdRate);
  };

  // Popular currencies for quick chips
  const popularCurrencies = useMemo(() => {
    return WORLD_CURRENCIES.filter((c) => c.popular);
  }, []);

  // Filtered currencies based on search
  const filteredCurrencies = useMemo(() => {
    if (!search.trim()) return WORLD_CURRENCIES;
    const q = search.toLowerCase().trim();
    return WORLD_CURRENCIES.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.symbol.toLowerCase().includes(q)
    );
  }, [search]);

  return (
    <div className={`relative inline-block ${className}`} ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-2xs cursor-pointer group"
        title="Klik untuk mengganti mata uang tampilan (IDR, USD, JPY, CNY, dll)"
      >
        <span className="text-sm">{activeCurrency.flag}</span>
        <span className="font-bold font-mono text-[11px]">{activeCurrency.code}</span>
        <ChevronDown
          className={`h-3 w-3 text-slate-400 group-hover:text-slate-600 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Popover Dropdown */}
      {open && (
        <div className="absolute right-0 top-full mt-2 z-50 w-72 sm:w-80 rounded-3xl border border-slate-200 bg-white p-3 shadow-xl animate-scale-in">
          {/* Header */}
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
              <Globe className="h-3.5 w-3.5 text-blue-600" />
              <span>Pilih Mata Uang Tampilan</span>
            </div>
            {selectedCurrency !== "IDR" && (
              <button
                type="button"
                onClick={() => {
                  onSelectCurrency("IDR");
                  setOpen(false);
                }}
                className="text-[10px] font-bold text-blue-600 hover:underline cursor-pointer"
              >
                Reset IDR
              </button>
            )}
          </div>

          {/* Search Box */}
          <div className="relative mb-2.5">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode atau nama (JPY, CNY, USD, Yen)..."
              className="w-full pl-8 pr-7 py-1.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 transition-all"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Quick Popular Pills */}
          {!search && (
            <div className="mb-2.5 pb-2.5 border-b border-slate-100">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                Populer & Favorit:
              </div>
              <div className="flex flex-wrap gap-1">
                {popularCurrencies.map((c) => {
                  const isSelected = c.code === selectedCurrency;
                  return (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => {
                        onSelectCurrency(c.code);
                        setOpen(false);
                      }}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                        isSelected
                          ? "bg-blue-600 text-white shadow-2xs"
                          : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                      }`}
                    >
                      <span>{c.flag}</span>
                      <span>{c.code}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Scrollable Currency List */}
          <div className="max-h-64 overflow-y-auto divide-y divide-slate-50 pr-1 space-y-0.5">
            {filteredCurrencies.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500">
                Mata uang "<strong>{search}</strong>" tidak ditemukan.
              </div>
            ) : (
              filteredCurrencies.map((c) => {
                const isSelected = c.code === selectedCurrency;
                const rateAgainstIDR = getRateAgainstIDR(c.code);
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => {
                      onSelectCurrency(c.code);
                      setOpen(false);
                    }}
                    className={`w-full px-2.5 py-2 rounded-xl text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                      isSelected
                        ? "bg-blue-50/80 text-blue-900 font-bold"
                        : "hover:bg-slate-50 text-slate-800"
                    }`}
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="text-base shrink-0">{c.flag}</span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-xs font-mono">{c.code}</span>
                          <span className="text-[11px] text-slate-500 truncate font-normal">
                            • {c.name}
                          </span>
                        </div>
                        {c.code !== "IDR" && rateAgainstIDR > 0 && (
                          <div className="text-[10px] text-slate-400 font-mono">
                            1 {c.code} ≈ Rp {rateAgainstIDR.toLocaleString("id-ID")}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-1">
                      {isSelected ? (
                        <Check className="h-3.5 w-3.5 text-blue-600 stroke-[2.5]" />
                      ) : (
                        <span className="text-[11px] font-semibold text-slate-400 font-mono">
                          {c.symbol}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Footer note */}
          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
            <span>Kurs realtime diperbarui otomatis</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-slate-500 hover:text-slate-800 font-semibold"
            >
              Tutup [Esc]
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
