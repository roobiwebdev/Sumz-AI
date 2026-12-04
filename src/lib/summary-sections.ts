/**
 * SOURCE OF TRUTH KEYWORDS: splitSummary, summary sections, Main point, Key facts, Why it matters, labelled summary
 * WHAT:  Splits a stored summary into its three labelled sentences.
 * WHY:   The model writes one sentence per line; older summaries are one paragraph, so they fall back to
 *        Intl.Segmenter. Share pages, the extension, the API and the library all label sentences the same way.
 * WHERE: Summary cards, share page, extension panel, API responses.
 */
export const SECTION_LABELS = ["Main point", "Key facts", "Why it matters"] as const;

export type SummarySection = { label: string; text: string };

export function splitSummary(content: string): SummarySection[] {
  const sentences = byLine(content) ?? bySentence(content);
  return sentences.map((text, index) => ({ label: SECTION_LABELS[index] ?? "More", text }));
}

function byLine(content: string): string[] | null {
  const lines = content
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  return lines.length > 1 ? lines : null;
}

function bySentence(content: string): string[] {
  const segmenter = new Intl.Segmenter(undefined, { granularity: "sentence" });
  const sentences = Array.from(segmenter.segment(content.trim()), (s) => s.segment.trim()).filter(Boolean);
  return sentences.length > 0 ? sentences : [content.trim()];
}
