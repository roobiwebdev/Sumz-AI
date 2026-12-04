import { isBot } from "@/lib/bots";
import { hitRateLimit } from "@/server/rate-limit";
import { isShareSlug, recordView } from "@/server/sharing";

const VIEWS_PER_IP_PER_HOUR = 5;
const HOUR_SECONDS = 3600;

export async function POST(request: Request, context: RouteContext<"/api/share/[slug]/view">) {
  const { slug } = await context.params;
  if (isShareSlug(slug) && !isBot(request.headers.get("user-agent"))) await countView(request, slug);
  return noContent();
}

async function countView(request: Request, slug: string): Promise<void> {
  const limit = await hitRateLimit(`share-view:${clientIp(request)}:${slug}`, VIEWS_PER_IP_PER_HOUR, HOUR_SECONDS);
  if (limit.allowed) await recordView(slug);
}

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "unknown";
}

// The same empty answer every time, so the beacon can't be used to probe which slugs exist.
function noContent(): Response {
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
