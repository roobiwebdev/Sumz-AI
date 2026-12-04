import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import type { UserStatus } from "@/server/admin/users";

const STATUS_DISPLAY: Record<UserStatus, { tone: "success" | "danger" | "neutral"; dot: string }> = {
  active: { tone: "success", dot: "bg-success" },
  banned: { tone: "danger", dot: "bg-danger" },
  unverified: { tone: "neutral", dot: "bg-subtle" },
};

/**
 * SOURCE OF TRUTH KEYWORDS: UserStatusBadge, user status pill, banned badge, active, unverified, RoleBadge, PlanBadge
 * WHAT:  Small pills for a user's account status (with a status dot), role and plan.
 * WHERE: /admin/users, /admin/users/[id].
 */
export function UserStatusBadge({ status }: { status: UserStatus }) {
  const display = STATUS_DISPLAY[status];
  return (
    <Badge tone={display.tone} className="capitalize">
      <span className={cn("size-1.5 rounded-full", display.dot)} aria-hidden />
      {status}
    </Badge>
  );
}

export function RoleBadge({ role }: { role: string | null }) {
  return role === "admin" ? <Badge tone="brand">Admin</Badge> : <Badge>User</Badge>;
}

export function PlanBadge({ plan }: { plan: string }) {
  return <Badge>{`${plan.charAt(0).toUpperCase()}${plan.slice(1)} plan`}</Badge>;
}
