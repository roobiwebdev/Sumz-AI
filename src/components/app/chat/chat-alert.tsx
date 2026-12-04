import { CircleAlert, Clock, Gauge, RotateCcw, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { ChatErrorInfo } from "./chat-error";

type AlertLook = { title: string; icon: LucideIcon; retry: boolean };

const LOOKS: Record<string, AlertLook> = {
  quota_exceeded: { title: "Daily questions used up", icon: Gauge, retry: false },
  rate_limited: { title: "One moment", icon: Clock, retry: true },
};

const DEFAULT_LOOK: AlertLook = { title: "Couldn't answer that", icon: CircleAlert, retry: true };

/**
 * SOURCE OF TRUTH KEYWORDS: ChatAlert, chat error card, quota exceeded, rate limited, try again
 * WHAT:  The card under the conversation when an answer fails: a title by error code, the server's
 *        sentence, and Try again unless retrying can't help (daily quota).
 * WHY:   A quota stop and a network blip need different next steps; both stay in the reading flow.
 * WHERE: src/components/app/chat/chat-view.tsx.
 */
export function ChatAlert({ failure, onRetry }: { failure: ChatErrorInfo; onRetry: () => void }) {
  const look = LOOKS[failure.code] ?? DEFAULT_LOOK;
  const Icon = look.icon;
  const quota = failure.code === "quota_exceeded";
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col gap-3 rounded-2xl border px-4 py-3.5 sm:flex-row sm:items-center",
        quota ? "border-brand/30 bg-brand/8" : "border-danger/30 bg-danger/8",
      )}
    >
      <span className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-xl", quota ? "bg-brand/15 text-brand" : "bg-danger/15 text-danger")}>
        <Icon className="size-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground">{look.title}</p>
        <p className="mt-0.5 text-sm text-muted">{failure.message}</p>
      </div>
      {look.retry ? (
        <Button variant="outline" size="sm" onClick={onRetry} className="shrink-0 self-start sm:self-center">
          <RotateCcw className="size-3.5" aria-hidden />
          Try again
        </Button>
      ) : null}
    </div>
  );
}
