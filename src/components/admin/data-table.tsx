import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type Column<Row> = { key: string; header: string; align?: "left" | "right"; className?: string; cell: (row: Row) => ReactNode };

/**
 * SOURCE OF TRUTH KEYWORDS: DataTable, admin table, Column, responsive table, horizontal scroll table
 * WHAT:  A compact, styled table driven by column definitions; scrolls sideways inside its card on
 *        narrow screens instead of widening the page.
 * WHY:   Domains, API keys, jobs, users and audit tables share one look and one overflow rule.
 * WHERE: src/components/admin/*, src/app/admin/*.
 */
export function DataTable<Row>({
  caption,
  columns,
  rows,
  rowKey,
}: {
  caption: string;
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string;
}) {
  return (
    <div className="relative -mx-5 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
      <table className="w-full min-w-max text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-border">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cn("px-3 pb-3 font-mono text-[11px] font-medium tracking-wider whitespace-nowrap text-muted uppercase first:pl-0 last:pr-0", column.align === "right" ? "text-right" : "text-left")}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)} className="border-b border-border/60 transition-colors last:border-0 hover:bg-foreground/[0.025]">
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={cn(
                    "px-3 py-3 align-middle first:pl-0 last:pr-0",
                    column.align === "right" && "text-right tabular-nums",
                    column.className,
                  )}
                >
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
