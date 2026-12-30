import { NextResponse } from "next/server";
import {
  getUserIdFromRequest,
  handleApiError,
  parseJsonBody,
} from "@/lib/http";
import { createRequestSchema, listRequestsQuerySchema } from "@/lib/schemas";
import {
  createDraftRequest,
  listRequestsForActor,
  requireUserById,
} from "@/lib/service";

export async function GET(request: Request) {
  try {
    const actor = requireUserById(getUserIdFromRequest(request));
    const { searchParams } = new URL(request.url);

    const parsedQuery = listRequestsQuerySchema.parse({
      status: searchParams.get("status") || undefined,
      createdBy: searchParams.get("createdBy") || undefined,
      search: searchParams.get("search") || undefined,
    });

    const result = listRequestsForActor(actor, parsedQuery);
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const actor = requireUserById(getUserIdFromRequest(request));
    const rawBody = await parseJsonBody(request);
    const input = createRequestSchema.parse(rawBody);

    const created = createDraftRequest(actor, input);
    return NextResponse.json({ request: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
