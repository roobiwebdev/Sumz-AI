import { z } from "zod";

/**
 * SOURCE OF TRUTH KEYWORDS: httpUrl, url validation, link input, zod schemas, shared validation
 * WHAT:  Shared Zod schemas for input that several entry points accept.
 * WHY:   The web form, public API, extension and import must accept and reject exactly the same links.
 * WHERE: src/app/app/actions.ts, API routes, import parser.
 */
export const httpUrl = z
  .string()
  .trim()
  .url("Enter a full link, starting with https://")
  .refine((value) => /^https?:\/\//i.test(value), "Only http and https links are supported")
  .max(2048);
