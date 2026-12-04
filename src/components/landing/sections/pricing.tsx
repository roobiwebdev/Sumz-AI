import { Check } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import type { LandingLimits } from "../limits";
import { Reveal, SectionHeading } from "../reveal";

/**
 * SOURCE OF TRUTH KEYWORDS: Pricing, free plan, plan card, daily limits, no card needed
 * WHAT:  The one plan Sumz has today, with the limits the server actually enforces.
 * WHY:   Honest pricing: every number comes from env via LandingLimits, and there is no invented paid tier.
 * WHERE: src/app/page.tsx (#pricing).
 */
export function Pricing({ limits, signedIn }: { limits: LandingLimits; signedIn: boolean }) {
  const included = [
    `${limits.summariesPerDay} summaries a day`,
    `${limits.questionsPerDay} library questions a day`,
    `Bulk import, up to ${limits.importMaxItems} links per batch`,
    "Share pages and the browser extension",
    `API and webhooks, ${limits.apiRequestsPerMinute} requests a minute per key`,
  ];
  return (
    <section id="pricing" className="scroll-mt-24 px-4 py-24 sm:py-32">
      <SectionHeading
        eyebrow="Pricing"
        title={
          <>
            Free while you <span className="text-gradient-brand">read</span>
          </>
        }
        description="One plan, everything included. Limits reset every day at midnight UTC."
      />
      <Reveal className="mx-auto mt-12 max-w-xl">
        <div className="glow-card rounded-3xl p-8">
          <div className="flex items-baseline justify-between gap-4">
            <p className="font-display text-xl font-bold">Free</p>
            <p className="font-display text-5xl font-bold tracking-tight">
              $0<span className="text-base font-medium text-muted"> / month</span>
            </p>
          </div>
          <ul className="mt-6 space-y-3 border-t border-border pt-6 text-sm">
            {included.map((item) => (
              <li key={item} className="flex gap-2.5">
                <Check className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
          <ButtonLink href={signedIn ? "/app" : "/sign-up"} className="mt-8 w-full">
            {signedIn ? "Open your library" : "Create your free account"}
          </ButtonLink>
          <p className="mt-3 text-center text-xs text-subtle">No card needed. There&apos;s no paid plan yet.</p>
        </div>
      </Reveal>
    </section>
  );
}
