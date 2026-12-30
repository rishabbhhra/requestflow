import {
  getUserIdFromRequest,
  handleApiError,
  jsonResponse,
  parseJsonBody,
} from "@/lib/http";
import { requestIdSchema, updateRequestSchema } from "@/lib/schemas";
import {
  getRequestForActor,
  requireUserById,
  updateDraftRequest,
} from "@/lib/service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  try {
    const actor = requireUserById(getUserIdFromRequest(request));
    const { id: rawId } = await context.params;
    const id = requestIdSchema.parse(rawId);
    const record = getRequestForActor(id, actor);
    return jsonResponse({ request: record });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const actor = requireUserById(getUserIdFromRequest(request));
    const { id: rawId } = await context.params;
    const id = requestIdSchema.parse(rawId);
    const rawBody = await parseJsonBody(request);
    const input = updateRequestSchema.parse(rawBody);

    const updated = updateDraftRequest(id, actor, input);
    return jsonResponse({ request: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
