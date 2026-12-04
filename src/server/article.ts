import "server-only";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { Readability } from "@mozilla/readability";
import { parseHTML } from "linkedom";

/**
 * SOURCE OF TRUTH KEYWORDS: fetchArticle, article extraction, Readability, SSRF guard, readable text, page fetch, safeFetch
 * WHAT:  Downloads a public web page and extracts its readable title and text.
 * WHY:   Users paste arbitrary links, so the fetch must refuse private/internal addresses (checked on every
 *        redirect hop), cap size and time, and hand the model only the article text, not menus and ads.
 * WHERE: src/server/summaries.ts; safeFetch is reused by feeds and webhooks.
 */
const DEFAULT_MAX_BYTES = 2_000_000;
const MAX_REDIRECTS = 5;
const DEFAULT_TIMEOUT_MS = 15_000;
const MIN_TEXT_LENGTH = 200;
const USER_AGENT = "Mozilla/5.0 (compatible; SumzAI/1.0; +https://sumz.roobi.dev)";

export type FetchFailureCode = "unsafe_url" | "fetch_failed" | "not_html" | "no_text";
export type FetchFailure = { ok: false; code: FetchFailureCode; error: string };

export type ArticleResult =
  | { ok: true; title: string | null; text: string; finalUrl: string; fetchMs: number; extractMs: number }
  | FetchFailure;

export type SafeFetchOptions = {
  accept: string;
  maxBytes?: number;
  timeoutMs?: number;
  followRedirects?: boolean;
  method?: "GET" | "POST";
  headers?: Record<string, string>;
  body?: string;
  /** Skips the public-address check. Only the dev-only webhook escape hatch may set this. */
  allowPrivateNetwork?: boolean;
};

export type SafeFetchResult = { ok: true; response: Response; finalUrl: URL } | FetchFailure;

function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split(".").map(Number);
  const [a = 0, b = 0] = parts;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

function isPrivateAddress(ip: string): boolean {
  if (isIP(ip) === 4) return isPrivateIPv4(ip);
  const v6 = ip.toLowerCase();
  const mapped = v6.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped?.[1]) return isPrivateIPv4(mapped[1]);
  return (
    v6 === "::" ||
    v6 === "::1" ||
    v6.startsWith("fc") ||
    v6.startsWith("fd") ||
    v6.startsWith("fe8") ||
    v6.startsWith("fe9") ||
    v6.startsWith("fea") ||
    v6.startsWith("feb") ||
    v6.startsWith("ff")
  );
}

/**
 * SOURCE OF TRUTH KEYWORDS: isPublicUrl, assertPublicUrl, SSRF guard, private address, DNS check
 * WHAT:  True only for http(s) URLs on ports 80/443 whose every DNS answer is a public address.
 * WHY:   Every outbound fetch of a user-supplied URL (articles, feeds, webhooks) must pass this check.
 * WHERE: safeFetch() below; webhook endpoint validation.
 */
export async function isPublicUrl(url: URL): Promise<boolean> {
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  if (url.port && url.port !== "80" && url.port !== "443") return false;
  if (url.username || url.password) return false;
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".internal")) return false;
  try {
    const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
    return addresses.length > 0 && addresses.every((a) => !isPrivateAddress(a.address));
  } catch {
    return false;
  }
}

export async function readCapped(response: Response, maxBytes = DEFAULT_MAX_BYTES): Promise<string | null> {
  if (!response.body) return null;
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      break;
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

/**
 * SOURCE OF TRUTH KEYWORDS: safeFetch, outbound fetch, SSRF-safe fetch, redirect check, fetch timeout
 * WHAT:  Fetches a user-supplied URL with the address check on every redirect hop, a timeout and no cache.
 * WHY:   One guarded fetch for articles, RSS feeds and webhook deliveries, so none of them can be pointed
 *        at internal services. Webhooks pass followRedirects: false.
 * WHERE: fetchArticle() below, src/server/imports (feeds), src/server/webhooks (deliveries).
 */
export async function safeFetch(rawUrl: string | URL, options: SafeFetchOptions): Promise<SafeFetchResult> {
  const signal = AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  let current: URL;
  try {
    current = new URL(rawUrl);
  } catch {
    return { ok: false, code: "unsafe_url", error: "That isn't a valid link." };
  }
  const hops = options.followRedirects === false ? 0 : MAX_REDIRECTS;
  try {
    for (let hop = 0; hop <= hops; hop++) {
      if (!options.allowPrivateNetwork && !(await isPublicUrl(current))) {
        return { ok: false, code: "unsafe_url", error: "That link points to a private or unsupported address." };
      }
      const response = await fetch(current, {
        method: options.method ?? "GET",
        redirect: "manual",
        signal,
        cache: "no-store",
        body: options.body,
        headers: { "user-agent": USER_AGENT, accept: options.accept, ...options.headers },
      });
      const location = response.headers.get("location");
      const isRedirect = response.status >= 300 && response.status < 400 && location;
      if (!isRedirect || options.followRedirects === false) return { ok: true, response, finalUrl: current };
      current = new URL(location, current);
    }
  } catch {
    return { ok: false, code: "fetch_failed", error: "That page took too long to load or couldn't be reached." };
  }
  return { ok: false, code: "fetch_failed", error: "That link redirects too many times." };
}

export async function fetchArticle(rawUrl: string): Promise<ArticleResult> {
  const fetchStarted = performance.now();
  const fetched = await safeFetch(rawUrl, { accept: "text/html,application/xhtml+xml" });
  if (!fetched.ok) return fetched;
  const { response, finalUrl } = fetched;

  if (!response.ok) {
    return { ok: false, code: "fetch_failed", error: `That page returned an error (${response.status}). It may be private or paywalled.` };
  }
  const type = response.headers.get("content-type") ?? "";
  if (!type.includes("html")) {
    return { ok: false, code: "not_html", error: "That link isn't a web page. Paste a link to an article." };
  }

  let html: string | null;
  try {
    html = await readCapped(response);
  } catch {
    return { ok: false, code: "fetch_failed", error: "That page took too long to load or couldn't be reached." };
  }
  if (!html) return { ok: false, code: "no_text", error: "That page was empty." };
  const fetchMs = Math.round(performance.now() - fetchStarted);

  const extractStarted = performance.now();
  const extracted = extractReadableText(html);
  const extractMs = Math.round(performance.now() - extractStarted);
  if (!extracted) {
    return {
      ok: false,
      code: "no_text",
      error: "We couldn't find article text on that page. It may need a login or load its text with JavaScript.",
    };
  }
  return { ok: true, ...extracted, finalUrl: finalUrl.toString(), fetchMs, extractMs };
}

function extractReadableText(html: string): { title: string | null; text: string } | null {
  const { document } = parseHTML(html);
  const parsed = new Readability(document).parse();
  const text = parsed?.textContent?.replace(/\s+/g, " ").trim() ?? "";
  if (text.length < MIN_TEXT_LENGTH) return null;
  return { title: parsed?.title?.trim() || null, text };
}
