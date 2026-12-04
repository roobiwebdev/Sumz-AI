import "server-only";
import { sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { formatMetric } from "@/lib/metric-format";
import { sendNoticeEmail } from "@/server/email";
import { serverEnv } from "@/server/env";
import { startOfUtcDay } from "@/server/quota";
import { pruneRateLimitBuckets } from "@/server/rate-limit";
import { recordAudit } from "./audit";
import { getFailureReasons, getKpis, type KpiPeriod, type MetricsWindow } from "./metrics";

const MS_PER_DAY = 86_400_000;
const USAGE_RETENTION_DAYS = 90;
const FINISHED_JOB_RETENTION_DAYS = 7;
const RATE_LIMIT_RETENTION_DAYS = 1;
const DELETE_BATCH_SIZE = 5000;
const MICROS_PER_DOLLAR = 1_000_000;

export type DailyMaintenanceReport = {
  usageEventsDeleted: number;
  jobsDeleted: number;
  yesterday: { summaries: number; errors: number; spendUsd: number };
  spendAlertSent: boolean;
  timedOut: boolean;
};

/**
 * SOURCE OF TRUTH KEYWORDS: runDailyMaintenance, daily cron, retention, delete old usage events, prune jobs, spend alert, health email
 * WHAT:  The once-a-day housekeeping run: deletes ledger rows older than 90 days and finished jobs older
 *        than 7 days in batches, prunes old rate-limit windows, emails ADMIN_EMAILS when yesterday's spend
 *        passed ALERT_DAILY_SPEND_USD, and writes the outcome to admin_audit (system actor).
 * WHY:   Batched deletes keep each statement short so they never lock the ledger for long and stop at the
 *        time budget; whatever is left is picked up the next day. The audit row proves the cron ran.
 * WHERE: src/app/api/cron/daily/route.ts (Vercel Cron, once a day).
 */
export async function runDailyMaintenance(options: { budgetMs: number }): Promise<DailyMaintenanceReport> {
  const deadline = Date.now() + options.budgetMs;
  const usage = await deleteInBatches(oldUsageEvents, deadline);
  const jobs = await deleteInBatches(finishedJobs, deadline);
  await pruneRateLimitBuckets(daysAgo(RATE_LIMIT_RETENTION_DAYS));
  const yesterday = await yesterdayHealth();
  const spendAlertSent = await sendSpendAlertIfNeeded(yesterday);
  const report: DailyMaintenanceReport = {
    usageEventsDeleted: usage.deleted,
    jobsDeleted: jobs.deleted,
    yesterday: { summaries: yesterday.current.summaries, errors: yesterday.errors, spendUsd: toUsd(yesterday.current.spendMicros) },
    spendAlertSent,
    timedOut: usage.timedOut || jobs.timedOut,
  };
  await recordAudit({ actorId: null, action: "maintenance.daily", meta: auditMeta(report) });
  return report;
}

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * MS_PER_DAY);
}

function oldUsageEvents(): SQL {
  return sql`delete from usage_event where id in (
    select id from usage_event where at < ${daysAgo(USAGE_RETENTION_DAYS).toISOString()}::timestamptz limit ${DELETE_BATCH_SIZE})`;
}

function finishedJobs(): SQL {
  return sql`delete from job where id in (
    select id from job where status in ('done', 'canceled')
      and finished_at < ${daysAgo(FINISHED_JOB_RETENTION_DAYS).toISOString()}::timestamptz
    limit ${DELETE_BATCH_SIZE})`;
}

async function deleteInBatches(statement: () => SQL, deadline: number): Promise<{ deleted: number; timedOut: boolean }> {
  let deleted = 0;
  while (Date.now() < deadline) {
    const result = await db.execute(statement());
    const batch = result.rowCount ?? 0;
    deleted += batch;
    if (batch < DELETE_BATCH_SIZE) return { deleted, timedOut: false };
  }
  return { deleted, timedOut: true };
}

type YesterdayHealth = { current: KpiPeriod; previous: KpiPeriod; errors: number; topError: string | null };

async function yesterdayHealth(): Promise<YesterdayHealth> {
  const today = startOfUtcDay();
  const window: MetricsWindow = {
    range: "24h",
    from: new Date(today.getTime() - MS_PER_DAY),
    to: today,
    previousFrom: new Date(today.getTime() - 2 * MS_PER_DAY),
    bucketHours: 1,
    unit: "hour",
  };
  const [kpis, failures] = await Promise.all([getKpis(window), getFailureReasons(window)]);
  return {
    ...kpis,
    errors: failures.reduce((sum, failure) => sum + failure.count, 0),
    topError: failures[0]?.code ?? null,
  };
}

async function sendSpendAlertIfNeeded(health: YesterdayHealth): Promise<boolean> {
  const threshold = serverEnv.ALERT_DAILY_SPEND_USD;
  const recipients = serverEnv.ADMIN_EMAILS;
  const spendUsd = toUsd(health.current.spendMicros);
  if (threshold === undefined || recipients.length === 0 || spendUsd <= threshold) return false;
  await sendNoticeEmail({
    to: recipients,
    subject: `Sumz AI spend alert: ${formatMetric(health.current.spendMicros, "usd")} yesterday`,
    heading: "Yesterday's OpenAI spend passed your alert threshold",
    body: `Spend was ${formatMetric(health.current.spendMicros, "usd")} against a threshold of ${formatMetric(threshold * MICROS_PER_DOLLAR, "usd")}. Here is how the day went.`,
    facts: healthFacts(health),
  });
  return true;
}

function healthFacts(health: YesterdayHealth): Array<{ label: string; value: string }> {
  const { current, previous } = health;
  return [
    { label: "Spend (day before)", value: `${formatMetric(current.spendMicros, "usd")} (${formatMetric(previous.spendMicros, "usd")})` },
    { label: "Summaries", value: formatMetric(current.summaries, "count") },
    { label: "Summary success rate", value: formatMetric(current.successRate, "percent") },
    { label: "Cost per summary", value: formatMetric(current.costPerSummaryMicros, "usd") },
    { label: "Errors (all operations)", value: formatMetric(health.errors, "count") },
    { label: "Most common error", value: health.topError ?? "none" },
    { label: "Active users", value: formatMetric(current.activeUsers, "count") },
    { label: "p95 summary latency", value: formatMetric(current.p95Ms, "ms") },
  ];
}

function toUsd(micros: number): number {
  return micros / MICROS_PER_DOLLAR;
}

function auditMeta(report: DailyMaintenanceReport) {
  return {
    usageEventsDeleted: report.usageEventsDeleted,
    jobsDeleted: report.jobsDeleted,
    summaries: report.yesterday.summaries,
    errors: report.yesterday.errors,
    spendUsd: report.yesterday.spendUsd,
    spendAlertSent: report.spendAlertSent,
    timedOut: report.timedOut,
  };
}
