import { NextResponse } from "next/server";
import { isCronRequest } from "@/server/cron-auth";
import { runJobs } from "@/server/jobs/runner";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

const WORKER_BUDGET_MS = 240_000;

async function handle(request: Request) {
  if (!isCronRequest(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const summary = await runJobs({ budgetMs: WORKER_BUDGET_MS });
  return NextResponse.json(summary);
}

export const GET = handle;
export const POST = handle;
