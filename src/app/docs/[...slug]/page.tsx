import type { Metadata } from "next";
import { DocsArticle, docsMetadata } from "@/components/docs/docs-article";
import { source } from "@/lib/source";

export default async function DocsSlugPage(props: PageProps<"/docs/[...slug]">) {
  const { slug } = await props.params;
  return <DocsArticle slug={slug} />;
}

export function generateStaticParams() {
  return source.generateParams().filter((params) => params.slug.length > 0);
}

export async function generateMetadata(props: PageProps<"/docs/[...slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  return docsMetadata(slug);
}
