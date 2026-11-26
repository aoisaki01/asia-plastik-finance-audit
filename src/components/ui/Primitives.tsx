"use client";

import React from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

export function Card({
  children,
  className = "",
  padding = true,
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  padding?: boolean;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={`rounded-xl border border-[#DCE7F5] bg-white shadow-[0_1px_2px_rgba(11,25,44,0.04)] ${
        padding ? "p-5" : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0">
        <h1 className="text-[22px] font-semibold tracking-tight text-[#0B192C]">
          {title}
        </h1>
        {description && (
          <p className="mt-1 text-sm text-[#475E78]">{description}</p>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}

export function StatTile({
  label,
  value,
  subtext,
  tone = "neutral",
}: {
  label: string;
  value: string;
  subtext?: string;
  tone?: "neutral" | "positive" | "warning" | "sky";
}) {
  const toneClass =
    tone === "positive"
      ? "text-[#047857]"
      : tone === "warning"
      ? "text-[#B45309]"
      : tone === "sky"
      ? "text-[#0369A1]"
      : "text-[#586E89]";

  return (
    <div className="rounded-xl border border-[#DCE7F5] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(11,25,44,0.04)]">
      <div className="text-xs font-medium text-[#586E89]">{label}</div>
      <div className="num mt-1.5 text-[22px] font-semibold tracking-tight text-[#0B192C]">
        {value}
      </div>
      {subtext && (
        <div className={`mt-1.5 text-xs font-medium ${toneClass}`}>{subtext}</div>
      )}
    </div>
  );
}

export function Tabs<T extends string>({
  items,
  active,
  onChange,
}: {
  items: { id: T; label: string; count?: number }[];
  active: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className="mb-5 flex items-center gap-1 overflow-x-auto border-b border-[#DCE7F5]">
      {items.map((item) => {
        const isActive = item.id === active;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={`relative whitespace-nowrap px-3.5 py-2.5 text-sm font-medium transition-colors ${
              isActive
                ? "text-[#0369A1]"
                : "text-[#586E89] hover:text-[#0B192C]"
            }`}
          >
            <span className="flex items-center gap-2">
              {item.label}
              {typeof item.count === "number" && (
                <span
                  className={`num rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${
                    isActive
                      ? "bg-[#E0F2FE] text-[#0369A1]"
                      : "bg-[#EDF4FC] text-[#586E89]"
                  }`}
                >
                  {item.count}
                </span>
              )}
            </span>
            {isActive && (
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#0284C7]" />
            )}
          </button>
        );
      })}
    </div>
  );
}

export function StatusBadge({
  status,
}: {
  status: string;
}) {
  const s = (status || "").toLowerCase();
  let colorClasses = "bg-sky-50 text-sky-700 border-sky-200";

  if (s.includes("tidak aktif") || s.includes("nonaktif") || s.includes("batal") || s.includes("tolak") || s.includes("habis")) {
    colorClasses = "bg-slate-100 text-slate-600 border-slate-200";
  } else if (s.includes("lunas") || s.includes("aktif") || s.includes("selesai") || s.includes("terverifikasi") || s.includes("terekonsiliasi")) {
    colorClasses = "bg-emerald-50 text-emerald-700 border-emerald-200";
  } else if (s.includes("sebagian")) {
    colorClasses = "bg-indigo-50 text-indigo-700 border-indigo-200";
  } else if (s.includes("jatuh tempo") || s.includes("lewat")) {
    colorClasses = "bg-rose-50 text-rose-700 border-rose-200";
  } else if (s.includes("approval") || s.includes("pending") || s.includes("menunggu") || s.includes("belum")) {
    colorClasses = "bg-amber-50 text-amber-700 border-amber-200";
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${colorClasses}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      <span>{status}</span>
    </span>
  );
}

export function PrimaryButton({
  children,
  onClick,
  type = "button",
  className = "",
  disabled = false,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  className?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-lg bg-[#0369A1] px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0284C7] focus:outline-none focus:ring-2 focus:ring-[#38BDF8] focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  onClick,
  type = "button",
  className = "",
  disabled = false,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  className?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-lg border border-[#B8D0EC] bg-white px-3.5 py-2 text-sm font-medium text-[#0B192C] transition-colors hover:bg-[#EDF4FC] focus:outline-none focus:ring-2 focus:ring-[#38BDF8] disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      {children}
    </button>
  );
}

export function SlideDrawer({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#0B192C]/25 transition-opacity"
        onClick={onClose}
      />
      <div className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-[#DCE7F5] bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-[#DCE7F5] bg-[#F8FBFF] px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-[#0B192C]">{title}</h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[#586E89]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#586E89] transition-colors hover:bg-[#EBF3FC] hover:text-[#0B192C]"
            aria-label="Tutup panel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-[#0B192C]/45 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />
      <div
        className={`relative z-10 w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-2xl border border-[#DCE7F5] bg-white p-6 shadow-2xl transition-all`}
      >
        <div className="mb-4 flex items-start justify-between border-b border-[#EDF4FC] pb-3">
          <div>
            <h3 className="text-base font-semibold text-[#0B192C]">{title}</h3>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[#586E89]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#586E89] hover:bg-[#F4F8FD] hover:text-[#0B192C]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  action,
  icon: Icon,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  action?: React.ReactNode;
  icon?: React.ElementType;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#DCE7F5] bg-[#F8FBFF] p-8 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E0F2FE] text-[#0369A1]">
        {Icon ? (
          <Icon className="h-6 w-6" />
        ) : (
          <svg
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
        )}
      </div>
      <h4 className="mt-3 text-sm font-semibold text-[#0B192C]">{title}</h4>
      <p className="mt-1 max-w-sm text-xs text-[#586E89]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
      {!action && actionLabel && onAction && (
        <div className="mt-4">
          <PrimaryButton onClick={onAction}>{actionLabel}</PrimaryButton>
        </div>
      )}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  disabled = false,
  label,
  description,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
  description?: string;
}) {
  return (
    <label className={`flex items-center justify-between gap-3 ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}>
      {(label || description) && (
        <div className="flex-1">
          {label && <div className="text-xs font-semibold text-slate-800">{label}</div>}
          {description && <div className="text-[11px] text-slate-500 mt-0.5">{description}</div>}
        </div>
      )}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
          checked ? "bg-blue-600" : "bg-slate-200"
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
            checked ? "translate-x-4" : "translate-x-0"
          }`}
        />
      </button>
    </label>
  );
}

export { DatePicker } from "./DatePicker";
