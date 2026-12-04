import { httpUrl } from "./validation";
import { normalizeUrl } from "./url-normalize";

export type LinkEntry =
  | { kind: "valid"; url: string; normalizedUrl: string }
  | { kind: "invalid"; text: string; reason: string }
  | { kind: "duplicate"; url: string; normalizedUrl: string; reason: "batch" | "library" };

export type LinkListPreview = {
  entries: LinkEntry[];
  valid: number;
  invalid: number;
  duplicates: number;
  importable: number;
  overLimit: boolean;
};

type UrlLookup = { has(normalizedUrl: string): boolean };

const SCHEME_BOUNDARY = /,(?=[a-z][a-z0-9+.-]*:\/\/)/i;

function tokenize(text: string): string[] {
  return text
    .split(/\s+/)
    .flatMap((chunk) => chunk.split(SCHEME_BOUNDARY))
    .map((token) => token.replace(/^,+|,+$/g, ""))
    .filter(Boolean);
}

function classify(token: string, seen: Set<string>, known: UrlLookup): LinkEntry {
  const parsed = httpUrl.safeParse(token);
  const normalizedUrl = parsed.success ? normalizeUrl(parsed.data) : null;
  if (!parsed.success || !normalizedUrl) {
    return { kind: "invalid", text: token, reason: parsed.error?.issues[0]?.message ?? "That isn't a valid link." };
  }
  if (seen.has(normalizedUrl)) return { kind: "duplicate", url: parsed.data, normalizedUrl, reason: "batch" };
  seen.add(normalizedUrl);
  if (known.has(normalizedUrl)) return { kind: "duplicate", url: parsed.data, normalizedUrl, reason: "library" };
  return { kind: "valid", url: parsed.data, normalizedUrl };
}

/**
 * SOURCE OF TRUTH KEYWORDS: previewLinkList, parse pasted links, import input, invalid lines, duplicate links, IMPORT_MAX_ITEMS
 * WHAT:  Splits pasted text (newlines, spaces or commas) into links and classifies each one as valid,
 *        invalid (with the httpUrl error) or a duplicate of an earlier line or of a link already summarized.
 * WHY:   The form previews exactly what the server will do, and the server re-runs the same function on
 *        the raw text, so the counts the user saw and the import that gets created always match.
 * WHERE: src/components/app/import/link-form.tsx (live preview), src/server/imports/create.ts.
 */
export function previewLinkList(text: string, options: { maxItems: number; known?: UrlLookup }): LinkListPreview {
  const seen = new Set<string>();
  const known = options.known ?? new Set<string>();
  const entries = tokenize(text).map((token) => classify(token, seen, known));
  const count = (kind: LinkEntry["kind"]) => entries.filter((entry) => entry.kind === kind).length;
  const importable = entries.filter(isImportable).length;
  return {
    entries,
    valid: count("valid"),
    invalid: count("invalid"),
    duplicates: count("duplicate"),
    importable,
    overLimit: importable > options.maxItems,
  };
}

/**
 * SOURCE OF TRUTH KEYWORDS: isImportable, import item entry, library duplicate, batch duplicate
 * WHAT:  True for entries that become import items: new links, and library duplicates (stored as skipped).
 * WHY:   Repeats within the same paste are dropped silently; the item limit counts only stored entries.
 * WHERE: previewLinkList() above, src/server/imports/create.ts.
 */
export function isImportable(entry: LinkEntry): entry is ImportableEntry {
  return entry.kind === "valid" || (entry.kind === "duplicate" && entry.reason === "library");
}

export type ImportableEntry = Extract<LinkEntry, { kind: "valid" | "duplicate" }>;
