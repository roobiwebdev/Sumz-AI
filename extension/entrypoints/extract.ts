import { Readability } from "@mozilla/readability";
import { EXTENSION_MAX_TEXT_CHARS } from "../lib/contract";

const MIN_ARTICLE_CHARS = 200;

export type ExtractedPage = { url: string; title: string; text: string | null };

/**
 * Injected into the tab on demand. Runs Readability on a copy of the live DOM, so it sees what the user sees,
 * including pages behind a login or paywall. Returns null text when there's no readable article.
 */
export default defineUnlistedScript((): ExtractedPage => {
  const page = { url: location.href, title: document.title };
  try {
    const article = new Readability(snapshot()).parse();
    const text = normalize(article?.textContent ?? "");
    return { ...page, title: article?.title?.trim() || page.title, text: text.length >= MIN_ARTICLE_CHARS ? text.slice(0, EXTENSION_MAX_TEXT_CHARS) : null };
  } catch {
    return { ...page, text: null };
  }
});

function snapshot(): Document {
  return new DOMParser().parseFromString(document.documentElement.outerHTML, "text/html");
}

function normalize(text: string): string {
  return text
    .replace(/[ \t ]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim();
}
