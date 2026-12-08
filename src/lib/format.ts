import type { OrderStatus, PayMethod } from "./types";

const TZ = "Asia/Kolkata";

export function money(value: number | string | null | undefined) {
  const n = Number(value ?? 0);
  return "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

/** Today's date in India as YYYY-MM-DD. */
export function todayIST(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);
}

export function addDays(day: string, days: number) {
  const d = new Date(`${day}T12:00:00+05:30`);
  d.setUTCDate(d.getUTCDate() + days);
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);
}

/** Start and end (exclusive) timestamps for a range of Indian days. */
export function dayRange(from: string, to: string) {
  return { start: `${from}T00:00:00+05:30`, end: `${addDays(to, 1)}T00:00:00+05:30` };
}

export function showDate(value: string | null | undefined) {
  if (!value) return "";
  const d = value.length === 10 ? new Date(`${value}T12:00:00+05:30`) : new Date(value);
  return d.toLocaleDateString("en-IN", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" });
}

export function showDateTime(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    timeZone: TZ,
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function showTime(value: string) {
  return new Date(value).toLocaleTimeString("en-IN", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
}

export const STATUS: Record<OrderStatus, { label: string; icon: string; chip: string }> = {
  working: { label: "Work going on", icon: "🛠️", chip: "bg-amber-50 text-amber-700 border-amber-200" },
  ready: { label: "Ready to collect", icon: "✅", chip: "bg-sky-50 text-sky-700 border-sky-200" },
  delivered: { label: "Given to customer", icon: "📦", chip: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  cancelled: { label: "Cancelled", icon: "❌", chip: "bg-slate-100 text-slate-500 border-slate-200" },
};

export const METHODS: Record<PayMethod, { label: string; icon: string }> = {
  cash: { label: "Cash", icon: "💵" },
  upi: { label: "UPI", icon: "📱" },
  card: { label: "Card", icon: "💳" },
  other: { label: "Other", icon: "🔁" },
};

export const EXPENSE_CATEGORIES = [
  { name: "Paper & Ink", icon: "🖨️" },
  { name: "Frames", icon: "🖼️" },
  { name: "Lamination", icon: "📄" },
  { name: "Rent", icon: "🏠" },
  { name: "Electricity", icon: "💡" },
  { name: "Internet & Phone", icon: "📶" },
  { name: "Travel", icon: "🛵" },
  { name: "Tea & Snacks", icon: "☕" },
  { name: "Repair", icon: "🔧" },
  { name: "Salary", icon: "👷" },
  { name: "Staff advance", icon: "🤝" },
  { name: "Other", icon: "📌" },
];

export function cleanPhone(value: string) {
  let digits = value.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  return digits;
}
