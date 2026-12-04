import "server-only";
import { libraryStatus, listThreads } from "@/server/chat/threads";
import { integrations } from "@/server/env";
import { usageToday } from "@/server/quota";
import { requireUser } from "@/server/session";

/**
 * SOURCE OF TRUTH KEYWORDS: loadChatPageData, chat page data, threads, library status, chat quota
 * WHAT:  Everything both chat pages need besides the thread's own messages.
 * WHY:   /app/chat and /app/chat/[id] render the same workspace; one loader keeps them identical.
 * WHERE: src/app/app/chat/page.tsx, src/app/app/chat/[id]/page.tsx.
 */
export async function loadChatPageData() {
  const user = await requireUser({ next: "/app/chat" });
  const [threads, library, usage] = await Promise.all([listThreads(user.id), libraryStatus(user.id), usageToday(user.id, "chat")]);
  return { userId: user.id, workspace: { threads, library, usage, configured: integrations.summarizer } };
}
