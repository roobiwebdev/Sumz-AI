import type { ReactNode } from "react";
import { Reveal } from "../reveal";

/**
 * SOURCE OF TRUTH KEYWORDS: GlowCta, closing CTA, final call to action, glow card, reading list finished
 * WHAT:  The warm-glow closing card: a headline, one line of copy and the actions passed in.
 * WHY:   The landing and /extension end the same way; callers decide the words and buttons.
 * WHERE: src/app/page.tsx, src/app/extension/page.tsx.
 */
export function GlowCta({ title, body, children }: { title: ReactNode; body: ReactNode; children: ReactNode }) {
  return (
    <section className="px-4 pb-24 sm:pb-32">
      <Reveal className="glow-card relative mx-auto max-w-5xl overflow-hidden rounded-3xl px-6 py-14 text-center sm:px-12 sm:py-16">
        <h2 className="font-display text-4xl font-bold tracking-tight text-balance sm:text-5xl">{title}</h2>
        <p className="mx-auto mt-4 max-w-md text-muted">{body}</p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">{children}</div>
      </Reveal>
    </section>
  );
}
