import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ImportDetailView } from "@/components/app/import/import-detail";
import { getImportDetail } from "@/server/imports/queries";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Import" };

export default async function ImportDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser({ next: `/app/import/${id}` });
  const parsed = z.string().uuid().safeParse(id);
  const detail = parsed.success ? await getImportDetail(user.id, parsed.data) : null;
  if (!detail) notFound();
  return <ImportDetailView initial={detail} />;
}
