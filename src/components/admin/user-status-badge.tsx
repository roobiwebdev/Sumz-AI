import { cn } from "@/lib/cn";
import type { UserStatus } from "@/server/admin/users";

const STYLES: Record<UserStatus, string> = {
  active: "bg-success/10 text-success ring-success/25",
  banned: "bg-danger/10 text-danger ring-danger/30",
  unverified: "bg-surface-raised text-muted ring-border-strong",
};

/**
 * SOURCE OF TRUTH KEYWORDS: UserStatusBadge, user status pill, banned badge, active, unverified, RoleBadge
 * WHAT:  Small pills for a user's account status and role.
 * WHERE: /admin/users, /admin/users/[id].
 */
export function UserStatusBadge({ status }: { status: UserStatus }) {
  return <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium capitalize ring-1", STYLES[status])}>{status}</span>;
}

export function RoleBadge({ role }: { role: string | null }) {
  const admin = role === "admin";
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1",
        admin ? "bg-brand/10 text-brand ring-brand/30" : "text-muted ring-border",
      )}
    >
      {admin ? "Admin" : "User"}
    </span>
  );
}
