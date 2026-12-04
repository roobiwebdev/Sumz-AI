import { BookOpen, FileJson, Webhook } from "lucide-react";
import type { Metadata } from "next";
import { ApiKeysPanel } from "@/components/developers/api-keys-panel";
import { DeliveryLog } from "@/components/developers/delivery-log";
import { DeveloperStats } from "@/components/developers/developer-stats";
import { UsageChart } from "@/components/developers/usage-chart";
import { WebhooksPanel } from "@/components/developers/webhooks-panel";
import { buttonStyles, ButtonLink } from "@/components/ui/button";
import { CopyPromptButton } from "@/components/ui/copy-prompt-button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { apiUsageByKey, listApiKeys } from "@/server/developers";
import { integrations, serverEnv } from "@/server/env";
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
  const keyNames = Object.fromEntries(keys.map((key) => [key.id, key.name ?? "Untitled key"]));

  return (
    <>
      <PageHeader
        title="Developers"
        description="API keys, usage and webhooks for summarizing articles from your own code."
        actions={
          <>
            <a href="/api/v1/openapi.json" className={buttonStyles("ghost", "sm")}>
              <FileJson className="size-4" aria-hidden /> OpenAPI
            </a>
            <ButtonLink href="/docs/api" variant="outline" size="sm">
              <BookOpen className="size-4" aria-hidden /> View API docs
            </ButtonLink>
            <CopyPromptButton baseUrl={serverEnv.BETTER_AUTH_URL} />
          </>
        }
      />

      <div className="mt-8 space-y-6">
        <DeveloperStats usage={usage} keys={keys} deliveries={deliveries} webhooksEnabled={integrations.webhooks} renderedAt={new Date()} />
        <UsageChart usage={usage} keyNames={keyNames} />
        <ApiKeysPanel keys={keys} />
        {integrations.webhooks ? (
          <>
            <WebhooksPanel endpoints={endpoints} maxEndpoints={MAX_ENDPOINTS_PER_USER} />
            <DeliveryLog deliveries={deliveries} endpoints={endpoints.map((endpoint) => ({ id: endpoint.id, url: endpoint.url }))} />
          </>
        ) : (
          <EmptyState icon={Webhook} title="Webhooks are off on this server" description="Set WEBHOOK_ENCRYPTION_KEY to let accounts add webhook endpoints." />
        )}
      </div>
    </>
  );
}
