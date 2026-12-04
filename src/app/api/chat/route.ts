import { NextResponse } from "next/server";
import { chatRequestSchema, type ChatRequest, type ChatUIMessage } from "@/lib/chat";
import { aiFailure } from "@/server/ai";
import { streamAnswer } from "@/server/chat/answer";
import { claimThread, loadThreadMessages, saveChatMessage } from "@/server/chat/threads";
import { reserveQuota } from "@/server/quota";
import { hitRateLimit } from "@/server/rate-limit";
import { requireUserApi } from "@/server/session";
import { finishUsage } from "@/server/telemetry";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const RATE_LIMIT_PER_MINUTE = 10;

function failure(status: number, code: string, error: string, headers?: HeadersInit) {
  return NextResponse.json({ code, error }, { status, headers });
}

/*
 * POST /api/chat — one question to the user's library, answered as a UI message stream.
 * Order: session → body → per-user rate limit → daily quota → thread ownership → retrieval + stream.
 * The client sends only its newest message; history is loaded from the database.
 */
export async function POST(request: Request) {
  const user = await requireUserApi();
  if (!user) return failure(401, "unauthorized", "Sign in to chat with your library.");

  const body = chatRequestSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return failure(400, "invalid_request", "That message couldn't be read. Try again.");

  const limit = await hitRateLimit(`chat:${user.id}`, RATE_LIMIT_PER_MINUTE, 60);
  if (!limit.allowed) {
    const retryAfter = Math.max(1, Math.ceil((limit.resetAt.getTime() - Date.now()) / 1000));
    return failure(429, "rate_limited", "You're asking very fast. Wait a few seconds and try again.", { "Retry-After": String(retryAfter) });
  }

  const reservation = await reserveQuota({ userId: user.id, op: "chat", channel: "web" });
  if (!reservation.ok) {
    return failure(429, "quota_exceeded", `You've used all ${reservation.limit} questions for today. They reset at midnight UTC.`);
  }

  try {
    return await answer(user.id, body.data, reservation.eventId, request.signal);
  } catch (error) {
    const mapped = aiFailure(error, "chat");
    await finishUsage(reservation.eventId, { status: "error", errorCode: mapped.code });
    return failure(503, mapped.code, mapped.message);
  }
}

async function answer(userId: string, body: ChatRequest, usageEventId: string, abortSignal: AbortSignal): Promise<Response> {
  const question: ChatUIMessage = body.message;
  const questionText = body.message.parts[0]?.text ?? "";
  const claim = await claimThread(userId, body.threadId, questionText);
  if (claim === "forbidden") {
    await finishUsage(usageEventId, { status: "error", errorCode: "not_found" });
    return failure(404, "not_found", "That conversation doesn't exist.");
  }
  const history = claim === "created" ? [] : ((await loadThreadMessages(userId, body.threadId)) ?? []);
  await saveChatMessage(body.threadId, question);
  return streamAnswer({ userId, threadId: body.threadId, history: history.filter((message) => message.id !== question.id), question, usageEventId, abortSignal });
}
