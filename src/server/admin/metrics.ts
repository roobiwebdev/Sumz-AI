import "server-only";
import { sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { usageChannel, usageOp, type UsageChannel, type UsageOp } from "@/db/schema";
import { RANGE_SPECS, type AdminRange, type BucketUnit } from "@/lib/admin-range";
import { queryRows, sqlDate, sqlNullableDate, sqlNullableNumber, sqlNumber } from "./sql";

const MS_PER_HOUR = 3_600_000;
const BUCKET_ORIGIN = "2000-01-01T00:00:00Z";
const TOP_FAILURE_CODES = 8;
const TOP_DOMAINS = 8;
const DOMAIN_CANDIDATES = 50;
const MIN_DOMAIN_REQUESTS = 2;
const TOP_API_KEYS = 8;
const RECENT_JOB_FAILURES = 6;

/**
 * SOURCE OF TRUTH KEYWORDS: MetricsWindow, metricsWindow, range window, previous period, bucket step, admin time range
 * WHAT:  The concrete time window for a dashboard range: [from, to), the equally long previous period
 *        for deltas, and the chart bucket width.
 * WHY:   Every dashboard query takes the same window so all panels describe the same moment.
 * WHERE: src/server/admin/metrics.ts, src/app/admin/page.tsx.
 */
export type MetricsWindow = {
  range: AdminRange;
  from: Date;
  to: Date;
  previousFrom: Date;
  bucketHours: number;
  unit: BucketUnit;
};

export function metricsWindow(range: AdminRange, now = new Date()): MetricsWindow {
  const spec = RANGE_SPECS[range];
  const spanMs = spec.hours * MS_PER_HOUR;
  return {
    range,
    from: new Date(now.getTime() - spanMs),
    to: now,
    previousFrom: new Date(now.getTime() - 2 * spanMs),
    bucketHours: spec.bucketHours,
    unit: spec.unit,
  };
}

function ts(value: Date) {
  return sql`${value.toISOString()}::timestamptz`;
}

function step(window: MetricsWindow) {
  return sql`${`${window.bucketHours} hours`}::interval`;
}

function bucketOf(window: MetricsWindow, column: SQL) {
  return sql`date_bin(${step(window)}, ${column}, ${BUCKET_ORIGIN}::timestamptz)`;
}

const AT = sql.raw("at");

function inWindow(window: MetricsWindow) {
  return sql`at >= ${ts(window.from)} and at < ${ts(window.to)}`;
}

const kpiRow = z.object({
  period: z.enum(["current", "previous"]),
  summariesOk: sqlNumber,
  summariesFailed: sqlNumber,
  activeUsers: sqlNumber,
  spendMicros: sqlNumber,
  summarizeSpendMicros: sqlNumber,
  p50Ms: sqlNullableNumber,
  p95Ms: sqlNullableNumber,
});

const signupRow = z.object({ current: sqlNumber, previous: sqlNumber });

export type KpiPeriod = {
  summaries: number;
  successRate: number | null;
  activeUsers: number;
  newSignups: number;
  spendMicros: number;
  costPerSummaryMicros: number | null;
  p50Ms: number | null;
  p95Ms: number | null;
};

/**
 * SOURCE OF TRUTH KEYWORDS: getKpis, KpiPeriod, KPI cards, success rate, active users, signups, spend, cost per summary, latency percentiles
 * WHAT:  Headline numbers for the current window and the previous one of equal length.
 * WHY:   One scan over [previousFrom, to) grouped by period yields both sides of every delta, using the
 *        usage_event (at) index; signups come from the user table.
 * WHERE: src/app/admin/page.tsx (KPI grid).
 */
export async function getKpis(window: MetricsWindow): Promise<{ current: KpiPeriod; previous: KpiPeriod }> {
  const [ledger, signups] = await Promise.all([
    queryRows(
      sql`select
            case when at >= ${ts(window.from)} then 'current' else 'previous' end as "period",
            count(*) filter (where op = 'summarize' and status = 'ok') as "summariesOk",
            count(*) filter (where op = 'summarize' and status = 'error') as "summariesFailed",
            count(distinct user_id) as "activeUsers",
            coalesce(sum(cost_micros), 0) as "spendMicros",
            coalesce(sum(cost_micros) filter (where op = 'summarize'), 0) as "summarizeSpendMicros",
            percentile_cont(0.5) within group (order by total_ms) filter (where op = 'summarize' and status = 'ok') as "p50Ms",
            percentile_cont(0.95) within group (order by total_ms) filter (where op = 'summarize' and status = 'ok') as "p95Ms"
          from usage_event
          where at >= ${ts(window.previousFrom)} and at < ${ts(window.to)}
          group by 1`,
      kpiRow,
    ),
    queryRows(
      sql`select
            count(*) filter (where created_at >= (${ts(window.from)} at time zone 'UTC')) as "current",
            count(*) filter (where created_at < (${ts(window.from)} at time zone 'UTC')) as "previous"
          from "user"
          where created_at >= (${ts(window.previousFrom)} at time zone 'UTC') and created_at < (${ts(window.to)} at time zone 'UTC')`,
      signupRow,
    ),
  ]);
  const signup = signups[0] ?? { current: 0, previous: 0 };
  return {
    current: toKpiPeriod(
      ledger.find((row) => row.period === "current"),
      signup.current,
    ),
    previous: toKpiPeriod(
      ledger.find((row) => row.period === "previous"),
      signup.previous,
    ),
  };
}

function toKpiPeriod(row: z.infer<typeof kpiRow> | undefined, newSignups: number): KpiPeriod {
  if (!row) {
    return { summaries: 0, successRate: null, activeUsers: 0, newSignups, spendMicros: 0, costPerSummaryMicros: null, p50Ms: null, p95Ms: null };
  }
  const attempts = row.summariesOk + row.summariesFailed;
  return {
    summaries: row.summariesOk,
    successRate: attempts > 0 ? row.summariesOk / attempts : null,
    activeUsers: row.activeUsers,
    newSignups,
    spendMicros: row.spendMicros,
    costPerSummaryMicros: row.summariesOk > 0 ? row.summarizeSpendMicros / row.summariesOk : null,
    p50Ms: row.p50Ms,
    p95Ms: row.p95Ms,
  };
}

const seriesRow = z.object({
  bucket: sqlDate,
  summaries: sqlNumber,
  errors: sqlNumber,
  spendMicros: sqlNumber,
  activeUsers: sqlNumber,
});

export type ActivityPoint = z.infer<typeof seriesRow>;

/**
 * SOURCE OF TRUTH KEYWORDS: getActivitySeries, time series, generate_series, gap-free buckets, summaries per hour, errors per day
 * WHAT:  Summaries, summarize errors, spend and active users per bucket across the window.
 * WHY:   generate_series supplies every bucket, so quiet hours plot as zero instead of vanishing from
 *        the chart; date_bin gives 1h/6h/1d buckets with one expression.
 * WHERE: Activity chart and KPI sparklines on /admin.
 */
export async function getActivitySeries(window: MetricsWindow): Promise<ActivityPoint[]> {
  return queryRows(
    sql`with buckets as (
          select generate_series(${bucketOf(window, ts(window.from))}, ${ts(window.to)}, ${step(window)}) as bucket
        ), agg as (
          select ${bucketOf(window, AT)} as bucket,
            count(*) filter (where op = 'summarize' and status = 'ok') as summaries,
            count(*) filter (where op = 'summarize' and status = 'error') as errors,
            coalesce(sum(cost_micros), 0) as spend,
            count(distinct user_id) as users
          from usage_event
          where at >= ${bucketOf(window, ts(window.from))} and at < ${ts(window.to)}
          group by 1
        )
        select b.bucket as "bucket", coalesce(a.summaries, 0) as "summaries", coalesce(a.errors, 0) as "errors",
          coalesce(a.spend, 0) as "spendMicros", coalesce(a.users, 0) as "activeUsers"
        from buckets b left join agg a on a.bucket = b.bucket
        order by b.bucket`,
    seriesRow,
  );
}

const spendRow = z.object({ bucket: sqlDate, op: z.enum(usageOp.enumValues), spendMicros: sqlNumber });

export type SpendRow = z.infer<typeof spendRow>;

export type SpendSeries = { buckets: Date[]; byOp: Record<UsageOp, number[]> };

/**
 * SOURCE OF TRUTH KEYWORDS: getSpendByOp, pivotSpendByOp, spend by operation, stacked spend, cost per op, chat embed summarize cost
 * WHAT:  Spend per bucket split by ledger op, then pivoted into one array per op aligned to the
 *        activity buckets.
 * WHY:   Shows which feature drives the OpenAI bill over time; reusing the activity buckets gives both
 *        charts the same x axis, and buckets with no spend stay zero.
 * WHERE: Spend chart on /admin.
 */
export async function getSpendByOp(window: MetricsWindow): Promise<SpendRow[]> {
  return queryRows(
    sql`select ${bucketOf(window, AT)} as "bucket", op as "op", sum(cost_micros) as "spendMicros"
        from usage_event
        where at >= ${bucketOf(window, ts(window.from))} and at < ${ts(window.to)} and cost_micros > 0
        group by 1, 2`,
    spendRow,
  );
}

export function pivotSpendByOp(buckets: Date[], rows: SpendRow[]): SpendSeries {
  const zeros = () => buckets.map(() => 0);
  const byOp: Record<UsageOp, number[]> = {
    summarize: zeros(),
    chat: zeros(),
    embed: zeros(),
    api_request: zeros(),
    webhook_delivery: zeros(),
    import_item: zeros(),
  };
  const position = new Map(buckets.map((bucket, index) => [bucket.getTime(), index]));
  for (const row of rows) {
    const index = position.get(row.bucket.getTime());
    if (index !== undefined) byOp[row.op][index] = row.spendMicros;
  }
  return { buckets, byOp };
}

export const LATENCY_STAGES = ["fetch", "extract", "llm", "total"] as const;

export type LatencyStage = (typeof LATENCY_STAGES)[number];

const latencyRow = z.object({
  fetchP50: sqlNullableNumber,
  fetchP95: sqlNullableNumber,
  extractP50: sqlNullableNumber,
  extractP95: sqlNullableNumber,
  llmP50: sqlNullableNumber,
  llmP95: sqlNullableNumber,
  totalP50: sqlNullableNumber,
  totalP95: sqlNullableNumber,
});

export type StageLatency = { stage: LatencyStage; p50: number | null; p95: number | null };

/**
 * SOURCE OF TRUTH KEYWORDS: getStageLatency, latency per stage, fetch extract llm total, p50 p95, percentile_cont
 * WHAT:  Median and 95th percentile of each summarize stage for successful summaries in the window.
 * WHY:   Tells whether slowness comes from fetching the page, parsing it or the model.
 * WHERE: Latency panel on /admin.
 */
export async function getStageLatency(window: MetricsWindow): Promise<StageLatency[]> {
  const [row] = await queryRows(
    sql`select
          percentile_cont(0.5) within group (order by fetch_ms) as "fetchP50",
          percentile_cont(0.95) within group (order by fetch_ms) as "fetchP95",
          percentile_cont(0.5) within group (order by extract_ms) as "extractP50",
          percentile_cont(0.95) within group (order by extract_ms) as "extractP95",
          percentile_cont(0.5) within group (order by llm_ms) as "llmP50",
          percentile_cont(0.95) within group (order by llm_ms) as "llmP95",
          percentile_cont(0.5) within group (order by total_ms) as "totalP50",
          percentile_cont(0.95) within group (order by total_ms) as "totalP95"
        from usage_event
        where op = 'summarize' and status = 'ok' and ${inWindow(window)}`,
    latencyRow,
  );
  return [
    { stage: "fetch", p50: row?.fetchP50 ?? null, p95: row?.fetchP95 ?? null },
    { stage: "extract", p50: row?.extractP50 ?? null, p95: row?.extractP95 ?? null },
    { stage: "llm", p50: row?.llmP50 ?? null, p95: row?.llmP95 ?? null },
    { stage: "total", p50: row?.totalP50 ?? null, p95: row?.totalP95 ?? null },
  ];
}

const failureRow = z.object({ code: z.string(), count: sqlNumber });

export type FailureReason = z.infer<typeof failureRow>;

/**
 * SOURCE OF TRUTH KEYWORDS: getFailureReasons, error_code breakdown, failure reasons, top errors
 * WHAT:  The most common error codes across every ledger op in the window.
 * WHERE: Failure reasons panel on /admin.
 */
export async function getFailureReasons(window: MetricsWindow): Promise<FailureReason[]> {
  return queryRows(
    sql`select coalesce(error_code, 'unknown') as "code", count(*) as "count"
        from usage_event
        where status = 'error' and ${inWindow(window)}
        group by 1 order by 2 desc limit ${TOP_FAILURE_CODES}`,
    failureRow,
  );
}

const domainRow = z.object({
  domain: z.string(),
  requests: sqlNumber,
  failures: sqlNumber,
  p50Ms: sqlNullableNumber,
  p95Ms: sqlNullableNumber,
});

export type DomainHealth = z.infer<typeof domainRow> & { failureRate: number };

/**
 * SOURCE OF TRUTH KEYWORDS: getDomainHealth, slowest domains, failing domains, per-site latency, publisher errors
 * WHAT:  Per-domain summarize volume, failures and latency, as two ranked lists: failing and slowest.
 * WHY:   Some publishers block fetching or serve huge pages; this shows which ones to special-case.
 *        One grouped query feeds both lists.
 * WHERE: Domains panel on /admin.
 */
export async function getDomainHealth(window: MetricsWindow): Promise<{ failing: DomainHealth[]; slowest: DomainHealth[] }> {
  const rows = await queryRows(
    sql`select domain as "domain", count(*) as "requests",
          count(*) filter (where status = 'error') as "failures",
          percentile_cont(0.5) within group (order by total_ms) filter (where status = 'ok') as "p50Ms",
          percentile_cont(0.95) within group (order by total_ms) filter (where status = 'ok') as "p95Ms"
        from usage_event
        where op = 'summarize' and status in ('ok', 'error') and domain is not null and ${inWindow(window)}
        group by domain
        having count(*) >= ${MIN_DOMAIN_REQUESTS}
        order by count(*) desc
        limit ${DOMAIN_CANDIDATES}`,
    domainRow,
  );
  const withRate = rows.map((row) => ({ ...row, failureRate: row.requests > 0 ? row.failures / row.requests : 0 }));
  return {
    failing: withRate
      .filter((row) => row.failures > 0)
      .sort((a, b) => b.failures - a.failures || b.failureRate - a.failureRate)
      .slice(0, TOP_DOMAINS),
    slowest: withRate
      .filter((row) => row.p95Ms !== null)
      .sort((a, b) => (b.p95Ms ?? 0) - (a.p95Ms ?? 0))
      .slice(0, TOP_DOMAINS),
  };
}

const channelRow = z.object({ channel: z.enum(usageChannel.enumValues), count: sqlNumber });

export type ChannelShare = { channel: UsageChannel; count: number };

/**
 * SOURCE OF TRUTH KEYWORDS: getChannelMix, channel mix, web api extension import, summaries by source
 * WHAT:  Successful summaries per channel in the window.
 * WHERE: Channel donut on /admin.
 */
export async function getChannelMix(window: MetricsWindow): Promise<ChannelShare[]> {
  return queryRows(
    sql`select channel as "channel", count(*) as "count"
        from usage_event
        where op = 'summarize' and status = 'ok' and ${inWindow(window)}
        group by 1 order by 2 desc`,
    channelRow,
  );
}

const apiKeyRow = z.object({
  apiKeyId: z.string(),
  name: z.string().nullable(),
  start: z.string().nullable(),
  ownerEmail: z.string().nullable(),
  requests: sqlNumber,
  errors: sqlNumber,
  lastAt: sqlDate,
});

const apiTotalRow = z.object({ requests: sqlNumber, errors: sqlNumber, keys: sqlNumber });

export type ApiKeyUsage = z.infer<typeof apiKeyRow>;

export type ApiUsage = { totals: z.infer<typeof apiTotalRow>; topKeys: ApiKeyUsage[] };

/**
 * SOURCE OF TRUTH KEYWORDS: getApiUsage, API usage per key, top keys, request counts, API error rate
 * WHAT:  Public API request totals and the busiest keys with their owner, error count and last use.
 * WHY:   Reads op = api_request rows only, so it works whether or not the webhook/API feature tables exist.
 *        The key name and owner come from Better Auth's apikey table; a deleted key shows its id.
 * WHERE: API usage panel on /admin.
 */
export async function getApiUsage(window: MetricsWindow): Promise<ApiUsage> {
  const [totals, topKeys] = await Promise.all([
    queryRows(
      sql`select count(*) as "requests", count(*) filter (where status = 'error') as "errors",
            count(distinct api_key_id) as "keys"
          from usage_event where op = 'api_request' and ${inWindow(window)}`,
      apiTotalRow,
    ),
    queryRows(
      sql`select e.api_key_id as "apiKeyId", k.name as "name", k.start as "start", u.email as "ownerEmail",
            count(*) as "requests", count(*) filter (where e.status = 'error') as "errors", max(e.at) as "lastAt"
          from usage_event e
          left join apikey k on k.id = e.api_key_id
          left join "user" u on u.id = k.reference_id
          where e.op = 'api_request' and e.api_key_id is not null
            and e.at >= ${ts(window.from)} and e.at < ${ts(window.to)}
          group by 1, 2, 3, 4
          order by 5 desc
          limit ${TOP_API_KEYS}`,
      apiKeyRow,
    ),
  ]);
  return { totals: totals[0] ?? { requests: 0, errors: 0, keys: 0 }, topKeys };
}

const webhookRow = z.object({ delivered: sqlNumber, failed: sqlNumber, topError: z.string().nullable() });

export type WebhookHealth = z.infer<typeof webhookRow> & { successRate: number | null };

/**
 * SOURCE OF TRUTH KEYWORDS: getWebhookHealth, webhook delivery success rate, failed deliveries, webhook errors
 * WHAT:  Delivered vs failed webhook attempts in the window and the most common failure code.
 * WHERE: Webhooks panel on /admin.
 */
export async function getWebhookHealth(window: MetricsWindow): Promise<WebhookHealth> {
  const [row] = await queryRows(
    sql`select count(*) filter (where status = 'ok') as "delivered",
          count(*) filter (where status = 'error') as "failed",
          mode() within group (order by error_code) filter (where status = 'error') as "topError"
        from usage_event where op = 'webhook_delivery' and ${inWindow(window)}`,
    webhookRow,
  );
  const health = row ?? { delivered: 0, failed: 0, topError: null };
  const attempts = health.delivered + health.failed;
  return { ...health, successRate: attempts > 0 ? health.delivered / attempts : null };
}

const jobKindRow = z.object({
  kind: z.string(),
  queued: sqlNumber,
  running: sqlNumber,
  failed: sqlNumber,
  doneInWindow: sqlNumber,
  oldestReadyAt: sqlNullableDate,
});

const jobFailureRow = z.object({
  id: z.string(),
  kind: z.string(),
  status: z.string(),
  attempts: sqlNumber,
  maxAttempts: sqlNumber,
  lastError: z.string(),
  at: sqlDate,
});

export type JobKindHealth = z.infer<typeof jobKindRow>;

export type JobFailure = z.infer<typeof jobFailureRow>;

export type QueueHealth = { kinds: JobKindHealth[]; oldestReadyAt: Date | null; recentFailures: JobFailure[] };

/**
 * SOURCE OF TRUTH KEYWORDS: getQueueHealth, job queue health, queue depth, oldest queued job, failed jobs, last_error, retries
 * WHAT:  Live queue depth per job kind (queued, running, failed), jobs finished in the window, the age of
 *        the oldest job that is ready but not picked up, and the latest jobs that recorded an error.
 * WHY:   A growing oldest-ready age means the worker cron stopped; failures show what to fix.
 * WHERE: Queue panel on /admin.
 */
export async function getQueueHealth(window: MetricsWindow): Promise<QueueHealth> {
  const [kinds, recentFailures] = await Promise.all([
    queryRows(
      sql`select kind as "kind",
            count(*) filter (where status = 'queued') as "queued",
            count(*) filter (where status = 'running') as "running",
            count(*) filter (where status = 'failed') as "failed",
            count(*) filter (where status = 'done' and finished_at >= ${ts(window.from)}) as "doneInWindow",
            min(run_at) filter (where status = 'queued' and run_at <= now()) as "oldestReadyAt"
          from job
          group by kind
          order by kind`,
      jobKindRow,
    ),
    queryRows(
      sql`select id::text as "id", kind as "kind", status::text as "status", attempts as "attempts",
            max_attempts as "maxAttempts", last_error as "lastError", coalesce(finished_at, run_at) as "at"
          from job
          where last_error is not null and status in ('failed', 'queued', 'running')
          order by coalesce(finished_at, run_at) desc
          limit ${RECENT_JOB_FAILURES}`,
      jobFailureRow,
    ),
  ]);
  const readyTimes = kinds.flatMap((kind) => (kind.oldestReadyAt ? [kind.oldestReadyAt.getTime()] : []));
  return {
    kinds,
    oldestReadyAt: readyTimes.length > 0 ? new Date(Math.min(...readyTimes)) : null,
    recentFailures,
  };
}

/**
 * SOURCE OF TRUTH KEYWORDS: getDashboard, admin dashboard data, AdminDashboard, observability overview
 * WHAT:  Every panel of /admin for one range, fetched in parallel.
 * WHY:   The page renders from one typed object; nothing is cached because admins watch it live.
 * WHERE: src/app/admin/page.tsx.
 */
export async function getDashboard(range: AdminRange) {
  const window = metricsWindow(range);
  const [activity, spendRows, kpis, latency, failures, domains, channels, api, webhooks, queue] = await Promise.all([
    getActivitySeries(window),
    getSpendByOp(window),
    getKpis(window),
    getStageLatency(window),
    getFailureReasons(window),
    getDomainHealth(window),
    getChannelMix(window),
    getApiUsage(window),
    getWebhookHealth(window),
    getQueueHealth(window),
  ]);
  const spend = pivotSpendByOp(
    activity.map((point) => point.bucket),
    spendRows,
  );
  return { window, kpis, activity, spend, latency, failures, domains, channels, api, webhooks, queue };
}

export type AdminDashboard = Awaited<ReturnType<typeof getDashboard>>;
