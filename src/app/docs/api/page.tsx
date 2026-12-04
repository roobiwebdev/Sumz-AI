import { ArrowUpRight, FileJson } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ApiEndpoints } from "@/components/docs/api-endpoints";
import { ApiGuides } from "@/components/docs/api-guides";
import { ApiWebhooksDocs } from "@/components/docs/api-webhooks";
import { DocsNav, type DocsNavGroup } from "@/components/docs/docs-nav";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { MAX_PAGE_SIZE } from "@/server/api/schemas";
import { serverEnv } from "@/server/env";
import { AUTO_DISABLE_AFTER_FAILURES, MAX_DELIVERY_ATTEMPTS } from "@/server/webhooks/deliver";
import { TEST_EVENT_TYPE } from "@/server/webhooks/endpoints";

export const metadata: Metadata = {
  title: "API reference",
  description: "Summarize articles from your own code: REST endpoints, API keys, idempotency, pagination and signed webhooks.",
};

const NAV: DocsNavGroup[] = [
  {
    title: "Getting started",
    items: [
      { id: "introduction", label: "Introduction" },
      { id: "authentication", label: "Authentication" },
      { id: "errors", label: "Errors" },
      { id: "rate-limits", label: "Rate limits" },
      { id: "idempotency", label: "Idempotency" },
      { id: "pagination", label: "Pagination" },
    ],
  },
  {
    title: "Reference",
    items: [
      { id: "create-summary", label: "Create a summary" },
      { id: "list-summaries", label: "List summaries" },
      { id: "retrieve-summary", label: "Retrieve a summary" },
      { id: "delete-summary", label: "Delete a summary" },
      { id: "me", label: "Your account" },
    ],
  },
  {
    title: "Webhooks",
    items: [
      { id: "webhooks", label: "Overview" },
      { id: "webhook-events", label: "Event types" },
      { id: "webhook-signatures", label: "Verify signatures" },
      { id: "webhook-retries", label: "Retries" },
    ],
  },
];

export default function ApiDocsPage() {
  const baseUrl = serverEnv.BETTER_AUTH_URL;
  return (
    <div className="relative min-h-dvh">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-grid opacity-25" />
      <div className="pointer-events-none absolute top-0 left-1/2 -z-10 h-80 w-full max-w-3xl -translate-x-1/2 bg-aurora opacity-15" />
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4">
          <div className="flex min-w-0 items-center gap-3">
            <Logo />
            <span className="hidden rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs font-medium text-muted sm:inline">API reference</span>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <a href="/api/v1/openapi.json" className="hidden items-center gap-1.5 rounded-full px-3 py-2 text-sm text-muted transition-colors hover:text-foreground sm:inline-flex">
              <FileJson className="size-4" aria-hidden /> OpenAPI
            </a>
            <ButtonLink href="/app/developers" size="sm">
              Get an API key
            </ButtonLink>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 pt-10 pb-24 lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="min-w-0">
          <DocsNav groups={NAV} />
        </aside>
        <main className="min-w-0">
          <div className="mb-12">
            <p className="text-sm font-medium text-brand">v1 · REST · JSON</p>
            <h1 className="mt-2 font-display text-4xl font-bold tracking-tight sm:text-5xl">
              The <span className="text-gradient-brand">Sumz API</span>
            </h1>
            <p className="mt-3 max-w-2xl text-lg text-muted">
              Summarize any article from your own code, keep your library in sync and get signed webhooks when things change.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <ButtonLink href="/app/developers" variant="outline" size="sm">
                Manage keys and webhooks <ArrowUpRight className="size-4" aria-hidden />
              </ButtonLink>
              <Link href="#create-summary" className="inline-flex h-9 items-center rounded-full px-4 text-sm font-semibold text-muted hover:text-foreground">
                Jump to endpoints
              </Link>
            </div>
          </div>
          <ApiGuides baseUrl={baseUrl} ratePerMinute={serverEnv.API_RATE_LIMIT_PER_MINUTE} dailyLimit={serverEnv.SUMMARY_DAILY_LIMIT} />
          <ApiEndpoints baseUrl={baseUrl} maxPageSize={MAX_PAGE_SIZE} />
          <ApiWebhooksDocs testEventType={TEST_EVENT_TYPE} maxAttempts={MAX_DELIVERY_ATTEMPTS} disableAfter={AUTO_DISABLE_AFTER_FAILURES} />
        </main>
      </div>
    </div>
  );
}
