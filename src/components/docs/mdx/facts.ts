import "server-only";
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from "@/server/api/schemas";
import { serverEnv } from "@/server/env";
import { AUTO_DISABLE_AFTER_FAILURES, MAX_DELIVERY_ATTEMPTS } from "@/server/webhooks/deliver";
import { TEST_EVENT_TYPE } from "@/server/webhooks/endpoints";

/**
 * SOURCE OF TRUTH KEYWORDS: docsFacts, DocsFactName, docs limits, rate limit in docs, daily quota in docs, base URL in docs
 * WHAT:  Every number and name the docs prose quotes, read from env and the constants the code enforces.
 * WHY:   The MDX pages say `<Fact name="ratePerMinute" />` instead of a typed-in 60, so the docs follow config.
 * WHERE: src/components/docs/mdx/fact.tsx, src/components/docs/mdx/samples.ts.
 */
export function docsFacts() {
  const baseUrl = serverEnv.BETTER_AUTH_URL;
  return {
    baseUrl,
    apiBase: `${baseUrl}/api/v1`,
    ratePerMinute: serverEnv.API_RATE_LIMIT_PER_MINUTE,
    dailyLimit: serverEnv.SUMMARY_DAILY_LIMIT,
    defaultPageSize: DEFAULT_PAGE_SIZE,
    maxPageSize: MAX_PAGE_SIZE,
    maxAttempts: MAX_DELIVERY_ATTEMPTS,
    disableAfter: AUTO_DISABLE_AFTER_FAILURES,
    testEventType: TEST_EVENT_TYPE,
  };
}

export type DocsFactName = keyof ReturnType<typeof docsFacts>;

export function isDocsFactName(value: string): value is DocsFactName {
  return Object.hasOwn(docsFacts(), value);
}
