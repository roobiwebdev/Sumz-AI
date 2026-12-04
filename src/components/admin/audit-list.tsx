import { Ban, Bot, ShieldCheck, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { AdminAuditAction } from "@/db/schema";
import { formatDateTime } from "@/lib/metric-format";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import type { AuditEntry } from "@/server/admin/audit";
import { PanelEmpty } from "./panel";

const ACTION_DISPLAY: Record<AdminAuditAction, { label: string; icon: LucideIcon; chip: string; tone: "danger" | "success" | "neutral" }> = {
  "user.ban": { label: "Banned", icon: Ban, chip: "border-danger/30 bg-danger/10 text-danger", tone: "danger" },
  "user.unban": { label: "Unbanned", icon: ShieldCheck, chip: "border-success/30 bg-success/10 text-success", tone: "success" },
  "maintenance.daily": { label: "Daily maintenance", icon: Bot, chip: "border-border-strong bg-surface-raised text-muted", tone: "neutral" },
};

/**
 * SOURCE OF TRUTH KEYWORDS: AuditList, audit log timeline, admin actions list, ban history list, system actor
 * WHAT:  A vertical timeline of admin_audit entries: icon chip, action badge, actor (or "System"), target,
 *        reason and details.
 * WHY:   The audit page and the user detail page show history the same way.
 * WHERE: /admin/audit, /admin/users/[id].
 */
export function AuditList({ entries, emptyText }: { entries: AuditEntry[]; emptyText: string }) {
  if (entries.length === 0) return <PanelEmpty>{emptyText}</PanelEmpty>;
  return (
    <ol className="relative">
      {entries.map((entry, index) => {
        const display = ACTION_DISPLAY[entry.action];
        return (
          <li key={entry.id} className="relative flex gap-4 pb-6 last:pb-0">
            {index < entries.length - 1 ? <span className="absolute top-10 bottom-0 left-[18px] w-px bg-border" aria-hidden /> : null}
            <span className={cn("relative z-10 inline-flex size-9 shrink-0 items-center justify-center rounded-xl border", display.chip)} aria-hidden>
              <display.icon className="size-4" />
            </span>
            <div className="min-w-0 flex-1 rounded-2xl border border-border bg-foreground/[0.025] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge tone={display.tone}>{display.label}</Badge>
                <time dateTime={entry.at.toISOString()} className="text-xs text-muted tabular-nums">
                  {formatDateTime(entry.at)}
                </time>
              </div>
              <p className="mt-2 text-sm break-words text-muted">
                <span className="font-medium text-foreground">{entry.actorId ? (entry.actorEmail ?? "Deleted admin") : "System"}</span>
                {entry.targetUserId ? (
                  <>
                    {" → "}
                    <Link href={`/admin/users/${entry.targetUserId}`} className="text-foreground underline-offset-4 hover:text-brand hover:underline">
                      {entry.targetEmail ?? "Deleted user"}
                    </Link>
                  </>
                ) : null}
              </p>
              {entry.reason ? <p className="mt-2 border-l-2 border-border-strong pl-3 text-sm break-words">{entry.reason}</p> : null}
              {entry.meta ? <MetaList meta={entry.meta} /> : null}
            </div>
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
    <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      {items.map(([key, value]) => (
        <div key={key} className="flex gap-1">
          <dt>{key}:</dt>
          <dd className="font-mono text-muted">{value === null ? "—" : String(value)}</dd>
        </div>
      ))}
    </dl>
  );
}
