import { notFound } from "next/navigation";
import { source } from "@/lib/source";
import { docsLlms } from "@/server/docs/llms";

export const revalidate = false;

// next.config.ts rewrites /docs/<page>.md here; docsLlms.serve() wants the original .md path back.
export async function GET(_request: Request, context: RouteContext<"/llms.mdx/[[...path]]">) {
  const { path = [] } = await context.params;
  const response = await docsLlms.serve(`/${path.join("/")}.md`);
  if (!response) notFound();
  return response;
}

export function generateStaticParams() {
  return source.getPages().map((page) => ({ path: page.url.split("/").filter(Boolean) }));
}
