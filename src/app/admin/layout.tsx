import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/admin-nav";
import { AppShell } from "@/components/app/app-shell";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin · Sumz AI" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  return (
    <AppShell user={user} showAdmin wide>
      <AdminNav />
      {children}
    </AppShell>
  );
}
