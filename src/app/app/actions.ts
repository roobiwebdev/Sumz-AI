"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { httpUrl } from "@/lib/validation";
import { requireUser } from "@/server/session";
import { deleteSummary, summarizeArticle, type SummarizeResult } from "@/server/summaries";

export async function summarizeAction(rawUrl: string): Promise<SummarizeResult> {
  const user = await requireUser();
  const parsed = httpUrl.safeParse(rawUrl);
  if (!parsed.success) return { ok: false, code: "unsafe_url", error: parsed.error.issues[0]?.message ?? "Invalid link" };
  const result = await summarizeArticle({ userId: user.id, channel: "web", url: parsed.data });
  if (result.ok) revalidatePath("/app");
  return result;
}

export async function deleteSummaryAction(id: string): Promise<void> {
  const user = await requireUser();
  const parsed = z.string().uuid().safeParse(id);
  if (!parsed.success) return;
  await deleteSummary(user.id, parsed.data);
  revalidatePath("/app");
}
