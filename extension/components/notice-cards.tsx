import { CircleAlert, Gauge } from "lucide-react";
import type { ExtensionUsage } from "../lib/contract";
import { Badge, Button, Card, IconChip } from "./ui";

/**
 * SOURCE OF TRUTH KEYWORDS: ErrorCard, QuotaCard, error state, quota reached, daily limit, retry
 * WHAT:  The two "can't continue" views: a recoverable error with Try again, and the daily limit notice.
 * WHERE: extension/components/panel.tsx.
 */
export function ErrorCard({ title, message, onRetry, onBack }: { title: string; message: string; onRetry: () => void; onBack: () => void }) {
  return (
    <Card role="alert" className="border-danger/35">
      <div className="flex items-start gap-3">
        <IconChip className="bg-danger/12 text-danger">
          <CircleAlert className="size-4" aria-hidden />
        </IconChip>
        <div className="min-w-0 pt-0.5">
          <h2 className="font-display text-base leading-snug font-bold tracking-tight">{title}</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">{message}</p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button variant="outline" onClick={onBack}>
          Back
        </Button>
        <Button onClick={onRetry}>Try again</Button>
      </div>
    </Card>
  );
}

export function QuotaCard({ message, usage, onBack }: { message: string; usage: ExtensionUsage | null; onBack: () => void }) {
  return (
    <Card tone="glow" role="status">
      <div className="flex items-start gap-3">
        <IconChip className="bg-brand/12 text-brand">
          <Gauge className="size-4" aria-hidden />
        </IconChip>
        <div className="min-w-0 pt-0.5">
          <Badge tone="brand">Daily limit</Badge>
          <h2 className="mt-1.5 font-display text-base leading-snug font-bold tracking-tight">{usage ? `All ${usage.limit} summaries used today` : "Daily limit reached"}</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">{message}</p>
        </div>
      </div>
      <Button variant="outline" className="mt-4 w-full" onClick={onBack}>
        Back
      </Button>
    </Card>
  );
}
