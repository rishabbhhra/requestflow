import { NextResponse } from "next/server";
import {
  getUserIdFromRequest,
  handleApiError,
  parseJsonBody,
} from "@/lib/http";
import { updateRequestSchema } from "@/lib/schemas";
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
    const { id } = await context.params;
    const record = getRequestForActor(id, actor);
    return NextResponse.json({ request: record });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const actor = requireUserById(getUserIdFromRequest(request));
    const { id } = await context.params;
    const rawBody = await parseJsonBody(request);
    const input = updateRequestSchema.parse(rawBody);

    const updated = updateDraftRequest(id, actor, input);
    return NextResponse.json({ request: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
