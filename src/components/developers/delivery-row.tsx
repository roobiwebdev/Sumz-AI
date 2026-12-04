"use client";

import { ChevronDown, RotateCw } from "lucide-react";
import { resendDeliveryAction } from "@/app/app/developers/actions";
import { CodeTabs } from "@/components/docs/code";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { WebhookDeliveryStatus } from "@/db/schema";
import { cn } from "@/lib/cn";
import type { DeliveryView } from "@/server/webhooks/endpoints";
import { Notice, When } from "./primitives";
import { useAction } from "./use-action";

const SUCCESS_STATUS_MIN = 200;
const SUCCESS_STATUS_MAX = 299;

const STATUS: Record<WebhookDeliveryStatus, { tone: "success" | "danger" | "brand" | "neutral"; label: string }> = {
  succeeded: { tone: "success", label: "Succeeded" },
  failed: { tone: "danger", label: "Failed" },
  retrying: { tone: "brand", label: "Retrying" },
  pending: { tone: "neutral", label: "Pending" },
};

/**
 * SOURCE OF TRUTH KEYWORDS: endpointLabel, webhook endpoint label, host and path
 * WHAT:  Host plus path of an endpoint URL ("hooks.example.com/sumz"), or the raw string if it doesn't parse.
 * WHERE: DeliveryRow, DeliveryLog endpoint filter.
 */
export function endpointLabel(url: string): string {
  try {
    const parsed = new URL(url);
    return `${parsed.host}${parsed.pathname === "/" ? "" : parsed.pathname}`;
  } catch {
    return url;
  }
}

/**
 * SOURCE OF TRUTH KEYWORDS: DeliveryRow, webhook delivery row, response code, duration, payload viewer, resend delivery
 * WHAT:  One delivery: status badge, event type, endpoint, response code, duration and time. It expands into the
 *        event id, attempts, next retry, the request body and the receiver's response in code panels, and Resend.
 * WHERE: DeliveryLog.
 */
export function DeliveryRow({ delivery }: { delivery: DeliveryView }) {
  const { pending, notice, run } = useAction();
  const status = STATUS[delivery.status];
  return (
    <li>
      <details className="group">
        <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 py-3.5 transition-colors hover:bg-foreground/[0.03] md:grid-cols-[96px_minmax(0,1fr)_56px_72px_128px_16px] md:gap-x-4 [&::-webkit-details-marker]:hidden">
          <span className="max-md:order-2">
            <Badge tone={status.tone}>{status.label}</Badge>
          </span>
          <span className="min-w-0 max-md:order-1">
            <code className="block truncate font-mono text-[13px] text-foreground">{delivery.eventType}</code>
            <span className="block truncate text-xs text-subtle">{endpointLabel(delivery.endpointUrl)}</span>
          </span>
          <span className="flex flex-wrap items-center gap-x-3 text-xs text-muted max-md:order-3 max-md:col-span-2 md:contents">
            <ResponseCode status={delivery.responseStatus} />
            <span className="font-mono tabular-nums md:text-right">{delivery.durationMs === null ? "—" : `${delivery.durationMs} ms`}</span>
            <span className="text-subtle md:text-right">
              <When date={delivery.createdAt} />
            </span>
          </span>
          <ChevronDown className="hidden size-4 text-subtle transition-transform group-open:rotate-180 md:block" aria-hidden />
        </summary>
        <DeliveryDetails delivery={delivery} />
        <div className="flex flex-wrap items-center gap-3 px-4 pb-4">
          <Button variant="outline" size="sm" disabled={pending} onClick={() => run(() => resendDeliveryAction(delivery.id), () => "Resend queued.")}>
            <RotateCw className="size-4" aria-hidden /> Resend
          </Button>
          <Notice notice={notice} className="mt-0" />
        </div>
      </details>
    </li>
  );
}

function ResponseCode({ status }: { status: number | null }) {
  if (status === null) return <span className="font-mono text-subtle">—</span>;
  const ok = status >= SUCCESS_STATUS_MIN && status <= SUCCESS_STATUS_MAX;
  return <span className={cn("font-mono font-semibold tabular-nums", ok ? "text-success" : "text-danger")}>{status}</span>;
}

function DeliveryDetails({ delivery }: { delivery: DeliveryView }) {
  return (
    <div className="space-y-4 border-t border-border bg-foreground/[0.015] px-4 py-4">
      <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
        <Detail label="Event id" value={<code className="font-mono break-all">{delivery.eventId}</code>} />
        <Detail label="Attempts" value={delivery.attempts.toString()} />
        <Detail label="Last attempt" value={<When date={delivery.updatedAt} />} />
        <Detail label="Next retry" value={delivery.nextAttemptAt && delivery.status === "retrying" ? <When date={delivery.nextAttemptAt} /> : "—"} />
      </dl>
      {delivery.lastError ? <p className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">{delivery.lastError}</p> : null}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <CodeTabs title="Request body" samples={[{ label: "Request body", language: "json", code: JSON.stringify(delivery.payload, null, 2) }]} bodyClassName="max-h-72" />
        <CodeTabs
          title={delivery.responseStatus ? `Response · ${delivery.responseStatus}` : "Response"}
          samples={[{ label: "Response", language: "http", code: delivery.responseBody || "(empty)" }]}
          bodyClassName="max-h-72"
        />
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="font-mono text-[11px] tracking-wider text-subtle uppercase">{label}</dt>
      <dd className="mt-1 text-foreground">{value}</dd>
    </div>
  );
}
