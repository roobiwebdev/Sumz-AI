import { notFound } from "next/navigation";
import { splitSummary } from "@/lib/summary-sections";
import { displayHost } from "@/lib/url";
import { OG_CONTENT_TYPE, OG_IMAGE_SIZE, renderOgCard } from "@/server/og-image";
import { getSharedSummary } from "@/server/sharing";

export const alt = "An article summary shared from Sumz AI";
export const size = OG_IMAGE_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const shared = await getSharedSummary((await params).slug);
  if (!shared) notFound();
  const host = displayHost(shared.url);
  const [first] = splitSummary(shared.content);
  return renderOgCard({
    eyebrow: host,
    title: shared.title ?? `Summary of ${host}`,
    label: first?.label ?? "Summary",
    body: first?.text ?? shared.content,
    footer: "Summarized with Sumz AI",
  });
}
