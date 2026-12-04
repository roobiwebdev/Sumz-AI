import type { Route } from "next";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/cn";

const PAGE_WINDOW = 2;

type PageTarget = { pathname: Route; query: Record<string, string> };

/**
 * SOURCE OF TRUTH KEYWORDS: Pagination, page links, numbered pages, previous next, server-side paging, ?page=
 * WHAT:  "Showing x–y of z", then previous / numbered / next page links that keep the other query params.
 * WHY:   Paging is server-side through the URL, so it works without JS and is linkable.
 * WHERE: /admin/users, /admin/audit.
 */
export function Pagination({
  pathname,
  page,
  pageSize,
  total,
  query,
}: {
  pathname: Route;
  page: number;
  pageSize: number;
  total: number;
  query: Record<string, string>;
}) {
  if (total === 0) return null;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const target = { pathname, query };
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(total, page * pageSize);
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <p className="text-muted tabular-nums">
        Showing <span className="text-foreground">{first}</span>–<span className="text-foreground">{last}</span> of{" "}
        <span className="text-foreground">{total}</span>
      </p>
      {pageCount > 1 ? (
        <ul className="flex items-center gap-1">
          <li>
            <PageLink target={target} page={page - 1} disabled={page <= 1} label="Previous page">
              <ChevronLeft className="size-4" aria-hidden />
            </PageLink>
          </li>
          {visiblePages(page, pageCount).map((number) => (
            <li key={number}>
              <PageLink target={target} page={number} current={number === page} label={`Page ${number}`}>
                {number}
              </PageLink>
            </li>
          ))}
          <li>
            <PageLink target={target} page={page + 1} disabled={page >= pageCount} label="Next page">
              <ChevronRight className="size-4" aria-hidden />
            </PageLink>
          </li>
        </ul>
      ) : null}
    </nav>
  );
}

function visiblePages(page: number, pageCount: number): number[] {
  const start = Math.max(1, Math.min(page - PAGE_WINDOW, pageCount - 2 * PAGE_WINDOW));
  const end = Math.min(pageCount, start + 2 * PAGE_WINDOW);
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}

function PageLink({
  target,
  page,
  label,
  disabled = false,
  current = false,
  children,
}: {
  target: PageTarget;
  page: number;
  label: string;
  disabled?: boolean;
  current?: boolean;
  children: React.ReactNode;
}) {
  const style = "inline-flex size-9 items-center justify-center rounded-xl border font-medium tabular-nums transition-colors";
  if (disabled) {
    return (
      <span aria-disabled="true" aria-label={label} className={cn(style, "border-border text-muted opacity-50")}>
        {children}
      </span>
    );
  }
  return (
    <Link
      href={{ pathname: target.pathname, query: { ...target.query, page: String(page) } }}
      aria-label={label}
      aria-current={current ? "page" : undefined}
      className={cn(
        style,
        current ? "border-foreground bg-foreground text-background" : "border-border bg-surface text-muted hover:border-border-strong hover:text-foreground",
      )}
    >
      {children}
    </Link>
  );
}
