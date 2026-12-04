import "server-only";
import { count, desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db, schema } from "@/db";
import type { AdminAuditAction, AdminAuditMeta } from "@/db/schema";

export type AuditEntryInput = {
  actorId: string | null;
  action: AdminAuditAction;
  targetUserId?: string | null;
  reason?: string | null;
  meta?: AdminAuditMeta;
};

/**
 * SOURCE OF TRUTH KEYWORDS: recordAudit, listAudit, admin audit log, ban history, AuditEntry, system actor
 * WHAT:  Appends an admin_audit row and reads the trail back with actor and target emails.
 * WHY:   Every admin action and scheduled maintenance run goes through recordAudit, so the /admin/audit
 *        page is complete. A null actor means the system (cron) did it.
 * WHERE: src/app/admin/actions.ts, src/server/admin/maintenance.ts, /admin/audit, /admin/users/[id].
 */
export async function recordAudit(entry: AuditEntryInput): Promise<void> {
  await db.insert(schema.adminAudit).values({
    actorId: entry.actorId,
    action: entry.action,
    targetUserId: entry.targetUserId ?? null,
    reason: entry.reason ?? null,
    meta: entry.meta ?? null,
  });
}

const actor = alias(schema.user, "actor");
const target = alias(schema.user, "target");

function auditSelect() {
  return db
    .select({
      id: schema.adminAudit.id,
      at: schema.adminAudit.at,
      action: schema.adminAudit.action,
      reason: schema.adminAudit.reason,
      meta: schema.adminAudit.meta,
      actorId: schema.adminAudit.actorId,
      actorEmail: actor.email,
      targetUserId: schema.adminAudit.targetUserId,
      targetEmail: target.email,
    })
    .from(schema.adminAudit)
    .leftJoin(actor, eq(actor.id, schema.adminAudit.actorId))
    .leftJoin(target, eq(target.id, schema.adminAudit.targetUserId));
}

export type AuditEntry = Awaited<ReturnType<typeof listAuditForUser>>[number];

export async function listAudit(page: { offset: number; limit: number }): Promise<{ entries: AuditEntry[]; total: number }> {
  const [entries, totals] = await Promise.all([
    auditSelect().orderBy(desc(schema.adminAudit.at)).limit(page.limit).offset(page.offset),
    db.select({ value: count() }).from(schema.adminAudit),
  ]);
  return { entries, total: totals[0]?.value ?? 0 };
}

export async function listAuditForUser(userId: string, limit: number) {
  return auditSelect().where(eq(schema.adminAudit.targetUserId, userId)).orderBy(desc(schema.adminAudit.at)).limit(limit);
}
