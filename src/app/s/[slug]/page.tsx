import { ArrowUpRight, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShareButtons } from "@/components/share/share-buttons";
import { ViewBeacon } from "@/components/share/view-beacon";
import { SiteFavicon } from "@/components/summary/site-favicon";
import { SummarySections } from "@/components/summary/summary-sections";
import { ButtonLink, buttonStyles } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { splitSummary } from "@/lib/summary-sections";
import { displayHost } from "@/lib/url";
import { serverEnv } from "@/server/env";
import { getSharedSummary, shareUrl } from "@/server/sharing";

export const revalidate = 3600;

export function generateStaticParams(): Array<{ slug: string }> {
  return [];
}

const dateFormat = new Intl.DateTimeFormat("en", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

export async function generateMetadata({ params }: PageProps<"/s/[slug]">): Promise<Metadata> {
  const shared = await getSharedSummary((await params).slug);
  if (!shared) return { title: "Summary not found", robots: { index: false, follow: false } };
  const title = shared.title ?? `Summary of ${displayHost(shared.url)}`;
  const description = splitSummary(shared.content)[0]?.text ?? shared.content;
  return {
    title,
    description,
    robots: { index: false, follow: false },
    alternates: { canonical: shareUrl(shared.slug) },
    openGraph: { title, description, type: "article", url: shareUrl(shared.slug), siteName: "Sumz AI" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function SharedSummaryPage({ params }: PageProps<"/s/[slug]">) {
  const shared = await getSharedSummary((await params).slug);
  if (!shared) notFound();
  const host = displayHost(shared.url);
  const title = shared.title ?? `Summary of ${host}`;

  return (
    <div className="relative min-h-dvh overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px] bg-grid opacity-30" />
      <div className="pointer-events-none absolute top-10 left-1/2 -z-10 h-72 w-full max-w-3xl -translate-x-1/2 bg-aurora opacity-20" />

      <header className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-4 px-4">
        <Logo />
        <ButtonLink href="/sign-up" variant="outline" size="sm">
          Try Sumz AI
        </ButtonLink>
      </header>

      <main className="mx-auto max-w-3xl px-4 pt-6 pb-16 sm:pt-12">
        <article className="rounded-3xl border border-border bg-surface/90 p-6 shadow-2xl shadow-black/50 backdrop-blur sm:p-10">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-subtle">
            <span className="inline-flex min-w-0 items-center gap-2">
              <SiteFavicon host={host} />
              <span className="truncate font-medium text-muted">{host}</span>
            </span>
            <span aria-hidden className="hidden sm:inline">
              ·
            </span>
            <time dateTime={shared.sharedAt}>Shared {dateFormat.format(new Date(shared.sharedAt))}</time>
          </div>

          <h1 className="mt-4 font-display text-2xl leading-tight font-bold tracking-tight text-balance sm:text-4xl">{title}</h1>

          <p className="mt-6 inline-flex items-center gap-2 text-xs font-semibold tracking-[0.18em] text-subtle uppercase">
            <Sparkles aria-hidden className="size-3.5 text-brand" />
            The gist in three sentences
          </p>
          <SummarySections content={shared.content} className="mt-5 space-y-6" textClassName="text-base sm:text-lg" />

          <div className="mt-10 flex flex-col gap-5 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
            <a href={shared.url} target="_blank" rel="noopener noreferrer nofollow" className={buttonStyles("primary", "md")}>
              Read the original
              <ArrowUpRight aria-hidden className="size-4" />
            </a>
            <ShareButtons url={shareUrl(shared.slug)} title={title} />
          </div>
        </article>

        <p className="mt-4 px-2 text-center text-xs text-subtle">
          Written by AI from the article at {host}. Check the original before you quote it.
        </p>

        <section className="mt-12 rounded-3xl border border-brand/25 bg-brand/5 p-6 text-center sm:p-10">
          <h2 className="font-display text-xl font-bold text-balance sm:text-2xl">
            Summarize your own articles with <span className="text-gradient-brand">Sumz AI</span>
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Paste a link, get three clear sentences, and keep every summary in one place. Every account gets {serverEnv.SUMMARY_DAILY_LIMIT} free summaries a day.
          </p>
          <ButtonLink href="/sign-up" size="lg" className="mt-6">
            Create a free account
          </ButtonLink>
        </section>
      </main>
      <ViewBeacon slug={shared.slug} />
    </div>
  );
}
