"use client";

import { Copy, ExternalLink, Lock, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { DEPTH_SHADOW } from "@/components/landing/depth";
import { LogoMark } from "@/components/ui/logo";
import { cn } from "@/lib/cn";

const MOCK_ARTICLE = {
  host: "longreads.example",
  title: "The quiet comeback of night trains",
  kicker: "Travel · Long read · 18 min",
} as const;

const MOCK_SECTIONS = [
  { label: "Main point", text: "Night trains are returning across Europe as new operators lease modern sleeper cabins." },
  { label: "Key facts", text: "Routes cut a decade ago now sell out weeks ahead, led by travellers swapping short flights." },
  { label: "Why it matters", text: "Rail is becoming a real alternative to flying for trips of up to twelve hours." },
] as const;

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * SOURCE OF TRUTH KEYWORDS: BrowserMock, extension mock, side panel preview, screenshot mock, extension landing
 * WHAT:  A code-drawn browser window: an article on the left, the Sumz side panel on the right showing its
 *        three labelled sentences as they arrive.
 * WHY:   Shows exactly what the extension looks like without shipping screenshots that go stale. Mirrors the
 *        real panel in /extension/components (ResultCard, Header); update it when that UI changes.
 * WHERE: src/app/extension/page.tsx.
 */
export function BrowserMock() {
  return (
    <div className="relative mx-auto w-full max-w-5xl">
      <div aria-hidden className="pointer-events-none absolute -inset-x-10 -top-10 -bottom-16 -z-10 bg-aurora opacity-20 [[data-theme=light]_&]:opacity-10" />
      <div className={cn("glass rounded-[1.75rem] p-1.5 sm:p-2.5", DEPTH_SHADOW)}>
        <div className="overflow-hidden rounded-[1.25rem] border border-border bg-surface" role="img" aria-label="The Sumz side panel next to an article, showing a three-sentence summary">
          <WindowBar />
          <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_300px]">
            <ArticleColumn />
            <PanelColumn />
          </div>
        </div>
      </div>
    </div>
  );
}

function WindowBar() {
  return (
    <div className="flex items-center gap-3 border-b border-border bg-surface-raised px-4 py-2.5">
      <div className="flex gap-1.5" aria-hidden>
        <span className="size-2.5 rounded-full bg-border-strong" />
        <span className="size-2.5 rounded-full bg-border-strong" />
        <span className="size-2.5 rounded-full bg-border-strong" />
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-background px-3 py-1 text-xs text-subtle">
        <Lock className="size-3 shrink-0" aria-hidden />
        <span className="truncate">{MOCK_ARTICLE.host}/night-trains-comeback</span>
      </div>
      <LogoMark className="size-6 rounded-md ring-2 ring-brand/40" />
    </div>
  );
}

function ArticleColumn() {
  return (
    <div className="hidden min-w-0 border-r border-border p-8 sm:block" aria-hidden>
      <p className="font-mono text-[11px] tracking-wider text-brand uppercase">{MOCK_ARTICLE.kicker}</p>
      <p className="mt-3 font-display text-3xl leading-tight font-bold">{MOCK_ARTICLE.title}</p>
      <div className="mt-6 h-40 rounded-xl bg-linear-to-br from-surface-raised to-background ring-1 ring-border" />
      <div className="mt-6 space-y-2.5">
        {[100, 96, 92, 98, 70, 0, 94, 88, 97, 60].map((width, index) =>
          width === 0 ? <div key={index} className="h-2" /> : <div key={index} className="h-2.5 rounded-full bg-surface-raised" style={{ width: `${width}%` }} />,
        )}
      </div>
    </div>
  );
}

function PanelColumn() {
  return (
    <div className="min-w-0 bg-background p-4">
      <div className="flex items-center gap-2.5">
        <LogoMark className="size-7" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-sm font-bold">
            Sumz <span className="text-gradient-brand">AI</span>
          </p>
          <p className="truncate text-[11px] text-subtle">you@reader.example</p>
        </div>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-raised">
        <motion.div className="h-full rounded-full bg-brand-gradient" initial={{ width: "8%" }} whileInView={{ width: "28%" }} viewport={{ once: true }} transition={{ duration: 1.2, delay: 0.4, ease: EASE }} />
      </div>
      <div className="relative mt-4 overflow-hidden rounded-2xl border border-border bg-surface p-4">
        <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-brand-gradient" />
        <p className="font-display text-base leading-snug font-bold">{MOCK_ARTICLE.title}</p>
        <p className="text-[11px] text-subtle">{MOCK_ARTICLE.host}</p>
        <dl className="mt-3 space-y-3">
          {MOCK_SECTIONS.map((section, index) => (
            <motion.div
              key={section.label}
              initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
              whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.6, delay: 0.5 + index * 0.35, ease: EASE }}
            >
              <dt className="font-mono text-[10px] tracking-wider text-brand uppercase">{section.label}</dt>
              <dd className="mt-0.5 text-[13px] leading-relaxed text-foreground/90">{section.text}</dd>
            </motion.div>
          ))}
        </dl>
        <div className="mt-4 grid grid-cols-2 gap-2 text-xs font-semibold" aria-hidden>
          <span className="inline-flex h-8 items-center justify-center gap-1.5 rounded-full border border-border-strong">
            <Copy className="size-3.5" /> Copy
          </span>
          <span className="inline-flex h-8 items-center justify-center gap-1.5 rounded-full bg-brand-gradient text-on-brand">
            <ExternalLink className="size-3.5" /> Open in Sumz
          </span>
        </div>
      </div>
      <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-subtle">
        <Sparkles className="size-3 text-brand" aria-hidden /> Read from the page you&apos;re viewing
      </p>
    </div>
  );
}
