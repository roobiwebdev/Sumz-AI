import "server-only";

type Price = { inputPerMillion: number; cachedPerMillion: number; outputPerMillion: number };

/**
 * SOURCE OF TRUTH KEYWORDS: pricing, model prices, cost per token, costMicros, spend, USD
 * WHAT:  USD prices per million tokens for the models Sumz calls, and the cost of one call in micro-dollars.
 * WHY:   Cost is computed when the call happens and stored on the ledger, so spend charts never depend on
 *        today's prices. Update this table when OpenAI changes prices; unknown models cost 0 and log once.
 * WHERE: src/server/telemetry.ts.
 */
const PRICES: Record<string, Price> = {
  "gpt-5.4-mini": { inputPerMillion: 0.75, cachedPerMillion: 0.075, outputPerMillion: 4.5 },
  "gpt-5.4": { inputPerMillion: 2.5, cachedPerMillion: 0.25, outputPerMillion: 15 },
  "gpt-5.4-nano": { inputPerMillion: 0.2, cachedPerMillion: 0.02, outputPerMillion: 1.25 },
  "text-embedding-3-small": { inputPerMillion: 0.02, cachedPerMillion: 0.02, outputPerMillion: 0 },
  "text-embedding-3-large": { inputPerMillion: 0.13, cachedPerMillion: 0.13, outputPerMillion: 0 },
};

const MICROS_PER_DOLLAR = 1_000_000;
const TOKENS_PER_MILLION = 1_000_000;
const warnedModels = new Set<string>();

export type TokenCounts = { inputTokens: number; cachedTokens: number; outputTokens: number };

export function costMicros(model: string, tokens: TokenCounts): number {
  const price = PRICES[model];
  if (!price) {
    if (!warnedModels.has(model)) console.warn(`[pricing] no price for model "${model}"; cost recorded as 0`);
    warnedModels.add(model);
    return 0;
  }
  const uncached = Math.max(0, tokens.inputTokens - tokens.cachedTokens);
  const dollars =
    (uncached * price.inputPerMillion + tokens.cachedTokens * price.cachedPerMillion + tokens.outputTokens * price.outputPerMillion) /
    TOKENS_PER_MILLION;
  return Math.round(dollars * MICROS_PER_DOLLAR);
}

export function microsToUsd(micros: number): number {
  return micros / MICROS_PER_DOLLAR;
}
