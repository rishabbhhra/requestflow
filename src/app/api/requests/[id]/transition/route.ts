import {
  getUserIdFromRequest,
  handleApiError,
  jsonResponse,
  parseJsonBody,
} from "@/lib/http";
import { requestIdSchema, transitionRequestSchema } from "@/lib/schemas";
import { requireUserById, transitionRequestStatus } from "@/lib/service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const actor = requireUserById(getUserIdFromRequest(request));
    const { id: rawId } = await context.params;
    const id = requestIdSchema.parse(rawId);
    const rawBody = await parseJsonBody(request);
    const input = transitionRequestSchema.parse(rawBody);

    const updated = transitionRequestStatus(id, actor, input);
    return jsonResponse({ request: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
