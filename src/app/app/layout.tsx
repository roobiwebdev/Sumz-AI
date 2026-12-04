import type { Metadata } from "next";
import { AppShell } from "@/components/app/app-shell";
import { isAdmin, requireUser } from "@/server/session";

export const metadata: Metadata = { title: { default: "Your library", template: "%s · Sumz AI" } };

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser({ next: "/app" });
  return (
    <AppShell user={user} showAdmin={isAdmin(user)}>
      {children}
    </AppShell>
  );
}
