"use client";

import { AnimatePresence, motion } from "motion/react";
import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { AllowanceScene } from "../cards/allowance-scene";
import { CleanScene } from "../cards/clean-scene";
import { SceneStage } from "../cards/stage";
import { SUMMARY } from "../film/mock/sumz-app";
import { Reveal } from "../reveal";
import { LibraryPreview } from "./library-preview";

type Value = { title: string; body: string; label: string; preview: ReactNode };

function values(dailyLimit: number): Value[] {
  return [
    {
      title: "Three sentences, every time",
      body: "Main point, key facts, why it matters, in the article's own language.",
      label: "Summary",
      preview: <SentencesPreview />,
    },
    {
      title: "Only the article gets read",
      body: "Ads, pop-ups, menus and cookie banners are stripped before anything is summarized.",
      label: "Clean reading",
      preview: (
        <SceneStage duration={5600} settled={3400} className="h-80">
          {(t) => <CleanScene t={t} />}
        </SceneStage>
      ),
    },
    {
      title: "Everything you read, findable",
      body: "Every summary lands in one library you can search, reopen and share later.",
      label: "Library",
      preview: <LibraryPreview />,
    },
    {
      title: `${dailyLimit} free summaries a day`,
      body: "Your allowance refills at midnight UTC. No card needed to start.",
      label: "Allowance",
      preview: (
        <SceneStage duration={6000} settled={2700} className="h-80">
          {(t) => <AllowanceScene t={t} limit={dailyLimit} />}
        </SceneStage>
      ),
    },
  ];
}

/**
 * SOURCE OF TRUTH KEYWORDS: WhySumz, value list, better reading decisions, left-border list, preview card, tabs
 * WHAT:  "Better reading decisions": a left-border list of values; hovering, focusing or clicking one swaps
 *        the preview card on the right.
 * WHY:   Darken-style value list, built as an accessible vertical tab list so keyboard users get it too.
 * WHERE: src/app/page.tsx.
 */
export function WhySumz({ dailyLimit }: { dailyLimit: number }) {
  const items = values(dailyLimit);
  const [active, setActive] = useState(0);
  const baseId = useId();
  const current = items[active] ?? items[0];

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (active + step + items.length) % items.length;
    setActive(next);
    document.getElementById(`${baseId}-tab-${next}`)?.focus();
  }

  return (
    <section className="px-4 py-24 sm:py-32">
      <div className="mx-auto grid max-w-5xl grid-cols-1 items-center gap-12 md:grid-cols-2">
        <Reveal className="min-w-0">
          <p className="font-mono text-[11px] tracking-wider text-brand uppercase">Why Sumz</p>
          <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-balance">
            Better reading <span className="text-gradient-brand">decisions</span>
          </h2>
          <p className="mt-4 text-muted">Skim the gist, keep what matters, and come back to it when you need it.</p>
          <div role="tablist" aria-orientation="vertical" aria-label="Why Sumz" className="mt-8 space-y-1">
            {items.map((item, index) => {
              const selected = index === active;
              return (
                <button
                  key={item.title}
                  id={`${baseId}-tab-${index}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`${baseId}-panel`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActive(index)}
                  onMouseEnter={() => setActive(index)}
                  onKeyDown={onKeyDown}
                  className={cn(
                    "block w-full border-l-2 py-2.5 pl-4 text-left transition-colors duration-200",
                    selected ? "border-brand" : "border-border hover:border-border-strong",
                  )}
                >
                  <span className={cn("block font-medium", selected ? "text-foreground" : "text-muted")}>{item.title}</span>
                  <span
                    className={cn(
                      "grid text-sm text-muted transition-[grid-template-rows,opacity] duration-300 ease-out-soft",
                      selected ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                    )}
                  >
                    <span className="overflow-hidden">
                      <span className="block pt-1">{item.body}</span>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </Reveal>

        <Reveal delay={0.1} className="min-w-0">
          <Card id={`${baseId}-panel`} role="tabpanel" aria-labelledby={`${baseId}-tab-${active}`} className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-border px-5 py-4 text-sm">
              <span className="font-medium">{current?.title}</span>
              <span className="rounded-lg border border-border px-2 py-1 text-xs text-muted">{current?.label}</span>
            </div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={active}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
              >
                {current?.preview}
              </motion.div>
            </AnimatePresence>
          </Card>
        </Reveal>
      </div>
    </section>
  );
}

function SentencesPreview() {
  return (
    <div className="h-80 space-y-3.5 p-5" aria-hidden>
      <p className="font-display text-lg font-bold">The quiet comeback of night trains</p>
      {SUMMARY.map((section) => (
        <div key={section.label}>
          <p className="font-mono text-[11px] tracking-wider text-brand uppercase">{section.label}</p>
          <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-foreground/90">{section.text}</p>
        </div>
      ))}
    </div>
  );
}
