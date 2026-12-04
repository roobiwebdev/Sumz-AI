import "server-only";
import { XMLParser } from "fast-xml-parser";
import { parseHTML } from "linkedom";
import { readCapped, safeFetch } from "../article";

const MAX_FEED_BYTES = 2_000_000;
const FEED_TIMEOUT_MS = 15_000;
const MAX_TITLE_LENGTH = 200;
const FEED_ACCEPT = "application/rss+xml, application/atom+xml, application/rdf+xml;q=0.9, application/xml;q=0.8, text/xml;q=0.8";
const FEED_LINK_TYPES = ["application/rss+xml", "application/atom+xml", "application/rdf+xml"];

export type FeedEntry = { url: string; title: string | null; publishedAt: string | null };
export type FeedFailureCode = "unsafe_url" | "fetch_failed" | "not_feed" | "empty_feed";
export type FeedResult =
  | { ok: true; feedUrl: string; title: string | null; entries: FeedEntry[] }
  | { ok: false; code: FeedFailureCode; error: string };

type Fetched = { ok: true; body: string; contentType: string; finalUrl: URL } | { ok: false; code: FeedFailureCode; error: string };

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  isArray: (name) => name === "item" || name === "entry" || name === "link",
  processEntities: { maxEntityCount: 100, maxTotalExpansions: 10_000, maxExpandedLength: 1_000_000 },
});

/**
 * SOURCE OF TRUTH KEYWORDS: fetchFeed, RSS, Atom, RDF, feed parser, fast-xml-parser, feed autodiscovery, newest items
 * WHAT:  Downloads an RSS 2.0, RSS 1.0 (RDF) or Atom feed through the SSRF-safe fetch (2 MB cap) and returns
 *        its newest `limit` article links. A web page URL works too: its <link rel="alternate"> feed is used.
 * WHY:   Feeds are untrusted XML from arbitrary hosts, so the fetch is guarded, entity expansion is capped and
 *        every field is narrowed from `unknown` instead of trusting the parser's shape.
 * WHERE: src/server/imports/create.ts (feed imports and the feed preview).
 */
export async function fetchFeed(rawUrl: string, limit: number): Promise<FeedResult> {
  let fetched = await fetchXml(rawUrl);
  if (fetched.ok && fetched.contentType.includes("html")) {
    const discovered = discoverFeedUrl(fetched.body, fetched.finalUrl);
    if (!discovered) return { ok: false, code: "not_feed", error: "That page doesn't link to an RSS or Atom feed." };
    fetched = await fetchXml(discovered);
  }
  if (!fetched.ok) return fetched;
  const parsed = parseFeed(fetched.body, fetched.finalUrl);
  if (!parsed) return { ok: false, code: "not_feed", error: "That link isn't an RSS or Atom feed we can read." };
  const entries = newestFirst(parsed.entries).slice(0, limit);
  if (entries.length === 0) return { ok: false, code: "empty_feed", error: "That feed has no article links." };
  return { ok: true, feedUrl: fetched.finalUrl.toString(), title: parsed.title, entries };
}

async function fetchXml(url: string | URL): Promise<Fetched> {
  const fetched = await safeFetch(url, { accept: FEED_ACCEPT, timeoutMs: FEED_TIMEOUT_MS });
  if (!fetched.ok) return { ok: false, code: fetched.code === "unsafe_url" ? "unsafe_url" : "fetch_failed", error: fetched.error };
  const { response, finalUrl } = fetched;
  if (!response.ok) return { ok: false, code: "fetch_failed", error: `The feed returned an error (${response.status}).` };
  const declaredLength = Number(response.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_FEED_BYTES) return { ok: false, code: "not_feed", error: "That feed is larger than 2 MB." };
  try {
    const body = await readCapped(response, MAX_FEED_BYTES);
    if (!body) return { ok: false, code: "not_feed", error: "That feed was empty." };
    return { ok: true, body, contentType: (response.headers.get("content-type") ?? "").toLowerCase(), finalUrl };
  } catch {
    return { ok: false, code: "fetch_failed", error: "The feed took too long to load." };
  }
}

function discoverFeedUrl(html: string, base: URL): URL | null {
  const { document } = parseHTML(html);
  for (const link of document.querySelectorAll("link[rel~='alternate'][href]")) {
    const type = (link.getAttribute("type") ?? "").toLowerCase();
    const href = link.getAttribute("href");
    if (href && FEED_LINK_TYPES.includes(type)) return resolve(href, base);
  }
  return null;
}

type ParsedFeed = { title: string | null; entries: FeedEntry[] };

function parseFeed(xml: string, base: URL): ParsedFeed | null {
  let root: unknown;
  try {
    root = parser.parse(xml);
  } catch {
    return null;
  }
  const rss = field(field(root, "rss"), "channel");
  if (isRecord(rss)) return { title: textOf(rss.title), entries: list(rss.item).flatMap((item) => rssEntry(item, base)) };
  const rdf = field(root, "rdf:RDF");
  if (isRecord(rdf)) return { title: textOf(field(rdf.channel, "title")), entries: list(rdf.item).flatMap((item) => rssEntry(item, base)) };
  const atom = field(root, "feed");
  if (isRecord(atom)) return { title: textOf(atom.title), entries: list(atom.entry).flatMap((entry) => atomEntry(entry, base)) };
  return null;
}

function rssEntry(item: unknown, base: URL): FeedEntry[] {
  if (!isRecord(item)) return [];
  const guid = field(item, "guid");
  const guidIsLink = field(guid, "@_isPermaLink") !== "false";
  const href = list(item.link).map(textOf).find(Boolean) ?? (guidIsLink ? textOf(guid) : null);
  return entry(href, item.title, item.pubDate ?? item["dc:date"], base);
}

function atomEntry(item: unknown, base: URL): FeedEntry[] {
  if (!isRecord(item)) return [];
  const links = list(item.link).filter(isRecord);
  const alternate = links.find((link) => (link["@_rel"] ?? "alternate") === "alternate") ?? links[0];
  return entry(textOf(alternate?.["@_href"]), item.title, item.published ?? item.updated, base);
}

function entry(href: string | null, title: unknown, date: unknown, base: URL): FeedEntry[] {
  const url = href ? resolve(href, base) : null;
  if (!url || (url.protocol !== "http:" && url.protocol !== "https:")) return [];
  const timestamp = Date.parse(textOf(date) ?? "");
  return [
    {
      url: url.toString(),
      title: textOf(title)?.slice(0, MAX_TITLE_LENGTH) ?? null,
      publishedAt: Number.isNaN(timestamp) ? null : new Date(timestamp).toISOString(),
    },
  ];
}

function newestFirst(entries: FeedEntry[]): FeedEntry[] {
  if (entries.some((item) => item.publishedAt === null)) return entries;
  return entries.toSorted((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
}

function resolve(href: string, base: URL): URL | null {
  try {
    return new URL(href.trim(), base);
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function field(value: unknown, key: string): unknown {
  return isRecord(value) ? value[key] : undefined;
}

function list(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  return value === undefined || value === null ? [] : [value];
}

function textOf(value: unknown): string | null {
  if (typeof value === "string") return value.trim() || null;
  if (typeof value === "number") return String(value);
  if (isRecord(value)) return textOf(value["#text"]);
  return null;
}
