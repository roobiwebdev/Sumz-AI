"use client";

import { ChevronRight, RefreshCw, RotateCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, useTransition } from "react";
import { resendDeliveryAction } from "@/app/app/developers/actions";
import { Button } from "@/components/ui/button";
import type { WebhookDeliveryStatus } from "@/db/schema";
import type { DeliveryView } from "@/server/webhooks/endpoints";
import { Chip, Notice, Panel, When } from "./primitives";
import { useAction } from "./use-action";

const POLL_MS = 4000;
const ALL = "all";

const STATUS: Record<WebhookDeliveryStatus, { tone: "success" | "danger" | "warning" | "neutral"; label: string }> = {
  succeeded: { tone: "success", label: "Succeeded" },
  failed: { tone: "danger", label: "Failed" },
  retrying: { tone: "warning", label: "Retrying" },
  pending: { tone: "neutral", label: "Pending" },
};

/**
 * SOURCE OF TRUTH KEYWORDS: DeliveryLog, webhook delivery log, attempts, response code, payload viewer, resend delivery, polling
 * WHAT:  The latest 50 deliveries with status, attempts, response code and timing; each expands to show the
 *        payload, the receiver's response and a Resend button. Polls while a delivery is still pending.
 * WHERE: /app/developers.
 */
export function DeliveryLog({ deliveries, endpoints }: { deliveries: DeliveryView[]; endpoints: { id: string; url: string }[] }) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [endpointFilter, setEndpointFilter] = useState(ALL);
  const selectId = useId();
  const visible = deliveries.filter((d) => endpointFilter === ALL || d.endpointId === endpointFilter);
  const inFlight = deliveries.some((d) => d.status === "pending");

  useEffect(() => {
    if (!inFlight) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") startRefresh(() => router.refresh());
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [inFlight, router]);

  return (
    <Panel
      id="deliveries"
      title="Delivery log"
      description="The last 50 webhook deliveries. Failed deliveries retry automatically for about three days."
      action={
        <div className="flex items-center gap-2">
          <label htmlFor={selectId} className="sr-only">
            Filter by endpoint
          </label>
          <select
            id={selectId}
            value={endpointFilter}
            onChange={(e) => setEndpointFilter(e.target.value)}
            className="h-9 max-w-[180px] rounded-full border border-border bg-surface-raised px-3 text-sm text-foreground focus:border-brand/70 focus:outline-none"
          >
            <option value={ALL}>All endpoints</option>
            {endpoints.map((e) => (
              <option key={e.id} value={e.id}>
                {hostOf(e.url)}
              </option>
            ))}
          </select>
          <button
            type="button"
            aria-label="Refresh delivery log"
            onClick={() => startRefresh(() => router.refresh())}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border-strong bg-surface/60 text-foreground transition-colors hover:bg-surface-raised"
          >
            <RefreshCw className={refreshing ? "size-4 animate-spin" : "size-4"} aria-hidden />
          </button>
        </div>
      }
    >
      {visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border-strong px-6 py-10 text-center text-sm text-muted">
          No deliveries yet. Use “Send test” on an endpoint to try it out.
        </p>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border">
          {visible.map((delivery) => (
            <DeliveryRow key={delivery.id} delivery={delivery} />
          ))}
        </ul>
      )}
    </Panel>
  );
}

function DeliveryRow({ delivery }: { delivery: DeliveryView }) {
  const { pending, notice, run } = useAction();
  const status = STATUS[delivery.status];
  return (
    <li className="bg-background/40">
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-surface-raised/60 [&::-webkit-details-marker]:hidden">
          <ChevronRight className="size-4 shrink-0 text-subtle transition-transform group-open:rotate-90" aria-hidden />
          <div className="grid min-w-0 flex-1 grid-cols-1 gap-1 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-4">
            <div className="min-w-0">
              <code className="font-mono text-[13px] text-foreground">{delivery.eventType}</code>
              <p className="truncate text-xs text-subtle">{hostOf(delivery.endpointUrl)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <Chip tone={status.tone}>{status.label}</Chip>
              <span className="font-mono tabular-nums">{delivery.responseStatus ?? "—"}</span>
              <span>
                {delivery.attempts} {delivery.attempts === 1 ? "attempt" : "attempts"}
              </span>
              <span className="text-subtle">
                <When date={delivery.createdAt} />
              </span>
            </div>
          </div>
        </summary>
        <div className="space-y-4 border-t border-border px-4 py-4 text-sm">
          <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <Detail label="Event id" value={<code className="font-mono break-all">{delivery.eventId}</code>} />
            <Detail label="Duration" value={delivery.durationMs === null ? "—" : `${delivery.durationMs} ms`} />
            <Detail label="Last attempt" value={<When date={delivery.updatedAt} />} />
            <Detail label="Next retry" value={delivery.nextAttemptAt && delivery.status === "retrying" ? <When date={delivery.nextAttemptAt} /> : "—"} />
          </dl>
          {delivery.lastError ? <p className="text-xs text-danger">{delivery.lastError}</p> : null}
          <CodeBlock title="Request body" text={JSON.stringify(delivery.payload, null, 2)} />
          <CodeBlock title={`Response${delivery.responseStatus ? ` (${delivery.responseStatus})` : ""}`} text={delivery.responseBody || "(empty)"} />
          <div>
            <Button variant="outline" size="sm" disabled={pending} onClick={() => run(() => resendDeliveryAction(delivery.id), () => "Resend queued.")}>
              <RotateCw className="size-4" aria-hidden /> Resend
            </Button>
            <Notice notice={notice} />
          </div>
        </div>
      </details>
    </li>
  );
}

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-subtle">{label}</dt>
      <dd className="mt-0.5 text-foreground">{value}</dd>
    </div>
  );
}

function CodeBlock({ title, text }: { title: string; text: string }) {
  return (
    <div>
      <p className="mb-1.5 text-xs text-subtle">{title}</p>
      <pre className="scrollbar-brand max-h-64 overflow-auto rounded-xl border border-border bg-background p-3 font-mono text-xs leading-relaxed text-muted">{text}</pre>
    </div>
  );
}

function hostOf(url: string): string {
  try {
    const parsed = new URL(url);
    return `${parsed.host}${parsed.pathname === "/" ? "" : parsed.pathname}`;
  } catch {
    return url;
  }
}
