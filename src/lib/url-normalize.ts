const TRACKING_PARAMS = new Set(["fbclid", "gclid", "ref"]);
const TRACKING_PREFIX = "utm_";

function isTrackingParam(name: string): boolean {
  const key = name.toLowerCase();
  return key.startsWith(TRACKING_PREFIX) || TRACKING_PARAMS.has(key);
}

function compareParams([a, aValue]: [string, string], [b, bValue]: [string, string]): number {
  const left = `${a}=${aValue}`;
  const right = `${b}=${bValue}`;
  return left < right ? -1 : left > right ? 1 : 0;
}

function trimTrailingSlash(pathname: string): string {
  return pathname.length > 1 ? pathname.replace(/\/+$/, "") || "/" : pathname;
}

/**
 * SOURCE OF TRUTH KEYWORDS: normalizeUrl, url normalisation, canonical url, dedupe key, tracking params, utm, fbclid
 * WHAT:  Turns a link into the key used to spot duplicates: lowercase scheme and host (the URL parser does
 *        this, and drops default ports), no fragment, no tracking params (utm_*, fbclid, gclid, ref), the
 *        remaining params sorted, and no trailing slash except on the root path. Returns null if unparsable.
 * WHY:   The same article is shared with different campaign tags and anchors; without one key every copy
 *        would be summarized (and charged) again. The host is kept as-is (www is a different origin).
 *        Pure and dependency-free so the import form can preview duplicates in the browser.
 * WHERE: src/lib/import-input.ts (client preview), src/server/imports/* (authoritative dedupe).
 */
export function normalizeUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  url.hash = "";
  const kept = [...url.searchParams.entries()].filter(([name]) => !isTrackingParam(name));
  kept.sort(compareParams);
  url.search = new URLSearchParams(kept).toString();
  url.pathname = trimTrailingSlash(url.pathname);
  return url.toString();
}
