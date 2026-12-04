import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "./auth";

/**
 * SOURCE OF TRUTH KEYWORDS: getSession, requireUser, requireUserApi, requireAdmin, session check, protected page, isAdmin
 * WHAT:  Reads the current session on the server. requireUser() redirects to sign-in, requireUserApi()
 *        returns null for route handlers to answer 401, requireAdmin() 404s for anyone but admins.
 * WHY:   The one security checkpoint for pages, server actions and route handlers. proxy.ts only does a
 *        fast cookie check for redirects; these functions verify the session. Admin pages 404 rather than
 *        403 so they don't reveal that they exist.
 * WHERE: src/app/app/*, src/app/admin/*, src/app/(auth)/*, src/app/api/* (session routes).
 */
export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

export type SessionUser = NonNullable<Awaited<ReturnType<typeof getSession>>>["user"];

export async function requireUser(options: { next?: string } = {}): Promise<SessionUser> {
  const session = await getSession();
  if (!session) redirect(options.next ? `/sign-in?next=${encodeURIComponent(options.next)}` : "/sign-in");
  return session.user;
}

export async function requireUserApi(): Promise<SessionUser | null> {
  const session = await getSession();
  return session?.user ?? null;
}

export function isAdmin(user: SessionUser): boolean {
  return user.role === "admin";
}

export async function requireAdmin(): Promise<SessionUser> {
  const session = await getSession();
  if (!session || !isAdmin(session.user)) notFound();
  return session.user;
}
