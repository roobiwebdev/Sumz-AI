"use client";

import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";
import { cn } from "@/lib/cn";
import type { LandingLimits } from "../limits";
import { Reveal, SectionHeading } from "../reveal";

function questions(limits: LandingLimits) {
  return [
    {
      q: "What can I summarize?",
      a: "Any public web page that's mostly an article: news, blog posts, essays, documentation. With the browser extension, pages you're already signed in to work too, because it reads the tab you're on.",
    },
    {
      q: "Is it free?",
      a: `Yes. Every account gets ${limits.summariesPerDay} summaries and ${limits.questionsPerDay} library questions a day. The counts reset at midnight UTC, and there's no paid plan yet.`,
    },
    {
      q: "How does chat with my library work?",
      a: "Sumz indexes your own summaries and the articles behind them. When you ask a question, it answers only from that library and marks each claim with the source it came from.",
    },
    {
      q: "Who can see my summaries?",
      a: "Only you, unless you share one. A shared summary gets a public link that you can turn off at any time; the page never shows who shared it.",
    },
    {
      q: "Can I delete my data?",
      a: "Delete any summary and it's removed from our database, along with any share page for it. To delete your whole account, contact us and we'll do it within 30 days.",
    },
    {
      q: "Is there an API?",
      a: "Yes. Create a key in the app, then call POST /api/v1/summaries. Webhooks tell your server when summaries are created or deleted and when imports finish.",
    },
  ];
}

/**
 * SOURCE OF TRUTH KEYWORDS: Faq, questions, accordion, landing FAQ, good to know
 * WHAT:  The landing FAQ as an accessible accordion; the limits in the answers come from env.
 * WHERE: src/app/page.tsx.
 */
export function Faq({ limits }: { limits: LandingLimits }) {
  const [open, setOpen] = useState<number | null>(0);
  const baseId = useId();
  return (
    <section id="faq" className="scroll-mt-24 px-4 py-24 sm:py-32">
      <SectionHeading eyebrow="Questions" title="Good to know" />
      <Reveal className="mx-auto mt-12 max-w-3xl">
        <div className="card-surface divide-y divide-border overflow-hidden rounded-3xl">
          {questions(limits).map((item, index) => {
            const isOpen = open === index;
            const panelId = `${baseId}-faq-${index}`;
            return (
              <div key={item.q}>
                <h3>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left font-medium transition-colors hover:bg-surface-raised"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpen(isOpen ? null : index)}
                  >
                    {item.q}
                    <ChevronDown className={cn("size-5 shrink-0 text-subtle transition-transform duration-300", isOpen && "rotate-180 text-brand")} aria-hidden />
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {isOpen ? (
                    <motion.div
                      id={panelId}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="px-6 pb-5 text-muted">{item.a}</p>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </Reveal>
    </section>
  );
}
