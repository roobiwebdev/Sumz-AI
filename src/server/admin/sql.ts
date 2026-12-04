import "server-only";
import type { SQL } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";

/**
 * SOURCE OF TRUTH KEYWORDS: queryRows, raw SQL rows, row schema, numeric coercion, sqlNumber, sqlNullableNumber, admin queries
 * WHAT:  Runs a raw SQL query and validates every row against a Zod schema.
 * WHY:   Aggregates (percentile_cont, FILTER, generate_series) are clearer in SQL than in the query builder,
 *        but Postgres returns bigint and numeric as strings. Parsing rows with Zod gives typed numbers
 *        without casts and fails loudly if a column is renamed.
 * WHERE: src/server/admin/*.
 */
export async function queryRows<Row>(query: SQL, row: z.ZodType<Row>): Promise<Row[]> {
  const result = await db.execute(query);
  return z.array(row).parse(result.rows);
}

export const sqlNumber = z.coerce.number();

export const sqlNullableNumber = z.coerce.number().nullable();

export const sqlDate = z.coerce.date();

export const sqlNullableDate = z.coerce.date().nullable();
