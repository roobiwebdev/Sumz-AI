import { buildOpenApiDocument } from "@/server/api/openapi";
import { serverEnv } from "@/server/env";

export const dynamic = "force-static";

export function GET() {
  return Response.json(buildOpenApiDocument(serverEnv.BETTER_AUTH_URL), {
    headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=300" },
  });
}
