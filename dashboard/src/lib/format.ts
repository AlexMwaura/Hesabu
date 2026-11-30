// Formatting for Kenyan shillings, quantities and Nairobi times. Amounts arrive from the API in cents.

const ZONE = "Africa/Nairobi";

const money = new Intl.NumberFormat("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const whole = new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 });

/** "KES 1,234.50"; negatives as "−KES 50.00". */
export function kes(cents: number): string {
  const sign = cents < 0 ? "−" : "";
  return `${sign}KES ${money.format(Math.abs(cents) / 100)}`;
}

/** Headline form: drops ".00" on whole shillings. */
export function kesShort(cents: number): string {
  const sign = cents < 0 ? "−" : "";
  const abs = Math.abs(cents);
  return `${sign}KES ${abs % 100 === 0 ? whole.format(abs / 100) : money.format(abs / 100)}`;
}

/**
 * Parses a shilling amount typed by a person ("350", "1,200.50", "KES 99") into cents.
 * Returns null for anything that isn't a non-negative amount with at most two decimals.
 */
export function toCents(input: string): number | null {
  const s = input.trim().replace(/^KES\s*/i, "").replace(/,/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const [shillings, fraction = ""] = s.split(".");
  return Number(shillings) * 100 + Number(fraction.padEnd(2, "0"));
}

/** Quantities arrive as decimals ("17.000"); show "17" or "1.5". */
export function qty(value: number | string): string {
  const n = typeof value === "string" ? Number(value) : value;
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(3)));
}

export function percent(part: number, whole: number): number {
  return whole <= 0 ? 0 : Math.round((part / whole) * 100);
}

/** Today's date in Nairobi as YYYY-MM-DD. */
export function nairobiToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** A YYYY-MM-DD query value, or today if it's missing or malformed. */
export function dateParam(value: string | string[] | undefined, now: Date = new Date()): string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : nairobiToday(now);
}

export function longDate(isoDate: string): string {
  return new Intl.DateTimeFormat("en-KE", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(`${isoDate}T00:00:00Z`));
}

/** "14:05" in Nairobi time. */
export function clock(iso: string): string {
  return new Intl.DateTimeFormat("en-KE", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: ZONE }).format(new Date(iso));
}

/** "just now", "12 min ago", "3 h ago", "2 days ago". */
export function ago(iso: string, now: Date = new Date()): string {
  const minutes = Math.floor((now.getTime() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "1 day ago" : `${days} days ago`;
}

export function minutesSince(iso: string, now: Date = new Date()): number {
  return (now.getTime() - new Date(iso).getTime()) / 60000;
}

export const METHOD_LABELS: Record<string, string> = {
  CASH: "Cash",
  MPESA_CODE: "M-Pesa (typed code)",
  MPESA_STK: "M-Pesa (prompt)",
  CREDIT: "Deni",
  MPESA: "M-Pesa refund",
};

export const TAX_LABELS: Record<string, string> = {
  A: "A · Exempt",
  B: "B · VAT 16%",
  C: "C · Zero-rated",
  D: "D · Non-VAT",
  E: "E · VAT 8%",
};
