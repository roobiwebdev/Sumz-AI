import "server-only";

const CHARS_PER_TOKEN = 4;
const CHUNK_TOKENS = 800;
const OVERLAP_TOKENS = 100;
const CHUNK_CHARS = CHUNK_TOKENS * CHARS_PER_TOKEN;
const OVERLAP_CHARS = OVERLAP_TOKENS * CHARS_PER_TOKEN;

export type ChunkKind = "summary" | "article";
export type Chunk = { ord: number; kind: ChunkKind; text: string };

const sentenceSegmenter = new Intl.Segmenter("en", { granularity: "sentence" });

/**
 * SOURCE OF TRUTH KEYWORDS: chunkSummary, chunking, overlap, ~800 tokens, sentence split, RAG chunks
 * WHAT:  Splits a saved summary and its article text into ordered chunks of about 800 tokens with
 *        about 100 tokens of overlap, cut on sentence boundaries.
 * WHY:   Small overlapping passages retrieve more precisely than whole articles, and the overlap keeps a
 *        fact that straddles a boundary findable. Tokens are estimated at 4 chars each, which is close
 *        enough for sizing and avoids shipping a tokenizer.
 * WHERE: src/server/chat/indexing.ts.
 */
export function chunkSummary(input: { content: string; articleText: string | null }): Chunk[] {
  const summaryChunk: Chunk = { ord: 0, kind: "summary", text: input.content.trim() };
  const articleChunks = splitIntoChunks(input.articleText ?? "").map((text, index) => ({
    ord: index + 1,
    kind: "article" as const,
    text,
  }));
  return [summaryChunk, ...articleChunks].filter((chunk) => chunk.text.length > 0);
}

function splitIntoChunks(text: string): string[] {
  const sentences = toSentences(text);
  const chunks: string[] = [];
  let current: string[] = [];
  let length = 0;
  for (const sentence of sentences) {
    if (length + sentence.length > CHUNK_CHARS && current.length > 0) {
      chunks.push(current.join(" "));
      current = overlapTail(current);
      length = totalLength(current);
    }
    current.push(sentence);
    length += sentence.length + 1;
  }
  if (current.length > 0) chunks.push(current.join(" "));
  return chunks;
}

function toSentences(text: string): string[] {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized) return [];
  return [...sentenceSegmenter.segment(normalized)].flatMap(({ segment }) => splitOversized(segment.trim())).filter(Boolean);
}

function splitOversized(sentence: string): string[] {
  if (sentence.length <= CHUNK_CHARS) return [sentence];
  const pieces: string[] = [];
  for (let start = 0; start < sentence.length; start += CHUNK_CHARS) pieces.push(sentence.slice(start, start + CHUNK_CHARS));
  return pieces;
}

function overlapTail(sentences: string[]): string[] {
  const tail: string[] = [];
  let length = 0;
  for (let index = sentences.length - 1; index >= 0; index -= 1) {
    const sentence = sentences[index] ?? "";
    if (length + sentence.length > OVERLAP_CHARS) break;
    tail.unshift(sentence);
    length += sentence.length + 1;
  }
  return tail;
}

function totalLength(sentences: string[]): number {
  return sentences.reduce((sum, sentence) => sum + sentence.length + 1, 0);
}
