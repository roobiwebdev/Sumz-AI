"use client";

import { ArrowRight, Puzzle, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { DEPTH_SHADOW } from "./depth";
import { STAGE } from "./film/script";
import { HorizonArc } from "./horizon-arc";
import { cn } from "@/lib/cn";

// The film loads after the headline and CTA have painted; the placeholder holds its space.
const FilmShowcase = dynamic(() => import("./film/showcase"), {
  ssr: false,
  loading: () => (
    <div className="w-full">
      <div className="w-full rounded-2xl bg-film-wallpaper ring-1 ring-border" style={{ aspectRatio: `${STAGE.w} / ${STAGE.h}` }} />
      <div className="mt-3 h-9" />
    </div>
  ),
});

const EASE = [0.22, 1, 0.36, 1] as const;

function rise(step: number) {
  return {
    initial: { opacity: 0, y: 20, filter: "blur(8px)" },
    animate: { opacity: 1, y: 0, filter: "blur(0px)" },
    transition: { duration: 0.8, delay: 0.1 + step * 0.1, ease: EASE },
  };
}

/**
 * SOURCE OF TRUTH KEYWORDS: Hero, landing hero, headline, hero CTA, product frame, star dust, light beams
 * WHAT:  The landing hero: badge, "Read less. Know more.", two CTAs, then the product film in a frame with
 *        the glowing horizon arc rising behind it.
 * WHY:   Shows the real product working in the first screen; the arc and beams carry the Ember look.
 * WHERE: src/app/page.tsx.
 */
export function Hero({ signedIn, dailyLimit }: { signedIn: boolean; dailyLimit: number }) {
  return (
    <section id="product" className="relative isolate scroll-mt-24 px-4 pt-32 pb-12 sm:pt-40 sm:pb-20">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[820px] bg-stars opacity-70 [[data-theme=light]_&]:hidden" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[760px] bg-beams" />

      <div className="mx-auto max-w-4xl text-center">
        <motion.div {...rise(0)}>
          <Link
            href="/#chat"
            className="group inline-flex items-center gap-2 rounded-lg border border-border bg-foreground/[0.03] px-3 py-1.5 text-xs text-muted transition-colors hover:border-border-strong hover:text-foreground"
          >
            <Sparkles className="size-3.5 text-brand" aria-hidden />
            New · Chat with your whole library
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </motion.div>

        <motion.h1 {...rise(1)} className="mx-auto mt-6 max-w-3xl font-display text-5xl leading-[1.05] font-bold tracking-tight text-balance sm:text-7xl">
          Read less. <span className="text-gradient-brand">Know more.</span>
        </motion.h1>

        <motion.p {...rise(2)} className="mx-auto mt-6 max-w-xl text-base text-pretty text-muted sm:text-lg">
          Sumz turns any article into three clear sentences, keeps them in a searchable library, and lets you ask
          questions across everything you&apos;ve read.
        </motion.p>

        <motion.div {...rise(3)} className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <ButtonLink href={signedIn ? "/app" : "/sign-up"} size="lg" className="w-full sm:w-auto">
            {signedIn ? "Open your library" : `Start free, ${dailyLimit} a day`}
          </ButtonLink>
          <ButtonLink href="/extension" variant="outline" size="lg" className="w-full sm:w-auto">
            <Puzzle className="size-4" aria-hidden />
            Add to Chrome
          </ButtonLink>
        </motion.div>
      </div>

      <div className="relative mt-16 sm:mt-24">
        <HorizonArc className="-inset-x-4 -top-80 -bottom-40 -z-10" />
        <motion.div
          initial={{ opacity: 0, y: 60, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 1, delay: 0.5, ease: EASE }}
          className={cn("glass mx-auto max-w-5xl rounded-[1.75rem] p-1.5 sm:p-2.5", DEPTH_SHADOW)}
        >
          <FilmShowcase />
        </motion.div>
      </div>
    </section>
  );
}
