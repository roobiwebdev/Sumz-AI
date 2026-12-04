import type { UIMessage } from "ai";
import { z } from "zod";

export const MAX_QUESTION_CHARS = 2000;
const TITLE_MAX_CHARS = 60;

export const citationSchema = z.object({
  n: z.number().int().positive(),
  summaryId: z.string().uuid(),
  title: z.string(),
  url: z.string().url(),
  snippet: z.string(),
});

export const citationsSchema = z.array(citationSchema);

export type Citation = z.infer<typeof citationSchema>;

/**
 * SOURCE OF TRUTH KEYWORDS: ChatUIMessage, chat message type, data-citations, citation part, useChat type, Citation
 * WHAT:  The UIMessage shape shared by the chat route, storage and the chat UI, with a typed
 *        `data-citations` part listing the numbered sources [S1], [S2] used for an answer.
 * WHY:   One type keeps the server stream, the persisted JSON and the client renderer in step; the Zod
 *        schemas validate the part wherever it crosses a trust boundary (stream, database).
 * WHERE: src/app/api/chat/route.ts, src/server/chat/*, src/components/app/chat/*.
 */
export type ChatUIMessage = UIMessage<never, { citations: Citation[] }>;

export const chatDataSchemas = { citations: citationsSchema };

export const chatRequestSchema = z.object({
  threadId: z.string().uuid(),
  message: z.object({
    id: z.string().min(1).max(100),
    role: z.literal("user"),
    parts: z
      .array(z.object({ type: z.literal("text"), text: z.string().trim().min(1).max(MAX_QUESTION_CHARS) }))
      .length(1),
  }),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;

export type AnswerSegment = { type: "text"; text: string } | { type: "cite"; n: number };

const CITATION_GROUP = /\[(S\d+(?:\s*[,;]\s*S?\d+)*)\]/g;

/**
 * SOURCE OF TRUTH KEYWORDS: splitCitations, citation markers, [S1], answer segments, cite chips, parse answer
 * WHAT:  Splits answer text into plain-text runs and citation numbers, so "[S1, S2]" becomes two chips.
 * WHY:   The answer is rendered as plain text plus chips (never HTML or markdown), so a model or a
 *        poisoned source can't inject markup; numbers without a matching source are dropped by the UI.
 * WHERE: src/components/app/chat/answer-text.tsx.
 */
export function splitCitations(text: string): AnswerSegment[] {
  const segments: AnswerSegment[] = [];
  let cursor = 0;
  for (const match of text.matchAll(CITATION_GROUP)) {
    const start = match.index;
    if (start > cursor) segments.push({ type: "text", text: text.slice(cursor, start) });
    for (const n of citationNumbers(match[1] ?? "")) segments.push({ type: "cite", n });
    cursor = start + match[0].length;
  }
  if (cursor < text.length) segments.push({ type: "text", text: text.slice(cursor) });
  return segments;
}

function citationNumbers(group: string): number[] {
  return [...group.matchAll(/\d+/g)].map((digits) => Number(digits[0]));
}

export function citedNumbers(text: string): Set<number> {
  const cited = new Set<number>();
  for (const segment of splitCitations(text)) if (segment.type === "cite") cited.add(segment.n);
  return cited;
}

export function messageText(message: ChatUIMessage): string {
  return message.parts.map((part) => (part.type === "text" ? part.text : "")).join("");
}

export function messageCitations(message: ChatUIMessage): Citation[] {
  for (const part of message.parts) if (part.type === "data-citations") return part.data;
  return [];
}

/**
 * SOURCE OF TRUTH KEYWORDS: titleFrom, auto title, thread title, first question
 * WHAT:  Turns the first question into a short thread title, cut on a word boundary.
 * WHY:   Instant and free; an extra model call per thread would cost tokens and count against quota.
 * WHERE: claimThread() in src/server/chat/threads.ts; the chat UI names a new thread the same way.
 */
export function titleFrom(question: string): string {
  const clean = question.replace(/\s+/g, " ").trim();
  if (clean.length <= TITLE_MAX_CHARS) return clean;
  const cut = clean.slice(0, TITLE_MAX_CHARS);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 20 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:!?-]+$/, "")}…`;
}

/**
 * SOURCE OF TRUTH KEYWORDS: hostnameOf, source site, domain label, citation host
 * WHAT:  The bare host of a source URL ("www." removed), or the URL itself if it can't be parsed.
 * WHY:   Citations show where a passage came from; server and client label sources the same way.
 * WHERE: src/server/chat/answer.ts, src/components/app/chat/sources.tsx.
 */
export function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
