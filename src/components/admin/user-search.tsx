import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";

/**
 * SOURCE OF TRUTH KEYWORDS: UserSearch, admin user search, search form, ?q=, email or name filter
 * WHAT:  A GET search form for /admin/users with the icon inside the field; Enter submits.
 * WHY:   A plain form keeps the query in the URL (?q=), works without JS and resets paging to page 1.
 * WHERE: /admin/users.
 */
export function UserSearch({ defaultValue }: { defaultValue: string }) {
  return (
    <form role="search" action="/admin/users" className="relative w-full sm:w-80">
      <label htmlFor="user-search" className="sr-only">
        Search users by email or name
      </label>
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" aria-hidden />
      <Input id="user-search" name="q" type="search" defaultValue={defaultValue} placeholder="Search by email or name" autoComplete="off" className="pl-10" />
    </form>
  );
}
