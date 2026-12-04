import { z } from "zod";

const errorBodySchema = z.object({ code: z.string(), error: z.string() });

export type ChatErrorInfo = { code: string; message: string };

const FALLBACK_MESSAGE = "Something went wrong while answering. Try again.";

/**
 * SOURCE OF TRUTH KEYWORDS: readChatError, chat error, quota exceeded, rate limited, error banner
 * WHAT:  Turns a useChat error into a code and a sentence a person can act on.
 * WHY:   The chat route answers failures as JSON `{ code, error }`, which useChat surfaces as the raw
 *        response body; stream errors arrive as a plain message. Both shapes are handled here.
 * WHERE: src/components/app/chat/chat-view.tsx.
 */
export function readChatError(error: Error): ChatErrorInfo {
  const parsed = errorBodySchema.safeParse(parseJson(error.message));
  if (parsed.success) return { code: parsed.data.code, message: parsed.data.error };
  return { code: "stream_error", message: error.message.trim() && error.message.length < 300 ? error.message : FALLBACK_MESSAGE };
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
