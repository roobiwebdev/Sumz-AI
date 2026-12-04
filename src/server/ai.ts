import "server-only";
import { createOpenAI } from "@ai-sdk/openai";
import { APICallError, type LanguageModelUsage } from "ai";
import { serverEnv } from "./env";
import type { TokenCounts } from "./pricing";

/**
 * SOURCE OF TRUTH KEYWORDS: ai, openai provider, chatModel, embeddingModel, AiUnavailableError, aiFailure, token usage
 * WHAT:  The one OpenAI provider, the chat and embedding models, and a mapper from SDK errors to user-safe codes.
 * WHY:   Every feature (summaries, chat, embeddings) picks models and reports AI failures the same way, and
 *        the API key is read in exactly one place.
 * WHERE: src/server/summaries.ts, chat and embedding modules.
 */
export class AiNotConfiguredError extends Error {
  constructor() {
    super("OPENAI_API_KEY is not set");
  }
}

function provider() {
  const apiKey = serverEnv.OPENAI_API_KEY;
  if (!apiKey) throw new AiNotConfiguredError();
  return createOpenAI({ apiKey });
}

export function chatModel() {
  return { model: provider()(serverEnv.OPENAI_MODEL), modelId: serverEnv.OPENAI_MODEL };
}

export function embeddingModel() {
  return { model: provider().embedding(serverEnv.OPENAI_EMBEDDING_MODEL), modelId: serverEnv.OPENAI_EMBEDDING_MODEL };
}

export type AiFailure = { code: "ai_busy" | "ai_unavailable" | "not_configured"; message: string };

export function aiFailure(error: unknown, scope: string): AiFailure {
  if (error instanceof AiNotConfiguredError) {
    return { code: "not_configured", message: "The AI service isn't configured yet. Add OPENAI_API_KEY to the server environment." };
  }
  if (APICallError.isInstance(error)) {
    console.error(`[${scope}] OpenAI ${error.statusCode ?? "?"}: ${error.message}`);
    if (error.statusCode === 429) return { code: "ai_busy", message: "The AI service is busy right now. Try again in a minute." };
  } else {
    console.error(`[${scope}]`, error);
  }
  return { code: "ai_unavailable", message: "The AI service is unavailable right now. Try again in a moment." };
}

export function tokenCounts(usage: LanguageModelUsage): TokenCounts & { reasoningTokens: number } {
  return {
    inputTokens: usage.inputTokens ?? 0,
    cachedTokens: usage.inputTokenDetails.cacheReadTokens ?? 0,
    outputTokens: usage.outputTokens ?? 0,
    reasoningTokens: usage.outputTokenDetails.reasoningTokens ?? 0,
  };
}
