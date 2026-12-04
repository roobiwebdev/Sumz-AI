"use client";

import { Braces, Languages, Lock, MessagesSquare, Puzzle, Rss, Share2, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { LanguageScene, LANG_MS, LANGS } from "../cards/language-scene";
import { PrivateScene } from "../cards/private-scene";
import { SceneStage } from "../cards/stage";
import { Reveal, SectionHeading } from "../reveal";
import { ApiVisual, ChatVisual, ExtensionVisual, ImportVisual, ShareVisual } from "./bento-visuals";

type Tile = {
  id?: string;
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  body: string;
  visual: ReactNode;
  wide?: boolean;
};

function tiles(importMaxItems: number): Tile[] {
  return [
  {
    icon: Languages,
    eyebrow: "Summaries",
    title: "Three sentences, in any language",
    body: "Main point, key facts and why it matters. A Spanish article comes back in Spanish, a French one in French.",
    wide: true,
    visual: (
      <SceneStage duration={LANG_MS * LANGS.length} settled={LANG_MS + 2400} className="h-56">
        {(t) => <LanguageScene t={t} />}
      </SceneStage>
    ),
  },
  {
    id: "chat",
    icon: MessagesSquare,
    eyebrow: "Chat",
    title: "Ask your whole library",
    body: "Answers come only from what you've saved, with every claim linked to its source.",
    visual: <ChatVisual />,
  },
  {
    icon: Rss,
    eyebrow: "Bulk import",
    title: `Import up to ${importMaxItems} links at once`,
    body: "Drop a list of links or an RSS feed and Sumz works through it in the background.",
    visual: <ImportVisual />,
  },
  {
    icon: Share2,
    eyebrow: "Share pages",
    title: "One link to share a summary",
    body: "A clean public page for any summary. Unshare it and the link stops working at once.",
    visual: <ShareVisual />,
  },
  {
    icon: Puzzle,
    eyebrow: "Extension",
    title: "Summarize the tab you're on",
    body: "A side panel for Chrome and Firefox. Press Alt+Shift+S on any article.",
    visual: <ExtensionVisual />,
  },
  {
    icon: Braces,
    eyebrow: "API + webhooks",
    title: "Build on your summaries",
    body: "A REST API with idempotent retries, and signed webhooks when summaries are created or imports finish.",
    wide: true,
    visual: <ApiVisual />,
  },
  {
    icon: Lock,
    eyebrow: "Private by default",
    title: "Your library is yours alone",
    body: "Only you see your summaries. Delete one and it's gone from our database.",
    visual: (
      <SceneStage duration={6000} settled={1500} className="h-56">
        {(t) => <PrivateScene t={t} />}
      </SceneStage>
    ),
  },
  ];
}

/**
 * SOURCE OF TRUTH KEYWORDS: FeatureBento, features grid, bento, chat, bulk import, share pages, extension, API
 * WHAT:  The landing feature bento: one tile per shipped feature, each with a small drawing of the real UI.
 * WHY:   Covers everything Sumz does in one scan; the two looping scenes only run while visible.
 * WHERE: src/app/page.tsx.
 */
export function FeatureBento({ importMaxItems }: { importMaxItems: number }) {
  return (
    <section id="features" className="scroll-mt-24 px-4 py-24 sm:py-32">
      <SectionHeading
        eyebrow="Features"
        title={
          <>
            Everything after <span className="text-gradient-brand">the first summary</span>
          </>
        }
        description="Sumz starts with three sentences and keeps going: a library you can talk to, imports, sharing, and an API."
      />
      <div className="mx-auto mt-14 grid max-w-6xl grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {tiles(importMaxItems).map((tile, index) => (
          <Reveal key={tile.title} delay={(index % 3) * 0.08} className={cn("min-w-0", tile.wide && "lg:col-span-2")}>
            <BentoTile tile={tile} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function BentoTile({ tile }: { tile: Tile }) {
  return (
    <article
      id={tile.id}
      className="group card-surface flex h-full scroll-mt-28 flex-col overflow-hidden rounded-3xl transition-colors hover:border-border-strong"
    >
      <div className="relative min-h-56 flex-1 border-b border-border bg-surface-raised/40">{tile.visual}</div>
      <div className="p-6">
        <p className="inline-flex items-center gap-2 font-mono text-[11px] tracking-wider text-brand uppercase">
          <tile.icon className="size-3.5" aria-hidden />
          {tile.eyebrow}
        </p>
        <h3 className="mt-2.5 font-display text-xl font-bold tracking-tight text-balance">{tile.title}</h3>
        <p className="mt-1.5 text-sm text-muted">{tile.body}</p>
      </div>
    </article>
  );
}
