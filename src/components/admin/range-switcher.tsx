import Link from "next/link";
import { ADMIN_RANGES, type AdminRange } from "@/lib/admin-range";
import { cn } from "@/lib/cn";

/**
 * SOURCE OF TRUTH KEYWORDS: RangeSwitcher, time range picker, 24h 7d 30d, segmented control, ?range=
 * WHAT:  A segmented control of links that set ?range= on /admin.
 * WHY:   Links (not client state) keep the range in the URL, so it is shareable, works without JS and the
 *        server renders the right data straight away.
 * WHERE: src/app/admin/page.tsx.
 */
export function RangeSwitcher({ current }: { current: AdminRange }) {
  return (
    <nav aria-label="Time range">
      <ul className="flex items-center gap-1 rounded-full border border-border bg-surface/70 p-1">
        {ADMIN_RANGES.map((range) => (
          <li key={range}>
            <Link
              href={{ pathname: "/admin", query: { range } }}
              aria-current={range === current ? "true" : undefined}
              scroll={false}
              className={cn(
                "block rounded-full px-3.5 py-1.5 text-sm font-medium tabular-nums transition-colors",
                range === current ? "bg-surface-raised text-foreground ring-1 ring-border-strong" : "text-muted hover:text-foreground",
              )}
            >
              {range}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
