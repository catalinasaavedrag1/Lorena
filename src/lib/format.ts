import { APP } from "@/config/app";

const clp = new Intl.NumberFormat(APP.locale, {
  style: "currency",
  currency: APP.currency,
  maximumFractionDigits: 0,
});
const num = new Intl.NumberFormat(APP.locale, { maximumFractionDigits: 1 });
const num2 = new Intl.NumberFormat(APP.locale, { maximumFractionDigits: 2 });

export function formatCLP(value: number): string {
  return clp.format(Math.round(value));
}

export function formatNumber(value: number, decimals: 1 | 2 = 1): string {
  return (decimals === 2 ? num2 : num).format(value);
}

export function formatCm(value: number | undefined | null): string {
  if (value == null || Number.isNaN(value)) return "—";
  return `${num.format(value)} cm`;
}

export function formatDims(a?: number | null, b?: number | null, c?: number | null): string {
  const parts = [a, b, c].filter((v): v is number => typeof v === "number" && !Number.isNaN(v));
  if (!parts.length) return "—";
  return `${parts.map((p) => num.format(p)).join(" × ")} cm`;
}

export function formatMeters(value: number): string {
  return `${num2.format(value)} m`;
}

export function formatPercent(value: number): string {
  return `${num.format(value * 100)} %`;
}

const dateFmt = new Intl.DateTimeFormat(APP.locale, {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: APP.timeZone,
});
const dateLongFmt = new Intl.DateTimeFormat(APP.locale, {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: APP.timeZone,
});
const dateTimeFmt = new Intl.DateTimeFormat(APP.locale, {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: APP.timeZone,
});

/**
 * Las fechas sin hora ("2026-12-13") son días del calendario: se fijan a
 * mediodía UTC para que la zona horaria de Chile no las corra al día anterior.
 */
const toDate = (iso: string) => new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T12:00:00Z` : iso);

export function formatDate(iso: string | undefined | null): string {
  if (!iso) return "—";
  return dateFmt.format(toDate(iso));
}

export function formatDateLong(iso: string): string {
  return dateLongFmt.format(toDate(iso));
}

export function formatDateTime(iso: string): string {
  return dateTimeFmt.format(new Date(iso));
}

export function formatDays(range: { min: number; max: number } | number): string {
  if (typeof range === "number") return `${range} ${range === 1 ? "día hábil" : "días hábiles"}`;
  if (range.min === range.max) return formatDays(range.min);
  return `${range.min} a ${range.max} días hábiles`;
}

export function plural(n: number, singular: string, pluralForm?: string): string {
  return `${num.format(n)} ${n === 1 ? singular : (pluralForm ?? `${singular}s`)}`;
}
