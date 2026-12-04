"use client";

import { Building2, Check } from "lucide-react";
import { useState } from "react";
import { ButtonLink, buttonStyles } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import { ENTERPRISE_FEATURES, pricingPlans, type BillingCycle, type PricedPlan } from "@/lib/plans";
import type { LandingLimits } from "../limits";
import { Reveal, SectionHeading } from "../reveal";

const CYCLES: { value: BillingCycle; label: string }[] = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];

/**
 * SOURCE OF TRUTH KEYWORDS: Pricing, pricing section, plan cards, billing toggle, Enterprise, contact sales
 * WHAT:  The landing pricing: a monthly / yearly switch, Free plus three paid tiers ($9–$50), and an
 *        Enterprise card for custom contracts.
 * WHY:   Shows the full plan ladder. Billing isn't live yet, so paid buttons open sign-up (accounts start on
 *        Free, the note says so); Enterprise emails SALES_EMAIL and is hidden when that isn't set.
 * WHERE: src/app/page.tsx (#pricing).
 */
export function Pricing({ limits, signedIn, salesEmail }: { limits: LandingLimits; signedIn: boolean; salesEmail: string | null }) {
  const [cycle, setCycle] = useState<BillingCycle>("monthly");
  const plans = pricingPlans(limits);
  return (
    <section id="pricing" className="scroll-mt-24 px-4 py-24 sm:py-32">
      <SectionHeading
        eyebrow="Pricing"
        title={
          <>
            Plans that grow with your <span className="text-gradient-brand">reading</span>
          </>
        }
        description="Start free. Upgrade for more summaries, questions and API headroom. Limits reset every day at midnight UTC."
      />
      <Reveal className="mt-10 flex justify-center">
        <CycleSwitch cycle={cycle} onChange={setCycle} />
      </Reveal>
      <div className="mx-auto mt-10 grid max-w-6xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {plans.map((plan, index) => (
          <Reveal key={plan.id} delay={index * 0.05} className="h-full">
            <PlanCard plan={plan} cycle={cycle} signedIn={signedIn} />
          </Reveal>
        ))}
      </div>
      <Reveal className="mx-auto mt-4 max-w-6xl">
        <EnterpriseCard salesEmail={salesEmail} />
      </Reveal>
      <p className="mx-auto mt-6 max-w-xl text-center text-xs text-subtle">
        Paid plans are in early access: every account starts on Free today and can switch when billing opens. Prices in USD.
      </p>
    </section>
  );
}

function CycleSwitch({ cycle, onChange }: { cycle: BillingCycle; onChange: (cycle: BillingCycle) => void }) {
  return (
    <div role="radiogroup" aria-label="Billing period" className="inline-flex items-center gap-1 rounded-full border border-border bg-surface p-1">
      {CYCLES.map((option) => {
        const active = option.value === cycle;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
              active ? "bg-foreground text-background" : "text-muted hover:text-foreground",
            )}
          >
            {option.label}
            {option.value === "yearly" ? <Badge tone={active ? "neutral" : "brand"} className={cn(active && "border-background/30 text-background")}>2 months free</Badge> : null}
          </button>
        );
      })}
    </div>
  );
}

function PlanCard({ plan, cycle, signedIn }: { plan: PricedPlan; cycle: BillingCycle; signedIn: boolean }) {
  const price = cycle === "yearly" ? plan.yearlyUsdPerMonth : plan.monthlyUsd;
  const isFree = plan.id === "free";
  return (
    <div className={cn("relative flex h-full flex-col rounded-3xl p-6", plan.highlighted ? "glow-card shadow-ember" : "card-surface")}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-lg font-bold">{plan.name}</h3>
        {plan.highlighted ? <Badge tone="brand">Most popular</Badge> : null}
      </div>
      <p className="mt-1 text-sm text-muted">{plan.tagline}</p>
      <p className="mt-6 flex items-baseline gap-1">
        <span className="font-display text-5xl font-bold tracking-tight tabular-nums">${price}</span>
        <span className="text-sm text-muted">/ month</span>
      </p>
      <p className="mt-1 h-4 text-xs text-subtle">{isFree ? "Free forever" : cycle === "yearly" ? `Billed $${price * 12} yearly` : "Billed monthly"}</p>
      <ButtonLink
        href={signedIn ? "/app" : isFree ? "/sign-up" : `/sign-up?plan=${plan.id}`}
        variant={plan.highlighted ? "primary" : "outline"}
        className="mt-6 w-full"
      >
        {signedIn ? "Open your library" : isFree ? "Start free" : `Choose ${plan.name}`}
      </ButtonLink>
      <ul className="mt-6 space-y-2.5 border-t border-border pt-6 text-sm">
        {plan.features.map((feature) => (
          <li key={feature} className="flex gap-2.5">
            <Check className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
            <span>{feature}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function EnterpriseCard({ salesEmail }: { salesEmail: string | null }) {
  const href = salesEmail ? `mailto:${salesEmail}?subject=${encodeURIComponent("Sumz AI Enterprise")}` : null;
  return (
    <div className="card-surface grid gap-6 rounded-3xl p-6 sm:p-8 lg:grid-cols-[1fr_1.4fr_auto] lg:items-center">
      <div>
        <span className="inline-flex size-10 items-center justify-center rounded-xl border border-border bg-surface-raised text-brand">
          <Building2 className="size-[18px]" aria-hidden />
        </span>
        <h3 className="mt-4 font-display text-2xl font-bold">Enterprise</h3>
        <p className="mt-1 text-sm text-muted">Custom pricing for organizations with bigger volumes, security reviews or special terms.</p>
      </div>
      <ul className="grid gap-2.5 text-sm sm:grid-cols-2">
        {ENTERPRISE_FEATURES.map((feature) => (
          <li key={feature} className="flex gap-2.5">
            <Check className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
            <span>{feature}</span>
          </li>
        ))}
      </ul>
      {href ? (
        <a href={href} className={buttonStyles("secondary", "lg", "w-full lg:w-auto")}>
          Contact sales
        </a>
      ) : null}
    </div>
  );
}
