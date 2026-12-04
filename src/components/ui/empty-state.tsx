import type { LucideIcon } from "lucide-react";
import { Card } from "./card";

/**
 * SOURCE OF TRUTH KEYWORDS: EmptyState, empty list, zero state, nothing here yet
 * WHAT:  A centred card with an icon, a title, a short explanation and an optional action.
 * WHY:   Every list (library, chats, imports, keys, webhooks, users) explains itself when empty.
 * WHERE: All app list views.
 */
export function EmptyState({ icon: Icon, title, description, action }: { icon: LucideIcon; title: string; description: string; action?: React.ReactNode }) {
  return (
    <Card className="flex flex-col items-center px-6 py-14 text-center">
      <span className="inline-flex size-12 items-center justify-center rounded-2xl border border-border bg-surface-raised text-brand">
        <Icon className="size-5" aria-hidden />
      </span>
      <h3 className="mt-5 font-display text-lg font-bold">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-muted">{description}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </Card>
  );
}
