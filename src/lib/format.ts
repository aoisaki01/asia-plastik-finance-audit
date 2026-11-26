export function formatIDR(amount: number | null | undefined, compact = false): string {
  const num = typeof amount === "number" && !isNaN(amount) ? amount : (Number(amount) || 0);
  const abs = Math.abs(num);
  const sign = num < 0 ? "-" : "";
  if (compact) {
    if (abs >= 1_000_000_000) {
      return `${sign}Rp ${(abs / 1_000_000_000).toFixed(2).replace(".", ",")} M`;
    }
    if (abs >= 1_000_000) {
      return `${sign}Rp ${(abs / 1_000_000).toFixed(1).replace(".", ",")} Jt`;
    }
  }
  const formatted = new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(abs);
  return `${sign}Rp ${formatted}`;
}

export function formatUSD(amount: number): string {
  const sign = amount < 0 ? "-" : "";
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(amount));
  return `${sign}$ ${formatted}`;
}

export function formatPct(val: number, withPlus = true): string {
  const prefix = val > 0 && withPlus ? "+" : "";
  return `${prefix}${val.toFixed(1).replace(".", ",")}%`;
}
