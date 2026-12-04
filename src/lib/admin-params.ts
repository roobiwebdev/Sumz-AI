import { z } from "zod";

const MAX_SEARCH_LENGTH = 100;

const pageSchema = z.coerce.number().int().min(1).max(10_000).catch(1);
const searchSchema = z.string().trim().max(MAX_SEARCH_LENGTH).catch("");

/**
 * SOURCE OF TRUTH KEYWORDS: parsePage, parseSearch, admin query params, ?page=, ?q=, searchParams validation
 * WHAT:  Safe parsing of the paging and search query params on admin list pages.
 * WHY:   searchParams are untrusted; bad values fall back to page 1 / no search instead of erroring.
 * WHERE: /admin/users, /admin/audit.
 */
export function parsePage(value: unknown): number {
  return pageSchema.parse(firstValue(value));
}

export function parseSearch(value: unknown): string {
  return searchSchema.parse(firstValue(value) ?? "");
}

function firstValue(value: unknown): unknown {
  return Array.isArray(value) ? value[0] : value;
}
