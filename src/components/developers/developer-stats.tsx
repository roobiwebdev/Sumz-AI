import { Activity, KeyRound, TriangleAlert, Webhook } from "lucide-react";
import { StatCard, type StatDelta } from "@/components/ui/stat-card";
import type { ApiKeyView, ApiUsage } from "@/server/developers";
import type { DeliveryView } from "@/server/webhooks/endpoints";

const WEEK = 7;
const DAY_MS = 86_400_000;
const RECENT_KEY_USE_DAYS = 14;

type DayTotals = { requests: number; errors: number };

function dailyTotals(usage: ApiUsage): DayTotals[] {
  return usage.days.map((_, index) => ({
    requests: usage.series.reduce((total, series) => total + (series.ok[index] ?? 0) + (series.error[index] ?? 0), 0),
    errors: usage.series.reduce((total, series) => total + (series.error[index] ?? 0), 0),
  }));
}

function sumRequests(days: DayTotals[]): number {
  return days.reduce((total, day) => total + day.requests, 0);
}

function weekOverWeek(days: DayTotals[]): StatDelta | undefined {
  const thisWeek = sumRequests(days.slice(-WEEK));
  const lastWeek = sumRequests(days.slice(-WEEK * 2, -WEEK));
  if (lastWeek === 0) return undefined;
  const change = ((thisWeek - lastWeek) / lastWeek) * 100;
  return { value: `${Math.abs(change).toFixed(1)}%`, direction: change >= 0 ? "up" : "down", good: change >= 0 };
}

function percent(part: number, whole: number): string {
  return whole === 0 ? "—" : `${((part / whole) * 100).toFixed(1)}%`;
}

function isActive(key: ApiKeyView, now: number): boolean {
  return key.expiresAt === null || key.expiresAt.getTime() > now;
}

function usedRecently(key: ApiKeyView, now: number): boolean {
  return key.lastUsedAt !== null && now - key.lastUsedAt.getTime() < RECENT_KEY_USE_DAYS * DAY_MS;
}

/**
 * SOURCE OF TRUTH KEYWORDS: DeveloperStats, developer KPIs, requests 14 days, error rate, active keys, webhook success rate
 * WHAT:  The KPI row on /app/developers, computed from the data the page already loads: requests and error rate
 *        from the 14-day usage series, active keys from the key list, webhook success from the delivery log.
 * WHY:   No extra queries; `renderedAt` comes from the request so the component stays pure; the webhook card is left out when webhooks are switched off on the server.
 * WHERE: src/app/app/developers/page.tsx.
 */
export function DeveloperStats({
  usage,
  keys,
  deliveries,
  webhooksEnabled,
  renderedAt,
}: {
  usage: ApiUsage;
  keys: ApiKeyView[];
  deliveries: DeliveryView[];
  webhooksEnabled: boolean;
  renderedAt: Date;
}) {
  const now = renderedAt.getTime();
  const days = dailyTotals(usage);
  const requests = sumRequests(days);
  const errors = days.reduce((total, day) => total + day.errors, 0);
  const activeKeys = keys.filter((key) => isActive(key, now));
  const recentKeys = activeKeys.filter((key) => usedRecently(key, now)).length;
  const succeeded = deliveries.filter((delivery) => delivery.status === "succeeded").length;
  const finished = succeeded + deliveries.filter((delivery) => delivery.status === "failed").length;

  return (
    <div className={webhooksEnabled ? "grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" : "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4"}>
      <StatCard tone="glow" icon={Activity} label="Requests · 14 days" value={requests.toLocaleString("en")} delta={weekOverWeek(days)} caption="Week over week, all keys" />
      <StatCard icon={TriangleAlert} label="Error rate" value={percent(errors, requests)} caption={`${errors.toLocaleString("en")} failed of ${requests.toLocaleString("en")} requests`} />
      <StatCard icon={KeyRound} label="Active keys" value={activeKeys.length.toString()} caption={`${recentKeys} used in the last ${RECENT_KEY_USE_DAYS} days`} />
      {webhooksEnabled ? (
        <StatCard
          icon={Webhook}
          label="Webhook success"
          value={percent(succeeded, finished)}
          caption={finished === 0 ? "No finished deliveries yet" : `${succeeded} of ${finished} recent deliveries`}
        />
      ) : null}
    </div>
  );
}
