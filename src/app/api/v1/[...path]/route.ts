import { ApiError } from "@/server/api/errors";
import { newRequestId } from "@/server/api/with-api-key";

export const dynamic = "force-dynamic";

function notFound(request: Request): Response {
  const requestId = newRequestId();
  const path = new URL(request.url).pathname;
  const error = new ApiError(404, "invalid_request_error", "route_not_found", `No route for ${request.method} ${path}. See /docs/api.`);
  return Response.json(error.toBody(requestId), { status: 404, headers: { "X-Request-Id": requestId } });
}

export const GET = notFound;
export const POST = notFound;
export const PUT = notFound;
export const PATCH = notFound;
export const DELETE = notFound;
