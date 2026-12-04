import { Ban, Bot, ShieldCheck, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { AdminAuditAction } from "@/db/schema";
import { formatDateTime } from "@/lib/metric-format";
import { cn } from "@/lib/cn";
import type { AuditEntry } from "@/server/admin/audit";
import { PanelEmpty } from "./panel";

const ACTION_DISPLAY: Record<AdminAuditAction, { label: string; icon: LucideIcon; tone: string }> = {
  "user.ban": { label: "Banned", icon: Ban, tone: "bg-danger/10 text-danger ring-danger/30" },
  "user.unban": { label: "Unbanned", icon: ShieldCheck, tone: "bg-success/10 text-success ring-success/25" },
  "maintenance.daily": { label: "Daily maintenance", icon: Bot, tone: "bg-accent/10 text-accent-soft ring-accent/30" },
};

/**
 * SOURCE OF TRUTH KEYWORDS: AuditList, audit log timeline, admin actions list, ban history list, system actor
 * WHAT:  A timeline of admin_audit entries: action badge, actor (or "System"), target, reason and details.
 * WHY:   The audit page and the user detail page show history the same way.
 * WHERE: /admin/audit, /admin/users/[id].
 */
export function AuditList({ entries, emptyText }: { entries: AuditEntry[]; emptyText: string }) {
  if (entries.length === 0) return <PanelEmpty>{emptyText}</PanelEmpty>;
  return (
    <ol className="space-y-3">
      {entries.map((entry) => {
        const display = ACTION_DISPLAY[entry.action];
        return (
          <li key={entry.id} className="rounded-xl border border-border bg-background/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1", display.tone)}>
                <display.icon className="size-3.5" aria-hidden />
                {display.label}
              </span>
              <time dateTime={entry.at.toISOString()} className="text-xs text-subtle">
                {formatDateTime(entry.at)}
              </time>
            </div>
            <p className="mt-2 text-sm break-words text-muted">
              <span className="text-foreground">{entry.actorId ? (entry.actorEmail ?? "Deleted admin") : "System"}</span>
              {entry.targetUserId ? (
                <>
                  {" → "}
                  <Link href={`/admin/users/${entry.targetUserId}`} className="text-foreground underline-offset-4 hover:text-brand hover:underline">
                    {entry.targetEmail ?? "Deleted user"}
                  </Link>
                </>
              ) : null}
            </p>
            {entry.reason ? <p className="mt-1.5 text-sm break-words">“{entry.reason}”</p> : null}
            {entry.meta ? <MetaList meta={entry.meta} /> : null}
          </li>
        );
      })}
    </ol>
  );
}

function MetaList({ meta }: { meta: NonNullable<AuditEntry["meta"]> }) {
  const items = Object.entries(meta);
  if (items.length === 0) return null;
  return (
    <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-subtle">
      {items.map(([key, value]) => (
        <div key={key} className="flex gap-1">
          <dt>{key}:</dt>
          <dd className="font-mono text-muted">{value === null ? "—" : String(value)}</dd>
        </div>
      ))}
    </dl>
  );
}
