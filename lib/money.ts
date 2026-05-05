/**
 * Parse a numeric money string that may use:
 * - Thousands: 12,000 or 1,234,567
 * - US decimals: 1,234.56
 * - EU decimals: 1.234,56 or 12,50
 */
export function parseMoneyString(raw: string): number {
  let s = raw.trim().replace(/\s/g, "");
  if (!s) return Number.NaN;

  const hasDot = s.includes(".");
  const hasComma = s.includes(",");

  if (hasDot && hasComma) {
    if (s.lastIndexOf(",") > s.lastIndexOf(".")) {
      // EU: 1.234,56
      s = s.replace(/\./g, "").replace(",", ".");
    } else {
      // US: 1,234.56
      s = s.replace(/,/g, "");
    }
  } else if (hasComma) {
    const segments = s.split(",");
    const lastSeg = segments[segments.length - 1] ?? "";
    const commaCount = segments.length - 1;
    // Single comma and 1–2 digits after → decimal comma (e.g. 12,50)
    if (commaCount === 1 && /^[0-9]{1,2}$/.test(lastSeg)) {
      s = s.replace(",", ".");
    } else {
      // Thousand separators (e.g. 12,000 or 1,234,567)
      s = s.replace(/,/g, "");
    }
  }

  const n = Number.parseFloat(s);
  return Number.isFinite(n) ? n : Number.NaN;
}

/** Parse Supabase numeric / user input / Excel-exported numbers */
export function parseMoney(value: string | number | null | undefined): number {
  if (value === null || value === undefined) return 0;
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  const n = parseMoneyString(String(value));
  return Number.isFinite(n) ? n : 0;
}

export function formatEur(amount: number): string {
  return new Intl.NumberFormat("sq-AL", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 2,
  }).format(amount);
}
