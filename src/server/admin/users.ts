import "server-only";
import { count, desc, eq, sql, type SQL } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";
import { db, schema } from "@/db";
import { auth } from "@/server/auth";
import { startOfUtcDay } from "@/server/quota";
import { isAdmin, type SessionUser } from "@/server/session";
import { listAuditForUser, recordAudit } from "./audit";
import { queryRows, sqlDate, sqlNullableDate, sqlNumber } from "./sql";

export const USERS_PAGE_SIZE = 20;
const SPEND_WINDOW_DAYS = 30;
const RECENT_EVENTS = 25;
const BAN_HISTORY = 20;
const SECONDS_PER_DAY = 86_400;

const adminUserRow = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  image: z.string().nullable(),
  role: z.string().nullable(),
  plan: z.string(),
  emailVerified: z.boolean(),
  banned: z.boolean().nullable(),
  banReason: z.string().nullable(),
  banExpires: sqlNullableDate,
  createdAt: sqlDate,
  summaries: sqlNumber,
  lastActiveAt: sqlNullableDate,
  usedToday: sqlNumber,
  spend30dMicros: sqlNumber,
});

export type UserStatus = "active" | "banned" | "unverified";

/**
 * SOURCE OF TRUTH KEYWORDS: AdminUser, listAdminUsers, user search, users table, summaries count, last active, spend 30d, UserStatus
 * WHAT:  A page of users (searched by email or name) with their plan, role, status and usage numbers.
 * WHY:   Per-row correlated subqueries run only for the 20 rows on the page and each one hits an index
 *        (summary_user_created_idx, usage_event_user_at_idx, session_userId_idx), so the page stays fast as
 *        the ledger grows. Timestamps without a zone are read as UTC.
 * WHERE: /admin/users, /admin/users/[id].
 */
export type AdminUser = z.infer<typeof adminUserRow> & { status: UserStatus };

function selectAdminUsers(where: SQL, page: { limit: number; offset: number }) {
  const spendSince = new Date(Date.now() - SPEND_WINDOW_DAYS * SECONDS_PER_DAY * 1000).toISOString();
  return queryRows(
    sql`select u.id as "id", u.name as "name", u.email as "email", u.image as "image", u.role as "role",
          u.plan as "plan", u.email_verified as "emailVerified", u.banned as "banned", u.ban_reason as "banReason",
          u.ban_expires at time zone 'UTC' as "banExpires", u.created_at at time zone 'UTC' as "createdAt",
          (select count(*) from summary s where s.user_id = u.id) as "summaries",
          greatest(
            (select max(se.updated_at) at time zone 'UTC' from session se where se.user_id = u.id),
            (select max(e.at) from usage_event e where e.user_id = u.id)
          ) as "lastActiveAt",
          (select count(*) from usage_event e where e.user_id = u.id and e.op = 'summarize'
             and e.status in ('pending', 'ok') and e.at >= ${startOfUtcDay().toISOString()}::timestamptz) as "usedToday",
          (select coalesce(sum(e.cost_micros), 0) from usage_event e where e.user_id = u.id
             and e.at >= ${spendSince}::timestamptz) as "spend30dMicros"
        from "user" u
        where ${where}
        order by u.created_at desc, u.id
        limit ${page.limit} offset ${page.offset}`,
    adminUserRow,
  ).then((rows) => rows.map(withStatus));
}

function withStatus(row: z.infer<typeof adminUserRow>): AdminUser {
  return { ...row, status: userStatus(row) };
}

function userStatus(row: { banned: boolean | null; banExpires: Date | null; emailVerified: boolean }): UserStatus {
  if (row.banned && (!row.banExpires || row.banExpires.getTime() > Date.now())) return "banned";
  return row.emailVerified ? "active" : "unverified";
}

function searchFilter(search: string): SQL {
  if (!search) return sql`true`;
  const pattern = `%${search.replace(/[\\%_]/g, (match) => `\\${match}`)}%`;
  return sql`(u.email ilike ${pattern} or u.name ilike ${pattern})`;
}

export async function listAdminUsers(input: { search: string; page: number }): Promise<{ users: AdminUser[]; total: number }> {
  const where = searchFilter(input.search);
  const [users, totals] = await Promise.all([
    selectAdminUsers(where, { limit: USERS_PAGE_SIZE, offset: (input.page - 1) * USERS_PAGE_SIZE }),
    queryRows(sql`select count(*) as "total" from "user" u where ${where}`, z.object({ total: sqlNumber })),
  ]);
  return { users, total: totals[0]?.total ?? 0 };
}

/**
 * SOURCE OF TRUTH KEYWORDS: getAdminUserDetail, user detail, recent usage events, summaries by source, api key count
 * WHAT:  One user's profile row plus recent ledger events, summaries per channel, API key count and
 *        the admin actions taken on them.
 * WHERE: /admin/users/[id].
 */
export async function getAdminUserDetail(userId: string) {
  const [users, recentEvents, bySource, keyCounts, banHistory] = await Promise.all([
    selectAdminUsers(sql`u.id = ${userId}`, { limit: 1, offset: 0 }),
    db
      .select({
        id: schema.usageEvent.id,
        at: schema.usageEvent.at,
        op: schema.usageEvent.op,
        channel: schema.usageEvent.channel,
        status: schema.usageEvent.status,
        errorCode: schema.usageEvent.errorCode,
        domain: schema.usageEvent.domain,
        costMicros: schema.usageEvent.costMicros,
        totalMs: schema.usageEvent.totalMs,
      })
      .from(schema.usageEvent)
      .where(eq(schema.usageEvent.userId, userId))
      .orderBy(desc(schema.usageEvent.at))
      .limit(RECENT_EVENTS),
    db
      .select({ source: schema.summary.source, count: count() })
      .from(schema.summary)
      .where(eq(schema.summary.userId, userId))
      .groupBy(schema.summary.source)
      .orderBy(desc(count())),
    db.select({ value: count() }).from(schema.apikey).where(eq(schema.apikey.referenceId, userId)),
    listAuditForUser(userId, BAN_HISTORY),
  ]);
  const user = users[0];
  if (!user) return null;
  return { user, recentEvents, bySource, apiKeys: keyCounts[0]?.value ?? 0, banHistory };
}

export type AdminUserDetail = NonNullable<Awaited<ReturnType<typeof getAdminUserDetail>>>;

export type ModerationResult = { ok: true } | { ok: false; error: string };

async function moderatableTarget(actor: SessionUser, targetId: string): Promise<ModerationResult> {
  if (targetId === actor.id) return { ok: false, error: "You can't moderate your own account." };
  const [target] = await db.select({ role: schema.user.role }).from(schema.user).where(eq(schema.user.id, targetId));
  if (!target) return { ok: false, error: "That user no longer exists." };
  if (target.role === "admin") return { ok: false, error: "Admins can't be banned. Remove their admin role first." };
  return { ok: true };
}

/**
 * SOURCE OF TRUTH KEYWORDS: banUserAsAdmin, unbanUserAsAdmin, ban user, unban user, suspend account, revoke sessions, moderation
 * WHAT:  Bans (with a reason and optional duration) or unbans a user through Better Auth's admin API,
 *        then records the action in admin_audit.
 * WHY:   Better Auth's banUser sets the ban fields and deletes every session in one call, and its session
 *        hook blocks new sign-ins, so a ban takes effect immediately. API keys stop working too because
 *        requireApiUser checks the ban. Admins and the acting admin can't be banned, checked here and
 *        not only in the UI.
 * WHERE: src/app/admin/actions.ts.
 */
export async function banUserAsAdmin(
  actor: SessionUser,
  input: { userId: string; reason: string; durationDays: number | null },
): Promise<ModerationResult> {
  if (!isAdmin(actor)) return { ok: false, error: "Not allowed." };
  const allowed = await moderatableTarget(actor, input.userId);
  if (!allowed.ok) return allowed;
  const requestHeaders = await headers();
  const banned = await attempt(() =>
    auth.api.banUser({
      headers: requestHeaders,
      body: {
        userId: input.userId,
        banReason: input.reason,
        banExpiresIn: input.durationDays ? input.durationDays * SECONDS_PER_DAY : undefined,
      },
    }),
  );
  if (!banned.ok) return banned;
  await recordAudit({
    actorId: actor.id,
    action: "user.ban",
    targetUserId: input.userId,
    reason: input.reason,
    meta: { durationDays: input.durationDays },
  });
  return { ok: true };
}

export async function unbanUserAsAdmin(actor: SessionUser, input: { userId: string; reason: string }): Promise<ModerationResult> {
  if (!isAdmin(actor)) return { ok: false, error: "Not allowed." };
  const allowed = await moderatableTarget(actor, input.userId);
  if (!allowed.ok) return allowed;
  const requestHeaders = await headers();
  const unbanned = await attempt(() => auth.api.unbanUser({ headers: requestHeaders, body: { userId: input.userId } }));
  if (!unbanned.ok) return unbanned;
  await recordAudit({ actorId: actor.id, action: "user.unban", targetUserId: input.userId, reason: input.reason || null });
  return { ok: true };
}

async function attempt(call: () => Promise<unknown>): Promise<ModerationResult> {
  try {
    await call();
    return { ok: true };
  } catch (error) {
    console.error("[admin] moderation call failed", error);
    return { ok: false, error: error instanceof Error ? error.message : "The change could not be saved." };
  }
}
