import { docsLlms } from "@/server/docs/llms";

export const revalidate = false;

export function GET() {
  return new Response(docsLlms.index(), { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
