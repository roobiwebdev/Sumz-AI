/**
 * SOURCE OF TRUTH KEYWORDS: formatMetric, MetricFormat, usd, micros, latency ms, percent, compact count, formatAge, formatDateTime
 * WHAT:  Formats dashboard numbers (counts, micro-dollar spend, milliseconds, ratios) and times for display.
 * WHY:   Server components and client charts must render the same value the same way; charts receive a
 *        format name instead of a function because functions can't cross the server/client boundary.
 * WHERE: src/components/admin/*, src/app/admin/*, src/server/admin/maintenance.ts (alert email).
 */
export type MetricFormat = "count" | "usd" | "ms" | "percent";

const MICROS_PER_DOLLAR = 1_000_000;
const MS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;
const SMALL_USD = 0.01;
const COMPACT_COUNT_FROM = 10_000;

const countFormat = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const exactCountFormat = new Intl.NumberFormat("en");
const usdFormat = new Intl.NumberFormat("en", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
const smallUsdFormat = new Intl.NumberFormat("en", { style: "currency", currency: "USD", maximumSignificantDigits: 2 });
const percentFormat = new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 1 });
const dateTimeFormat = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" });
const dateFormat = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export function formatMetric(value: number | null, format: MetricFormat): string {
  if (value === null || !Number.isFinite(value)) return "—";
  if (format === "usd") return formatUsdMicros(value);
  if (format === "ms") return formatMs(value);
  if (format === "percent") return percentFormat.format(value);
  return Math.abs(value) < COMPACT_COUNT_FROM ? exactCountFormat.format(Math.round(value)) : countFormat.format(value);
}

function formatUsdMicros(micros: number): string {
  const dollars = micros / MICROS_PER_DOLLAR;
  if (dollars !== 0 && Math.abs(dollars) < SMALL_USD) return smallUsdFormat.format(dollars);
  return usdFormat.format(dollars);
}

function formatMs(ms: number): string {
  if (ms < MS_PER_SECOND) return `${Math.round(ms)} ms`;
  return `${(ms / MS_PER_SECOND).toFixed(ms < MS_PER_SECOND * 10 ? 2 : 1)} s`;
}

export function formatAge(fromMs: number, nowMs = Date.now()): string {
  const seconds = Math.max(0, Math.round((nowMs - fromMs) / MS_PER_SECOND));
  if (seconds < SECONDS_PER_MINUTE) return `${seconds}s`;
  const minutes = Math.round(seconds / SECONDS_PER_MINUTE);
  if (minutes < MINUTES_PER_HOUR) return `${minutes}m`;
  const hours = Math.round(minutes / MINUTES_PER_HOUR);
  if (hours < HOURS_PER_DAY) return `${hours}h`;
  return `${Math.round(hours / HOURS_PER_DAY)}d`;
}

export function formatDateTime(value: Date): string {
  return `${dateTimeFormat.format(value)} UTC`;
}

export function formatDate(value: Date): string {
  return dateFormat.format(value);
}

const hourBucketFormat = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", hour: "numeric", timeZone: "UTC" });
const dayBucketFormat = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });

export function formatBucket(value: Date, unit: "hour" | "day"): string {
  return (unit === "hour" ? hourBucketFormat : dayBucketFormat).format(value);
}
