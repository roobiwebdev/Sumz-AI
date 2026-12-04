import type { LandingLimits } from "@/components/landing/limits";

export type PaidPlanId = "starter" | "pro" | "business";
export type BillingCycle = "monthly" | "yearly";

export type PricedPlan = {
  id: "free" | PaidPlanId;
  name: string;
  tagline: string;
  monthlyUsd: number;
  yearlyUsdPerMonth: number;
  features: string[];
  highlighted?: boolean;
};

const YEARLY_MONTHS_CHARGED = 10;
const MONTHS_PER_YEAR = 12;

function yearlyPerMonth(monthlyUsd: number): number {
  return Math.round((monthlyUsd * YEARLY_MONTHS_CHARGED) / MONTHS_PER_YEAR);
}

function paidPlan(plan: Omit<PricedPlan, "yearlyUsdPerMonth">): PricedPlan {
  return { ...plan, yearlyUsdPerMonth: yearlyPerMonth(plan.monthlyUsd) };
}

/**
 * SOURCE OF TRUTH KEYWORDS: pricingPlans, plans, Starter, Pro, Business, Enterprise, monthly yearly, plan limits
 * WHAT:  The plan ladder shown on the landing page: Free (the limits the server enforces today), three
 *        paid tiers from $9 to $50 a month, yearly billing at two months free, and Enterprise.
 * WHY:   One list so pricing copy, sign-up ?plan= links and a future billing integration agree on names,
 *        prices and credits. Free reads live env limits; paid tiers are early access until billing ships.
 * WHERE: src/components/landing/sections/pricing.tsx.
 */
export function pricingPlans(limits: LandingLimits): PricedPlan[] {
  return [
    {
      id: "free",
      name: "Free",
      tagline: "For curious readers",
      monthlyUsd: 0,
      yearlyUsdPerMonth: 0,
      features: [
        `${limits.summariesPerDay} summaries a day`,
        `${limits.questionsPerDay} library questions a day`,
        `Bulk import, ${limits.importMaxItems} links per batch`,
        "Share pages and the browser extension",
        `API access, ${limits.apiRequestsPerMinute} requests a minute`,
      ],
    },
    paidPlan({
      id: "starter",
      name: "Starter",
      tagline: "For daily readers",
      monthlyUsd: 9,
      features: [
        "100 summaries a day",
        "250 library questions a day",
        "Bulk import, 200 links per batch",
        "RSS feeds and share pages",
        "API access, 120 requests a minute",
      ],
    }),
    paidPlan({
      id: "pro",
      name: "Pro",
      tagline: "For researchers and power users",
      monthlyUsd: 24,
      highlighted: true,
      features: [
        "400 summaries a day",
        "1,000 library questions a day",
        "Bulk import, 500 links per batch",
        "Webhooks with delivery logs",
        "API access, 300 requests a minute",
        "Priority processing",
      ],
    }),
    paidPlan({
      id: "business",
      name: "Business",
      tagline: "For small teams",
      monthlyUsd: 50,
      features: [
        "1,500 summaries a day",
        "Unlimited library questions",
        "Bulk import, 1,000 links per batch",
        "Up to 5 seats",
        "API access, 600 requests a minute",
        "Priority email support",
      ],
    }),
  ];
}

export const ENTERPRISE_FEATURES = [
  "Custom summary and question volumes",
  "SSO, audit exports and data retention controls",
  "Dedicated rate limits and an uptime SLA",
  "Custom models and private deployment options",
  "Onboarding and a named contact",
];
