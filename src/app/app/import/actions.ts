"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { httpUrl } from "@/lib/validation";
import { requireUser } from "@/server/session";
import { cancelImport, retryFailedImportItems } from "@/server/imports/control";
import { createFeedImport, createLinkImport, previewFeedImport, type CreateImportResult, type FeedPreview } from "@/server/imports/create";

const MAX_PASTE_CHARS = 200_000;
const linkText = z.string().max(MAX_PASTE_CHARS, "That's too much text. Paste fewer links.");
const feedRequest = z.object({ feedUrl: httpUrl, limit: z.number().int().min(1).max(100) });
const importId = z.string().uuid();

function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Invalid input";
}

export async function createLinkImportAction(text: string): Promise<CreateImportResult> {
  const user = await requireUser();
  const parsed = linkText.safeParse(text);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const result = await createLinkImport(user.id, parsed.data);
  if (result.ok) revalidatePath("/app/import");
  return result;
}

export async function previewFeedAction(input: { feedUrl: string; limit: number }): Promise<FeedPreview> {
  const user = await requireUser();
  const parsed = feedRequest.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  return previewFeedImport(user.id, parsed.data.feedUrl, parsed.data.limit);
}

export async function createFeedImportAction(input: { feedUrl: string; limit: number }): Promise<CreateImportResult> {
  const user = await requireUser();
  const parsed = feedRequest.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const result = await createFeedImport(user.id, parsed.data.feedUrl, parsed.data.limit);
  if (result.ok) revalidatePath("/app/import");
  return result;
}

export async function cancelImportAction(id: string): Promise<boolean> {
  const user = await requireUser();
  const parsed = importId.safeParse(id);
  if (!parsed.success) return false;
  return cancelImport(user.id, parsed.data);
}

export async function retryFailedAction(id: string): Promise<number> {
  const user = await requireUser();
  const parsed = importId.safeParse(id);
  if (!parsed.success) return 0;
  return retryFailedImportItems(user.id, parsed.data);
}
