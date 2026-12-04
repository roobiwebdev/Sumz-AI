import Link from "next/link";
import { ADMIN_RANGES, type AdminRange } from "@/lib/admin-range";
import { segmentedItem, segmentedTrack } from "./segmented-styles";

/**
 * SOURCE OF TRUTH KEYWORDS: RangeSwitcher, time range picker, 24h 7d 30d, segmented control, ?range=
 * WHAT:  A segmented control of links that set ?range= on /admin.
 * WHY:   Links (not client state) keep the range in the URL, so it is shareable, works without JS and the
 *        server renders the right data straight away.
 * WHERE: src/app/admin/page.tsx.
 */
export function RangeSwitcher({ current }: { current: AdminRange }) {
  return (
    <nav aria-label="Time range" className={segmentedTrack}>
      {ADMIN_RANGES.map((range) => (
        <Link
          key={range}
          href={{ pathname: "/admin", query: { range } }}
          aria-current={range === current ? "true" : undefined}
          scroll={false}
          className={segmentedItem(range === current)}
        >
          {range}
        </Link>
      ))}
    </nav>
  );
}
