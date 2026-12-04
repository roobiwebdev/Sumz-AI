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
    <div className="relative isolate min-h-dvh overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-stars opacity-60" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-beams" />
      <div aria-hidden className="pointer-events-none absolute -top-24 left-1/2 -z-10 h-80 w-full max-w-3xl -translate-x-1/2 bg-aurora opacity-25" />

      <header className="mx-auto mt-4 flex max-w-3xl items-center justify-between gap-4 px-4">
        <div className="glass flex w-full items-center justify-between gap-4 rounded-2xl py-2 pr-2 pl-4">
          <Logo />
          <ButtonLink href="/sign-up" variant="outline" size="sm">
            Try Sumz AI
          </ButtonLink>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pt-8 pb-20 sm:pt-14">
        <article className="glow-card rounded-3xl p-6 shadow-2xl sm:p-10">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted">
            <span className="inline-flex min-w-0 items-center gap-2.5">
              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-raised">
                <SiteFavicon host={host} className="size-4" />
              </span>
              <span className="truncate font-medium text-foreground">{host}</span>
            </span>
            <span aria-hidden className="hidden text-subtle sm:inline">
              ·
            </span>
            <time dateTime={shared.sharedAt}>Shared {dateFormat.format(new Date(shared.sharedAt))}</time>
          </div>

          <h1 className="mt-5 font-display text-3xl leading-[1.15] font-bold tracking-tight text-balance sm:text-5xl">{title}</h1>

          <p className="mt-8 inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand/10 px-3 py-1 font-mono text-[11px] tracking-wider text-brand uppercase">
            <Sparkles aria-hidden className="size-3.5" />
            The gist in three sentences
          </p>
          <SummarySections content={shared.content} className="mt-6 space-y-7" textClassName="text-base sm:text-lg" />

          <div className="mt-10 flex flex-col gap-5 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
            <a href={shared.url} target="_blank" rel="noopener noreferrer nofollow" className={buttonStyles("primary", "md")}>
              Read the original
              <ArrowUpRight aria-hidden className="size-4" />
            </a>
            <ShareButtons url={shareUrl(shared.slug)} title={title} />
          </div>
        </article>

        <p className="mt-4 px-2 text-center text-xs text-muted">
          Written by AI from the article at {host}. Check the original before you quote it.
        </p>

        <section className="relative mt-16 overflow-hidden rounded-3xl card-surface px-6 pt-10 pb-28 text-center sm:px-10 sm:pb-32">
          <div aria-hidden className="horizon pointer-events-none absolute top-[66%] left-1/2 h-[360px] w-[560px] -translate-x-1/2 sm:top-[62%] sm:h-[520px] sm:w-[1100px]" />
          <div className="relative">
            <h2 className="font-display text-2xl font-bold tracking-tight text-balance sm:text-3xl">
              Read less. <span className="text-gradient-brand">Know more.</span>
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-muted sm:text-base">
              Paste a link, get three clear sentences, and keep every summary in one place. Every account gets {serverEnv.SUMMARY_DAILY_LIMIT} free summaries a day.
            </p>
            <ButtonLink href="/sign-up" size="lg" className="mt-6">
              Create a free account
            </ButtonLink>
          </div>
        </section>
      </main>
      <ViewBeacon slug={shared.slug} />
    </div>
  );
}
