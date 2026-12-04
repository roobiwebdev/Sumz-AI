import "server-only";
import { randomBytes } from "node:crypto";
import { and, eq, isNull, sql } from "drizzle-orm";
import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import { db, schema } from "@/db";
import { serverEnv } from "./env";

const SLUG_BYTES = 12;
const MINT_ATTEMPTS = 3;
const SHARE_CACHE_SECONDS = 3600;
const UNIQUE_VIOLATION = "23505";
const SLUG_PATTERN = /^[A-Za-z0-9_-]{16}$/;

/**
 * SOURCE OF TRUTH KEYWORDS: ShareState, SharedSummary, share link, share slug, public summary, view count
 * WHAT:  What the owner sees about a share (ShareState) and what a visitor sees (SharedSummary).
 * WHY:   The public shape leaves out the owner, the article text and the counters, so a cached share page
 *        can never leak private data. Dates are ISO strings because the cache stores JSON.
 * WHERE: src/app/app/actions.ts, the library share dialog, /s/[slug] page and images.
 */
export type ShareState = { slug: string | null; url: string | null; sharedAt: string | null; viewCount: number };

export type SharedSummary = { slug: string; url: string; title: string | null; content: string; sharedAt: string };

/**
 * SOURCE OF TRUTH KEYWORDS: shareSummary, unshareSummary, getShareState, getSharedSummary, recordView, invalidateSharedSummary, share pages
 * WHAT:  The share-page service: mint and revoke public links, read a shared summary through the cache,
 *        count views, and drop the cached page when a share ends.
 * WHY:   A slug is 12 random bytes (96 bits) so links can't be guessed. Unsharing nulls the slug and
 *        expires the cache tag at once, so a revoked link 404s on the next request. Resharing mints a new
 *        slug, so an old link never comes back to life.
 * WHERE: src/app/app/actions.ts, src/server/summaries.ts (deleteSummary), /s/[slug], /api/share/[slug]/view.
 */
export async function shareSummary(userId: string, id: string): Promise<ShareState | null> {
  const current = await getShareState(userId, id);
  if (!current || current.slug) return current;
  for (let attempt = 1; attempt <= MINT_ATTEMPTS; attempt++) {
    try {
      return await claimSlug(userId, id, mintSlug());
    } catch (error) {
      if (!isUniqueViolation(error) || attempt === MINT_ATTEMPTS) throw error;
    }
  }
  return null;
}

export async function unshareSummary(userId: string, id: string): Promise<ShareState | null> {
  const current = await getShareState(userId, id);
  if (!current?.slug) return current;
  await db
    .update(schema.summary)
    .set({ shareSlug: null, sharedAt: null })
    .where(and(eq(schema.summary.id, id), eq(schema.summary.userId, userId)));
  invalidateSharedSummary(current.slug);
  return { slug: null, url: null, sharedAt: null, viewCount: current.viewCount };
}

export async function getShareState(userId: string, id: string): Promise<ShareState | null> {
  const [row] = await db
    .select({ slug: schema.summary.shareSlug, sharedAt: schema.summary.sharedAt, viewCount: schema.summary.viewCount })
    .from(schema.summary)
    .where(and(eq(schema.summary.id, id), eq(schema.summary.userId, userId)));
  return row ? toShareState(row) : null;
}

export async function getSharedSummary(slug: string): Promise<SharedSummary | null> {
  if (!isShareSlug(slug)) return null;
  return unstable_cache(() => readSharedSummary(slug), ["shared-summary", slug], {
    tags: [shareTag(slug)],
    revalidate: SHARE_CACHE_SECONDS,
  })();
}

export async function recordView(slug: string): Promise<boolean> {
  if (!isShareSlug(slug)) return false;
  const updated = await db
    .update(schema.summary)
    .set({ viewCount: sql`${schema.summary.viewCount} + 1` })
    .where(eq(schema.summary.shareSlug, slug))
    .returning({ id: schema.summary.id });
  return updated.length > 0;
}

export function invalidateSharedSummary(slug: string): void {
  revalidateTag(shareTag(slug), { expire: 0 });
  revalidatePath(sharePath(slug));
}

export function isShareSlug(value: string): boolean {
  return SLUG_PATTERN.test(value);
}

export function shareUrl(slug: string): string {
  return new URL(sharePath(slug), serverEnv.BETTER_AUTH_URL).toString();
}

async function claimSlug(userId: string, id: string, slug: string): Promise<ShareState | null> {
  const [row] = await db
    .update(schema.summary)
    .set({ shareSlug: slug, sharedAt: new Date() })
    .where(and(eq(schema.summary.id, id), eq(schema.summary.userId, userId), isNull(schema.summary.shareSlug)))
    .returning({ slug: schema.summary.shareSlug, sharedAt: schema.summary.sharedAt, viewCount: schema.summary.viewCount });
  if (!row) return getShareState(userId, id);
  invalidateSharedSummary(slug);
  return toShareState(row);
}

async function readSharedSummary(slug: string): Promise<SharedSummary | null> {
  const [row] = await db
    .select({
      url: schema.summary.url,
      title: schema.summary.title,
      content: schema.summary.content,
      sharedAt: schema.summary.sharedAt,
    })
    .from(schema.summary)
    .where(eq(schema.summary.shareSlug, slug));
  if (!row?.sharedAt) return null;
  return { slug, url: row.url, title: row.title, content: row.content, sharedAt: row.sharedAt.toISOString() };
}

function toShareState(row: { slug: string | null; sharedAt: Date | null; viewCount: number }): ShareState {
  return {
    slug: row.slug,
    url: row.slug ? shareUrl(row.slug) : null,
    sharedAt: row.sharedAt?.toISOString() ?? null,
    viewCount: row.viewCount,
  };
}

function mintSlug(): string {
  return randomBytes(SLUG_BYTES).toString("base64url");
}

function shareTag(slug: string): string {
  return `share:${slug}`;
}

function sharePath(slug: string): string {
  return `/s/${slug}`;
}

function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  if ("code" in error && error.code === UNIQUE_VIOLATION) return true;
  return "cause" in error && isUniqueViolation(error.cause);
}
