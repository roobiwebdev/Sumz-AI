"use client";

import { RefreshCw, ScrollText } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { IconButton } from "@/components/ui/icon-button";
import type { DeliveryView } from "@/server/webhooks/endpoints";
import { DeliveryRow, endpointLabel } from "./delivery-row";
import { DevSection, FilterSelect } from "./primitives";

const POLL_MS = 4000;
const ALL = "all";

/**
 * SOURCE OF TRUTH KEYWORDS: DeliveryLog, webhook delivery log, delivery list, endpoint filter, polling, refresh deliveries
 * WHAT:  The latest 50 webhook deliveries, filterable by endpoint, refreshing every few seconds while one is
 *        still pending. Each row expands into a payload viewer with a Resend button (DeliveryRow).
 * WHERE: /app/developers.
 */
export function DeliveryLog({ deliveries, endpoints }: { deliveries: DeliveryView[]; endpoints: { id: string; url: string }[] }) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [endpointFilter, setEndpointFilter] = useState(ALL);
  const visible = deliveries.filter((delivery) => endpointFilter === ALL || delivery.endpointId === endpointFilter);
  const inFlight = deliveries.some((delivery) => delivery.status === "pending");

  useEffect(() => {
    if (!inFlight) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") startRefresh(() => router.refresh());
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [inFlight, router]);

  return (
    <DevSection
      id="deliveries"
      title="Delivery log"
      description="The last 50 webhook deliveries. Failed deliveries retry automatically for about three days."
      action={
        <>
          <FilterSelect
            label="Filter by endpoint"
            value={endpointFilter}
            onChange={setEndpointFilter}
            options={[{ value: ALL, label: "All endpoints" }, ...endpoints.map((endpoint) => ({ value: endpoint.id, label: endpointLabel(endpoint.url) }))]}
          />
          <IconButton label="Refresh delivery log" onClick={() => startRefresh(() => router.refresh())} className="rounded-xl">
            <RefreshCw className={refreshing ? "size-4 animate-spin" : "size-4"} aria-hidden />
          </IconButton>
        </>
      }
    >
      {visible.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-border-strong px-6 py-10 text-center">
          <ScrollText className="size-5 text-subtle" aria-hidden />
          <p className="mt-2 text-sm text-muted">No deliveries yet. Use “Send test event” on an endpoint to try it out.</p>
        </div>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border">
          {visible.map((delivery) => (
            <DeliveryRow key={delivery.id} delivery={delivery} />
          ))}
        </ul>
      )}
    </DevSection>
  );
}
