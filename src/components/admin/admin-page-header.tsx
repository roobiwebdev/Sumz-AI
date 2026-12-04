import { Shield } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { AdminNav } from "./admin-nav";

/**
 * SOURCE OF TRUTH KEYWORDS: AdminPageHeader, admin page title, admin badge, admin tabs, page actions
 * WHAT:  The top of every admin page: an "Admin" badge with the section tabs, then the shared PageHeader.
 * WHY:   Makes the privileged area obvious and keeps section switching inside the header instead of a
 *        separate bar above it.
 * WHERE: /admin, /admin/users, /admin/users/[id], /admin/audit.
 */
export function AdminPageHeader({ title, description, actions }: { title: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <header className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Badge tone="brand" className="font-mono tracking-wider uppercase">
          <Shield className="size-3.5" aria-hidden />
          Admin
        </Badge>
        <AdminNav />
      </div>
      <PageHeader title={title} description={description} actions={actions} />
    </header>
  );
}
