import { Link2, Search, Share2 } from "lucide-react";

const ROWS = [
  { title: "The quiet comeback of night trains", host: "longreads.example", when: "Today", shared: true },
  { title: "Why sleep shapes what you remember", host: "science.example", when: "Yesterday", shared: false },
  { title: "Cómo las ciudades plantan bosques en sus azoteas", host: "ciudades.example", when: "Mon", shared: false },
  { title: "Postgres at scale: ten years of lessons", host: "engineering.example", when: "Last week", shared: false },
] as const;

/**
 * SOURCE OF TRUTH KEYWORDS: LibraryPreview, library mock, saved summaries, search library, history rows
 * WHAT:  A static drawing of the library: a search field and a few saved summaries with their hosts.
 * WHERE: src/components/landing/sections/why-sumz.tsx.
 */
export function LibraryPreview() {
  return (
    <div className="h-80 p-5" aria-hidden>
      <div className="flex h-10 items-center gap-2 rounded-xl border border-border bg-surface-raised px-3 text-sm text-subtle">
        <Search className="size-4" />
        trains
      </div>
      <ul className="mt-3 space-y-1.5">
        {ROWS.map((row, index) => (
          <li
            key={row.title}
            className={
              index === 0
                ? "flex items-center gap-3 rounded-xl border border-brand/30 bg-brand/5 px-3 py-2.5"
                : "flex items-center gap-3 rounded-xl border border-border px-3 py-2.5 opacity-70"
            }
          >
            <Link2 className="size-3.5 shrink-0 text-brand" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm">{row.title}</span>
              <span className="block text-xs text-subtle">
                {row.host} · {row.when}
              </span>
            </span>
            {row.shared ? <Share2 className="size-3.5 shrink-0 text-subtle" /> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
