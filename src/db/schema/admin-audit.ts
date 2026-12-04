import { index, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";

export const ADMIN_AUDIT_ACTIONS = ["user.ban", "user.unban", "maintenance.daily"] as const;

export type AdminAuditAction = (typeof ADMIN_AUDIT_ACTIONS)[number];

export type AdminAuditMeta = Record<string, string | number | boolean | null>;

/**
 * SOURCE OF TRUTH KEYWORDS: admin_audit, audit log, admin actions, ban history, AdminAuditAction, system actor, maintenance log
 * WHAT:  One row per admin or system action: who did it (null actor = the system), what, to whom, why.
 * WHY:   Bans and scheduled maintenance change other people's data; an append-only trail answers
 *        "who banned this user and why" and proves the daily cron ran. Actors and targets are kept as
 *        nullable FKs so deleting a user never deletes the history about them.
 * WHERE: src/server/admin/audit.ts writes and reads it; /admin/audit and /admin/users/[id] show it.
 */
export const adminAudit = pgTable(
  "admin_audit",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    action: text("action", { enum: ADMIN_AUDIT_ACTIONS }).notNull(),
    targetUserId: text("target_user_id").references(() => user.id, { onDelete: "set null" }),
    reason: text("reason"),
    meta: jsonb("meta").$type<AdminAuditMeta>(),
  },
  (t) => [index("admin_audit_at_idx").on(t.at), index("admin_audit_target_at_idx").on(t.targetUserId, t.at)],
);

export type AdminAuditRow = typeof adminAudit.$inferSelect;
