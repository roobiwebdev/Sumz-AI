import { describeApiUser } from "@/server/api/me";
import { withApiKey } from "@/server/api/with-api-key";

export const dynamic = "force-dynamic";

export const GET = withApiKey("GET /v1/me", async (_request, { principal }) => ({ status: 200, body: await describeApiUser(principal) }));
