import Link from "next/link";

/**
 * SOURCE OF TRUTH KEYWORDS: UserIdentity, avatar initials, user name and email cell, link to user detail
 * WHAT:  An initials avatar with name and email, linking to the admin user detail page.
 * WHERE: /admin/users, /admin/audit.
 */
export function UserIdentity({ id, name, email }: { id: string; name: string; email: string }) {
  const initials = name
    .split(" ")
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <Link href={`/admin/users/${id}`} className="group flex min-w-0 items-center gap-3">
      <span
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-raised text-xs font-semibold text-muted ring-1 ring-border"
        aria-hidden
      >
        {initials || "?"}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate font-medium group-hover:text-brand">{name}</span>
        <span className="truncate text-xs text-subtle">{email}</span>
      </span>
    </Link>
  );
}
