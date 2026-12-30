import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError, type ApiErrorBody } from "./types";

export async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new AppError(
      400,
      "INVALID_JSON",
      "Request body must be valid JSON."
    );
  }
}

export function getUserIdFromRequest(request: Request): string | null {
  return request.headers.get("x-user-id");
}

export function jsonResponse<T>(data: T, status = 200): NextResponse<T> {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export function errorResponse(
  status: number,
  code: string,
  message: string,
  details?: Record<string, unknown>
): NextResponse<ApiErrorBody> {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        ...(details ? { details } : {}),
      },
    },
    {
      status,
      headers: {
        "Cache-Control": "no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    }
  );
}

export function handleApiError(err: unknown): NextResponse<ApiErrorBody> {
  if (err instanceof AppError) {
    return errorResponse(err.statusCode, err.code, err.message, err.details);
  }

  if (err instanceof ZodError) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of err.issues) {
      const key = issue.path.length > 0 ? issue.path.join(".") : "_root";
      if (!fieldErrors[key]) {
        fieldErrors[key] = [];
      }
      fieldErrors[key].push(issue.message);
    }

    return errorResponse(
      400,
      "VALIDATION_ERROR",
      "Input validation failed. Please review the highlighted fields.",
      { fields: fieldErrors }
    );
  }

  console.error("Unhandled API error:", err);
  return errorResponse(
    500,
    "INTERNAL_SERVER_ERROR",
    "An unexpected error occurred while processing the request."
  );
}
