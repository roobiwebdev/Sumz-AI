import { NextResponse } from "next/server";
import { z } from "zod";
import { enqueueUnindexedSummaries } from "@/server/chat/indexing";
import { isAdmin, requireUserApi } from "@/server/session";

export const dynamic = "force-dynamic";

const querySchema = z.object({ limit: z.coerce.number().int().min(1).max(1000).default(200) });

/*
 * POST /api/chat/reindex?limit=200 — admin-only backfill: queues embedding jobs for summaries that were
 * never indexed. Non-admins get 404 so the endpoint doesn't reveal itself.
 */
export async function POST(request: Request) {
  const user = await requireUserApi();
  if (!user || !isAdmin(user)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const query = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!query.success) return NextResponse.json({ error: "invalid_limit" }, { status: 400 });
  const queued = await enqueueUnindexedSummaries(query.data.limit);
  return NextResponse.json({ queued });
}
