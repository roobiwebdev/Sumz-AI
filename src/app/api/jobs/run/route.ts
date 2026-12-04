import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { serverEnv } from "@/server/env";
import { runJobs } from "@/server/jobs/runner";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

const WORKER_BUDGET_MS = 240_000;

function authorized(request: Request): boolean {
  const secret = serverEnv.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

async function handle(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const summary = await runJobs({ budgetMs: WORKER_BUDGET_MS });
  return NextResponse.json(summary);
}

export const GET = handle;
export const POST = handle;
