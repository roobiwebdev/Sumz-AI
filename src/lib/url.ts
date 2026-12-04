/**
 * SOURCE OF TRUTH KEYWORDS: hostnameOf, displayHost, domain, source domain, url host, strip www
 * WHAT:  Reads the bare host of a link ("www.example.com" becomes "example.com").
 * WHY:   The library, share page, OG images and usage ledger all show or store the same domain, so they
 *        must parse it the same way. Safe for both server and browser code.
 * WHERE: src/server/telemetry.ts (domainOf), library cards, /s/[slug] page and images.
 */
export function hostnameOf(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

export function displayHost(url: string): string {
  return hostnameOf(url) ?? url;
}
