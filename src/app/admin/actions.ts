"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { BAN_DURATION_VALUES, banDurationDays } from "@/lib/ban-durations";
import { banUserAsAdmin, unbanUserAsAdmin, type ModerationResult } from "@/server/admin/users";
import { requireAdmin } from "@/server/session";

const MAX_REASON_LENGTH = 500;

const banInput = z.object({
  userId: z.string().min(1).max(64),
  reason: z.string().trim().min(3, "Give a short reason (3+ characters).").max(MAX_REASON_LENGTH),
  duration: z.enum(BAN_DURATION_VALUES),
});

const unbanInput = z.object({
  userId: z.string().min(1).max(64),
  reason: z.string().trim().max(MAX_REASON_LENGTH),
});

function invalid(error: z.ZodError): ModerationResult {
  return { ok: false, error: error.issues[0]?.message ?? "Invalid input." };
}

function refreshUserPages(userId: string): void {
  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/admin/audit");
}

export async function banUserAction(input: unknown): Promise<ModerationResult> {
  const actor = await requireAdmin();
  const parsed = banInput.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { userId, reason, duration } = parsed.data;
  const result = await banUserAsAdmin(actor, { userId, reason, durationDays: banDurationDays(duration) });
  if (result.ok) refreshUserPages(parsed.data.userId);
  return result;
}

export async function unbanUserAction(input: unknown): Promise<ModerationResult> {
  const actor = await requireAdmin();
  const parsed = unbanInput.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const result = await unbanUserAsAdmin(actor, parsed.data);
  if (result.ok) refreshUserPages(parsed.data.userId);
  return result;
}
