import { NextResponse } from "next/server";
import {
  getUserIdFromRequest,
  handleApiError,
  parseJsonBody,
} from "@/lib/http";
import { transitionRequestSchema } from "@/lib/schemas";
import { requireUserById, transitionRequestStatus } from "@/lib/service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const actor = requireUserById(getUserIdFromRequest(request));
    const { id } = await context.params;
    const rawBody = await parseJsonBody(request);
    const input = transitionRequestSchema.parse(rawBody);

    const updated = transitionRequestStatus(id, actor, input);
    return NextResponse.json({ request: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
