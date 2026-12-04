const BOT_PATTERN =
  /bot|crawl|spider|slurp|preview|fetch|facebookexternalhit|embedly|whatsapp|telegram|discord|slack|headless|lighthouse|curl|wget|python|httpclient|axios|node-fetch|go-http/i;

/**
 * SOURCE OF TRUTH KEYWORDS: isBot, bot detection, crawler, link preview, user agent, unfurl
 * WHAT:  Says whether a user-agent looks like a crawler, link unfurler or script rather than a person.
 * WHY:   Share-page view counts should count readers. A missing user-agent counts as a bot too.
 * WHERE: src/app/api/share/[slug]/view/route.ts.
 */
export function isBot(userAgent: string | null): boolean {
  return !userAgent || BOT_PATTERN.test(userAgent);
}
