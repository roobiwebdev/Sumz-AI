import "server-only";
import { isAdmin, type SessionUser } from "@/server/session";

/**
 * SOURCE OF TRUTH KEYWORDS: moderationBlockedReason, can ban, cannot ban self, cannot ban admin, moderation rules
 * WHAT:  Why the acting admin may not ban or unban a given user, or null when they may.
 * WHY:   The UI disables the button with this reason; banUserAsAdmin enforces the same rules on the server.
 * WHERE: /admin/users, /admin/users/[id].
 */
export function moderationBlockedReason(actor: SessionUser, target: { id: string; role: string | null }): string | null {
  if (!isAdmin(actor)) return "Only admins can moderate users.";
  if (target.id === actor.id) return "You can't moderate your own account.";
  if (target.role === "admin") return "Admins can't be banned.";
  return null;
}
