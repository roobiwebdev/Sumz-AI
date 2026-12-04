/**
 * SOURCE OF TRUTH KEYWORDS: LandingLimits, free plan limits, daily allowance, pricing numbers, marketing copy
 * WHAT:  The real limits the landing copy quotes, read from env on the server and passed down as props.
 * WHY:   Marketing numbers must match what the product enforces (SUMMARY_DAILY_LIMIT, CHAT_DAILY_LIMIT, ...).
 * WHERE: Built in src/app/page.tsx; read by the hero, Why Sumz, pricing, FAQ and CTA sections.
 */
export type LandingLimits = {
  summariesPerDay: number;
  questionsPerDay: number;
  importMaxItems: number;
  apiRequestsPerMinute: number;
};
