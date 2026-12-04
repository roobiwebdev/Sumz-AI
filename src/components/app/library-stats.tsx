import { BookOpenText, Gauge, Hourglass } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard, type StatDelta } from "@/components/ui/stat-card";
import { Card } from "@/components/ui/card";
import { formatMetric } from "@/lib/metric-format";
import { getLibraryStats, READING_WORDS_PER_MINUTE, type LibraryStats } from "@/server/library-stats";

const MINUTES_PER_HOUR = 60;
const deltaFormat = new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 1, signDisplay: "always" });

/**
 * SOURCE OF TRUTH KEYWORDS: LibraryStatsRow, library KPIs, stat cards, reading time saved, summaries today, weekly delta
 * WHAT:  The three KPI cards at the top of the library: summaries (7-day delta), reading time saved and
 *        today's summaries against the daily limit.
 * WHY:   Streams in behind a skeleton so the composer is usable before the aggregate query returns.
 * WHERE: src/app/app/page.tsx inside <Suspense fallback={<LibraryStatsSkeleton />}>.
 */
export async function LibraryStatsRow({ userId, usage }: { userId: string; usage: { used: number; limit: number } }) {
  const stats = await loadStats(userId);
  if (!stats) return null;
  const remaining = Math.max(0, usage.limit - usage.used);
  return (
    <StatsStrip>
      <StatCard
        tone="glow"
        icon={BookOpenText}
        label="Summaries"
        value={formatMetric(stats.total, "count")}
        delta={weeklyDelta(stats.lastWeek, stats.previousWeek)}
        caption={`${stats.lastWeek} in the last 7 days`}
      />
      <StatCard
        icon={Hourglass}
        label="Reading time saved"
        value={formatHours(stats.hoursSaved)}
        delta={weeklyDelta(stats.hoursSavedLastWeek, stats.hoursSavedPreviousWeek)}
        caption={`Estimated at ${READING_WORDS_PER_MINUTE} words per minute`}
      />
      <StatCard
        icon={Gauge}
        label="Summaries today"
        value={`${usage.used} / ${usage.limit}`}
        caption={`${remaining} left · resets at midnight UTC`}
      />
    </StatsStrip>
  );
}

/** Phones swipe through the cards instead of stacking three tall tiles; wider screens show a 3-column grid. */
function StatsStrip({ children, hidden }: { children: React.ReactNode[]; hidden?: boolean }) {
  return (
    <div
      aria-hidden={hidden}
      className="scrollbar-brand -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0"
    >
      {children.map((child, index) => (
        <div key={index} className="w-[78%] shrink-0 snap-start sm:w-auto [&>*]:h-full">
          {child}
        </div>
      ))}
    </div>
  );
}

async function loadStats(userId: string): Promise<LibraryStats | null> {
  try {
    return await getLibraryStats(userId);
  } catch (error) {
    console.error("[library stats]", error);
    return null;
  }
}

function weeklyDelta(current: number, previous: number): StatDelta | undefined {
  if (previous <= 0) return undefined;
  const change = (current - previous) / previous;
  return { value: deltaFormat.format(change), direction: change >= 0 ? "up" : "down", good: change >= 0 };
}

function formatHours(hours: number): string {
  if (hours < 1) return `${Math.round(hours * MINUTES_PER_HOUR)}m`;
  return `${hours.toFixed(1)}h`;
}

/**
 * SOURCE OF TRUTH KEYWORDS: LibraryStatsSkeleton, stat card loading, KPI placeholder
 * WHAT:  Three card-shaped placeholders with the same size as LibraryStatsRow.
 * WHERE: src/app/app/page.tsx (Suspense fallback).
 */
export function LibraryStatsSkeleton() {
  return (
    <StatsStrip hidden>
      {["summaries", "time", "today"].map((key) => (
        <Card key={key} className="flex flex-col p-5">
          <Skeleton className="size-10" />
          <Skeleton className="mt-8 h-4 w-28" />
          <Skeleton className="mt-2 h-9 w-24" />
          <Skeleton className="mt-3 h-3 w-36" />
        </Card>
      ))}
    </StatsStrip>
  );
}
