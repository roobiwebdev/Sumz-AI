import Link from "next/link";
import { cn } from "@/lib/cn";

const AVATAR_TONES = [
  "bg-brand-gradient text-on-brand",
  "bg-brand/15 text-brand ring-1 ring-brand/25",
  "bg-foreground/10 text-foreground ring-1 ring-border-strong",
  "bg-accent/15 text-accent ring-1 ring-accent/25",
] as const;

const AVATAR_SIZES = { sm: "size-9 text-xs", lg: "size-16 text-xl" } as const;

/**
 * SOURCE OF TRUTH KEYWORDS: UserAvatar, UserIdentity, avatar initials, user name and email cell, link to user detail
 * WHAT:  An initials avatar (tone picked from the user id, so it stays stable) and the avatar + name +
 *        email cell that links to the admin user detail page.
 * WHY:   Rows are easier to scan with a face-like anchor; token colors keep both themes readable.
 * WHERE: /admin/users, /admin/users/[id].
 */
export function UserAvatar({ id, name, size = "sm" }: { id: string; name: string; size?: keyof typeof AVATAR_SIZES }) {
  return (
    <span
      aria-hidden
      className={cn("flex shrink-0 items-center justify-center rounded-full font-display font-bold", AVATAR_SIZES[size], AVATAR_TONES[toneIndex(id)])}
    >
      {initialsOf(name)}
    </span>
  );
}

export function UserIdentity({ id, name, email }: { id: string; name: string; email: string }) {
  return (
    <Link href={`/admin/users/${id}`} className="group flex min-w-0 items-center gap-3 rounded-lg">
      <UserAvatar id={id} name={name} />
      <span className="flex min-w-0 flex-col">
        <span className="truncate font-medium transition-colors group-hover:text-brand">{name}</span>
        <span className="truncate text-xs text-muted">{email}</span>
      </span>
    </Link>
  );
}

function initialsOf(name: string): string {
  const initials = name
    .split(" ")
    .map((part) => part[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return initials || "?";
}

function toneIndex(id: string): number {
  const hash = [...id].reduce((total, character) => total + character.charCodeAt(0), 0);
  return hash % AVATAR_TONES.length;
}
