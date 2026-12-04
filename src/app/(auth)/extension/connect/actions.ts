"use server";

import { connectStateSchema } from "@/lib/extension-contract";
import { connectExtension } from "@/server/extension";
import { requireUser } from "@/server/session";

export type ConnectResult = { ok: true; key: string } | { ok: false; error: string };

/**
 * SOURCE OF TRUTH KEYWORDS: connectExtensionAction, Allow extension, mint extension key, connect flow, server action
 * WHAT:  Mints the signed-in user's "Browser extension" API key and returns it once to the connect page.
 * WHY:   The key travels from this response straight to the extension via postMessage; it is never put in a
 *        URL, stored by the page, or shown again. The state is re-validated so a forged form can't skip it.
 * WHERE: src/components/extension/connect-panel.tsx.
 */
export async function connectExtensionAction(state: string): Promise<ConnectResult> {
  const user = await requireUser();
  if (!connectStateSchema.safeParse(state).success) return { ok: false, error: "This connect link is invalid. Start again from the extension." };
  try {
    return { ok: true, key: await connectExtension(user.id) };
  } catch (error) {
    console.error("[extension connect]", error);
    return { ok: false, error: "We couldn't create a key for the extension. Try again." };
  }
}
