import { ArrowRight, FileJson, KeyRound, Webhook } from "lucide-react";
import type { Metadata } from "next";
import { ApiEndpoints } from "@/components/docs/api-endpoints";
import { ApiGuides } from "@/components/docs/api-guides";
import { ApiWebhooksDocs } from "@/components/docs/api-webhooks";
import { DocsNav, type DocsNavGroup } from "@/components/docs/docs-nav";
import { ButtonLink } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { Logo } from "@/components/ui/logo";
import { CopyPromptButton } from "@/components/ui/copy-prompt-button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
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
      { id: "webhook-rotation", label: "Rotating secrets" },
    ],
  },
];

export default function ApiDocsPage() {
  const baseUrl = serverEnv.BETTER_AUTH_URL;
  return (
    <div className="relative min-h-dvh">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-80 w-full max-w-4xl -translate-x-1/2 bg-aurora opacity-25" />
      </div>
      <DocsHeader />
      <div className="mx-auto grid max-w-[1360px] grid-cols-1 gap-x-12 px-4 pb-24 sm:px-6 lg:grid-cols-[208px_minmax(0,1fr)] lg:pt-10">
        <aside className="min-w-0">
          <DocsNav groups={NAV} />
        </aside>
        <main className="min-w-0 pt-8 lg:pt-0">
          <DocsHero baseUrl={baseUrl} />
          <ApiGuides baseUrl={baseUrl} ratePerMinute={serverEnv.API_RATE_LIMIT_PER_MINUTE} dailyLimit={serverEnv.SUMMARY_DAILY_LIMIT} />
          <ApiEndpoints baseUrl={baseUrl} maxPageSize={MAX_PAGE_SIZE} />
          <ApiWebhooksDocs testEventType={TEST_EVENT_TYPE} maxAttempts={MAX_DELIVERY_ATTEMPTS} disableAfter={AUTO_DISABLE_AFTER_FAILURES} />
        </main>
      </div>
    </div>
  );
}

function DocsHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Logo />
          <span aria-hidden className="hidden h-5 w-px bg-border-strong sm:block" />
          <span className="hidden font-mono text-[11px] tracking-wider text-muted uppercase sm:inline">API reference</span>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/api/v1/openapi.json"
            className="hidden items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface-raised hover:text-foreground md:inline-flex"
          >
            <FileJson className="size-4" aria-hidden /> OpenAPI
          </a>
          <ThemeToggle />
          <ButtonLink href="/app/developers" size="sm" className="px-3.5 sm:px-4">
            Get API key
          </ButtonLink>
        </div>
      </div>
    </header>
  );
}

function DocsHero({ baseUrl }: { baseUrl: string }) {
  const apiBase = `${baseUrl}/api/v1`;
  return (
    <div className="pb-14">
      <p className="font-mono text-[11px] tracking-wider text-brand uppercase">v1 · REST · JSON</p>
      <h1 className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl">
        The Sumz <span className="text-gradient-brand">API</span>
      </h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">
        Summarize any article from your own code, keep your library in sync and get signed webhooks when things change.
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <CopyPromptButton baseUrl={baseUrl} />
        <p className="text-sm text-subtle">Paste it into Claude Code, Cursor, Lovable or any AI agent to integrate Sumz in minutes.</p>
      </div>
      <div className="mt-8 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        <div className="min-w-0 rounded-2xl glow-card p-4 md:col-span-2 xl:col-span-1">
          <p className="font-mono text-[11px] tracking-wider text-subtle uppercase">Base URL</p>
          <div className="mt-2 flex min-w-0 items-center gap-2">
            <code className="min-w-0 flex-1 truncate font-mono text-sm text-foreground">{apiBase}</code>
            <CopyButton text={apiBase} label="Copy base URL" className="size-8" />
          </div>
        </div>
        <HeroLink href="#authentication" icon={KeyRound} title="Authenticate" body="Bearer keys from the Developers page." />
        <HeroLink href="#webhooks" icon={Webhook} title="Webhooks" body="Signed events pushed to your server." />
      </div>
    </div>
  );
}

function HeroLink({ href, icon: Icon, title, body }: { href: string; icon: typeof KeyRound; title: string; body: string }) {
  return (
    <a href={href} className="group flex min-w-0 items-center gap-3 rounded-2xl card-surface p-4 transition-colors hover:border-border-strong">
      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-raised text-brand">
        <Icon className="size-[18px]" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium text-foreground">{title}</span>
        <span className="block text-sm text-muted">{body}</span>
      </span>
      <ArrowRight className="size-4 shrink-0 text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" aria-hidden />
    </a>
  );
}
