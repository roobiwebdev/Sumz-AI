import { NextResponse } from "next/server";
import { z } from "zod";
import { getImportDetail } from "@/server/imports/queries";
import { requireUserApi } from "@/server/session";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUserApi();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = z.string().uuid().safeParse((await params).id);
  const detail = id.success ? await getImportDetail(user.id, id.data) : null;
  if (!detail) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json(detail, { headers: { "cache-control": "no-store" } });
}
