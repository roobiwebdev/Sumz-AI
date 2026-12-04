import { NextResponse } from "next/server";
import { runDailyMaintenance } from "@/server/admin/maintenance";
import { isCronRequest } from "@/server/cron-auth";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

const MAINTENANCE_BUDGET_MS = 240_000;

export async function GET(request: Request) {
  if (!isCronRequest(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const report = await runDailyMaintenance({ budgetMs: MAINTENANCE_BUDGET_MS });
  return NextResponse.json(report);
}
