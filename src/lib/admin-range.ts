import { z } from "zod";

export const ADMIN_RANGES = ["24h", "7d", "30d"] as const;

export type AdminRange = (typeof ADMIN_RANGES)[number];

export type BucketUnit = "hour" | "day";

type RangeSpec = { label: string; hours: number; bucketHours: number; unit: BucketUnit };

const HOURS_PER_DAY = 24;

/**
 * SOURCE OF TRUTH KEYWORDS: ADMIN_RANGES, AdminRange, RANGE_SPECS, parseAdminRange, dashboard range, 24h 7d 30d, bucket size
 * WHAT:  The admin dashboard time ranges, how long each is and how wide each chart bucket is.
 * WHY:   The range switcher, the SQL time series and the chart axis labels must agree on the same
 *        window and bucket size. ?range= is untrusted input, so it is parsed with a safe default.
 * WHERE: src/server/admin/metrics.ts, src/app/admin/page.tsx, src/components/admin/range-switcher.tsx.
 */
export const RANGE_SPECS: Record<AdminRange, RangeSpec> = {
  "24h": { label: "Last 24 hours", hours: HOURS_PER_DAY, bucketHours: 1, unit: "hour" },
  "7d": { label: "Last 7 days", hours: 7 * HOURS_PER_DAY, bucketHours: 6, unit: "hour" },
  "30d": { label: "Last 30 days", hours: 30 * HOURS_PER_DAY, bucketHours: HOURS_PER_DAY, unit: "day" },
};

export const DEFAULT_ADMIN_RANGE: AdminRange = "7d";

const rangeSchema = z.enum(ADMIN_RANGES).catch(DEFAULT_ADMIN_RANGE);

export function parseAdminRange(value: unknown): AdminRange {
  return rangeSchema.parse(value);
}
