"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { deleteThread } from "@/server/chat/threads";
import { requireUser } from "@/server/session";

export async function deleteThreadAction(threadId: string): Promise<{ ok: boolean }> {
  const user = await requireUser();
  const parsed = z.string().uuid().safeParse(threadId);
  if (!parsed.success) return { ok: false };
  const ok = await deleteThread(user.id, parsed.data);
  revalidatePath("/app/chat");
  return { ok };
}
