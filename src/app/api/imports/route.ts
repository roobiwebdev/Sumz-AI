import { NextResponse } from "next/server";
import { listImports } from "@/server/imports/queries";
import { requireUserApi } from "@/server/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await requireUserApi();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const imports = await listImports(user.id);
  return NextResponse.json({ imports }, { headers: { "cache-control": "no-store" } });
}
