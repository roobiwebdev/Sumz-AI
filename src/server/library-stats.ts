import "server-only";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { queryRows, sqlNumber } from "./admin/sql";

export const READING_WORDS_PER_MINUTE = 238;
const MINUTES_PER_HOUR = 60;

const statsRow = z.object({
  total: sqlNumber,
  last_week: sqlNumber,
  previous_week: sqlNumber,
  words: sqlNumber,
  words_last_week: sqlNumber,
  words_previous_week: sqlNumber,
});

export type LibraryStats = {
  total: number;
  lastWeek: number;
  previousWeek: number;
  hoursSaved: number;
  hoursSavedLastWeek: number;
  hoursSavedPreviousWeek: number;
};

/**
 * SOURCE OF TRUTH KEYWORDS: getLibraryStats, LibraryStats, library KPIs, reading time saved, words per minute, weekly delta
 * WHAT:  Read-only headline numbers for one user's library: summaries in total and per 7-day window, and
 *        the estimated reading time saved (article words / 238 wpm), overall and per window.
 * WHY:   The library header shows real numbers, computed in one SQL round trip. Word counts come from the
 *        stored (capped) article text, so the hours are an estimate and never an overstatement.
 * WHERE: src/app/app/page.tsx (LibraryStatsRow).
 */
export async function getLibraryStats(userId: string): Promise<LibraryStats> {
  const [row] = await queryRows(
    sql`
      WITH counted AS (
        SELECT
          created_at,
          COALESCE(array_length(regexp_split_to_array(btrim(article_text), '\s+'), 1), 0) AS words
        FROM summary
        WHERE user_id = ${userId}
      )
      SELECT
        count(*) AS total,
        count(*) FILTER (WHERE created_at >= now() - interval '7 days') AS last_week,
        count(*) FILTER (WHERE created_at >= now() - interval '14 days' AND created_at < now() - interval '7 days') AS previous_week,
        COALESCE(sum(words), 0) AS words,
        COALESCE(sum(words) FILTER (WHERE created_at >= now() - interval '7 days'), 0) AS words_last_week,
        COALESCE(sum(words) FILTER (WHERE created_at >= now() - interval '14 days' AND created_at < now() - interval '7 days'), 0) AS words_previous_week
      FROM counted
    `,
    statsRow,
  );
  return {
    total: row?.total ?? 0,
    lastWeek: row?.last_week ?? 0,
    previousWeek: row?.previous_week ?? 0,
    hoursSaved: hoursFromWords(row?.words ?? 0),
    hoursSavedLastWeek: hoursFromWords(row?.words_last_week ?? 0),
    hoursSavedPreviousWeek: hoursFromWords(row?.words_previous_week ?? 0),
  };
}

function hoursFromWords(words: number): number {
  return words / READING_WORDS_PER_MINUTE / MINUTES_PER_HOUR;
}
