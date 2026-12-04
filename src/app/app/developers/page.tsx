import { BookOpen, FileJson } from "lucide-react";
import type { Metadata } from "next";
import { ApiKeysPanel } from "@/components/developers/api-keys-panel";
import { DeliveryLog } from "@/components/developers/delivery-log";
import { UsageChart } from "@/components/developers/usage-chart";
import { WebhooksPanel } from "@/components/developers/webhooks-panel";
import { ButtonLink } from "@/components/ui/button";
import { apiUsageByKey, listApiKeys } from "@/server/developers";
import { integrations } from "@/server/env";
import { requireUser } from "@/server/session";
import { listDeliveries, listEndpoints, MAX_ENDPOINTS_PER_USER } from "@/server/webhooks/endpoints";

export const metadata: Metadata = { title: "Developers" };

export default async function DevelopersPage() {
  const user = await requireUser({ next: "/app/developers" });
  const [keys, usage, endpoints, deliveries] = await Promise.all([
    listApiKeys(user.id),
    apiUsageByKey(user.id),
    integrations.webhooks ? listEndpoints(user.id) : Promise.resolve([]),
    integrations.webhooks ? listDeliveries(user.id) : Promise.resolve([]),
  ]);
  const keyNames = Object.fromEntries(keys.map((k) => [k.id, k.name ?? "Untitled key"]));

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Build on <span className="text-gradient-brand">Sumz</span>
          </h1>
          <p className="mt-2 max-w-xl text-muted">API keys, usage and webhooks for summarizing articles from your own code.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href="/docs/api" variant="outline" size="sm">
            <BookOpen className="size-4" aria-hidden /> API docs
          </ButtonLink>
          <a href="/api/v1/openapi.json" className="inline-flex h-9 items-center gap-2 rounded-full px-4 text-sm font-semibold text-muted transition-colors hover:bg-surface-raised hover:text-foreground">
            <FileJson className="size-4" aria-hidden /> OpenAPI
          </a>
        </div>
      </div>

      <div className="mt-8 space-y-6">
        <ApiKeysPanel keys={keys} />
        <UsageChart usage={usage} keyNames={keyNames} />
        {integrations.webhooks ? (
          <>
            <WebhooksPanel endpoints={endpoints} maxEndpoints={MAX_ENDPOINTS_PER_USER} />
            <DeliveryLog deliveries={deliveries} endpoints={endpoints.map((e) => ({ id: e.id, url: e.url }))} />
          </>
        ) : (
          <p className="rounded-3xl border border-border bg-surface p-6 text-sm text-muted">
            Webhooks are turned off on this server. Set <code className="font-mono text-foreground">WEBHOOK_ENCRYPTION_KEY</code> to enable them.
          </p>
        )}
      </div>
    </>
  );
}
