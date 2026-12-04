"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { httpUrl } from "@/lib/validation";
import { requireUser } from "@/server/session";
import { getShareState, shareSummary, unshareSummary, type ShareState } from "@/server/sharing";
import { deleteSummary, summarizeArticle, type SummarizeResult } from "@/server/summaries";

const summaryId = z.string().uuid();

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
  const parsed = summaryId.safeParse(id);
  if (!parsed.success) return;
  await deleteSummary(user.id, parsed.data);
  revalidatePath("/app");
}

export async function shareStateAction(id: string): Promise<ShareState | null> {
  const user = await requireUser();
  const parsed = summaryId.safeParse(id);
  return parsed.success ? getShareState(user.id, parsed.data) : null;
}

export async function shareSummaryAction(id: string): Promise<ShareState | null> {
  const user = await requireUser();
  const parsed = summaryId.safeParse(id);
  if (!parsed.success) return null;
  const state = await shareSummary(user.id, parsed.data);
  revalidatePath("/app");
  return state;
}

export async function unshareSummaryAction(id: string): Promise<ShareState | null> {
  const user = await requireUser();
  const parsed = summaryId.safeParse(id);
  if (!parsed.success) return null;
  const state = await unshareSummary(user.id, parsed.data);
  revalidatePath("/app");
  return state;
}
