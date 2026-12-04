import { CircleAlert, Gauge } from "lucide-react";
import type { ExtensionUsage } from "../lib/contract";
import { Button, Card } from "./ui";

/**
 * SOURCE OF TRUTH KEYWORDS: ErrorCard, QuotaCard, error state, quota reached, daily limit, retry
 * WHAT:  The two "can't continue" views: a recoverable error with Try again, and the daily limit notice.
 * WHERE: extension/components/panel.tsx.
 */
export function ErrorCard({ title, message, onRetry, onBack }: { title: string; message: string; onRetry: () => void; onBack: () => void }) {
  return (
    <Card role="alert" className="border-danger/30">
      <div className="flex items-start gap-3">
        <span className="rounded-xl bg-danger/10 p-2 text-danger">
          <CircleAlert className="size-4" aria-hidden />
        </span>
        <div>
          <h2 className="text-sm font-semibold">{title}</h2>
          <p className="mt-1 text-sm text-muted">{message}</p>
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
    <Card className="border-brand/30 bg-brand/5">
      <div className="flex items-start gap-3">
        <span className="rounded-xl bg-brand/15 p-2 text-brand">
          <Gauge className="size-4" aria-hidden />
        </span>
        <div>
          <h2 className="text-sm font-semibold">{usage ? `All ${usage.limit} summaries used today` : "Daily limit reached"}</h2>
          <p className="mt-1 text-sm text-muted">{message}</p>
        </div>
      </div>
      <Button variant="outline" className="mt-4 w-full" onClick={onBack}>
        Back
      </Button>
    </Card>
  );
}
