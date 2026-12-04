"use client";

import { useEffect } from "react";

/**
 * SOURCE OF TRUTH KEYWORDS: ViewBeacon, view count, page view, sessionStorage, once per tab, share analytics
 * WHAT:  Reports one view of a share page per browser tab.
 * WHY:   The page is cached HTML, so views are counted by a client POST. A sessionStorage mark stops reloads
 *        in the same tab from counting again; the server adds a per-IP limit and drops bots.
 * WHERE: src/app/s/[slug]/page.tsx.
 */
export function ViewBeacon({ slug }: { slug: string }) {
  useEffect(() => {
    const key = `sumz:viewed:${slug}`;
    if (readMark(key)) return;
    writeMark(key);
    void fetch(`/api/share/${encodeURIComponent(slug)}/view`, { method: "POST", keepalive: true }).catch(() => undefined);
  }, [slug]);
  return null;
}

function readMark(key: string): boolean {
  try {
    return window.sessionStorage.getItem(key) !== null;
  } catch {
    return false;
  }
}

function writeMark(key: string): void {
  try {
    window.sessionStorage.setItem(key, "1");
  } catch {
    return;
  }
}
