import "server-only";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { embedTexts } from "./indexing";

const RRF_K = 60;
const CANDIDATES_PER_LIST = 40;
const MAX_CHUNKS_PER_SUMMARY = 2;
const MAX_QUERY_TERMS = 24;

const hitSchema = z.object({
  chunk_id: z.string(),
  summary_id: z.string(),
  kind: z.enum(["summary", "article"]),
  text: z.string(),
  title: z.string().nullable(),
  url: z.string(),
  score: z.coerce.number(),
});

export type LibraryHit = { chunkId: string; summaryId: string; kind: "summary" | "article"; text: string; title: string | null; url: string; score: number };

/**
 * SOURCE OF TRUTH KEYWORDS: searchLibrary, hybrid search, reciprocal rank fusion, RRF, pgvector, full-text, retrieval
 * WHAT:  Finds the user's most relevant chunks for a question: a cosine-distance list and a full-text list
 *        are fused with Reciprocal Rank Fusion (k=60), keeping at most 2 chunks per summary.
 * WHY:   Vectors catch paraphrases, full-text catches exact names and numbers; RRF merges them without
 *        tuning score scales. BOTH candidate lists filter by user_id, so one user's library can never
 *        leak into another's answer. Iterative HNSW scan keeps the vector list full despite that filter.
 * WHERE: src/server/chat/answer.ts (chat route).
 */
export async function searchLibrary(userId: string, query: string, k = 8): Promise<LibraryHit[]> {
  const [embedding] = await embedTexts([query], { userId, channel: "web" });
  if (!embedding) return [];
  const rows = await db.transaction(async (tx) => {
    await tx.execute(sql`set local hnsw.iterative_scan = relaxed_order`);
    return tx.execute(hybridQuery({ userId, embedding, orQuery: toOrTsQuery(query), k }));
  });
  return z
    .array(hitSchema)
    .parse(rows.rows)
    .map((row) => ({ chunkId: row.chunk_id, summaryId: row.summary_id, kind: row.kind, text: row.text, title: row.title, url: row.url, score: row.score }));
}

function hybridQuery(input: { userId: string; embedding: number[]; orQuery: string; k: number }) {
  const vector = `[${input.embedding.join(",")}]`;
  return sql`
    with query as (
      select ${vector}::vector as embedding, to_tsquery('english', ${input.orQuery}) as terms
    ),
    vector_hits as (
      select c.id, row_number() over (order by c.embedding <=> query.embedding) as rank
      from summary_chunk c, query
      where c.user_id = ${input.userId}
      order by c.embedding <=> query.embedding
      limit ${CANDIDATES_PER_LIST}
    ),
    text_hits as (
      select c.id, row_number() over (order by ts_rank_cd(c.tsv, query.terms) desc) as rank
      from summary_chunk c, query
      where c.user_id = ${input.userId} and c.tsv @@ query.terms
      order by ts_rank_cd(c.tsv, query.terms) desc
      limit ${CANDIDATES_PER_LIST}
    ),
    fused as (
      select id, sum(1.0 / (${RRF_K} + rank)) as score
      from (select id, rank from vector_hits union all select id, rank from text_hits) ranked
      group by id
    ),
    per_summary as (
      select c.id, c.summary_id, c.kind, c.text, f.score,
        row_number() over (partition by c.summary_id order by f.score desc) as nth
      from fused f join summary_chunk c on c.id = f.id
    )
    select p.id::text as chunk_id, p.summary_id::text as summary_id, p.kind, p.text, s.title, s.url, p.score
    from per_summary p join summary s on s.id = p.summary_id and s.user_id = ${input.userId}
    where p.nth <= ${MAX_CHUNKS_PER_SUMMARY}
    order by p.score desc
    limit ${input.k}
  `;
}

function toOrTsQuery(query: string): string {
  const terms = query.toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) ?? [];
  return [...new Set(terms)].slice(0, MAX_QUERY_TERMS).join(" | ");
}
