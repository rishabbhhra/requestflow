import { z } from "zod";
import { REQUEST_STATUSES } from "./types.ts";

export const createRequestSchema = z.object({
  title: z
    .string({ required_error: "Title is required." })
    .trim()
    .min(3, "Title must be at least 3 characters.")
    .max(120, "Title must be 120 characters or fewer."),
  description: z
    .string({ required_error: "Description is required." })
    .trim()
    .min(10, "Description must be at least 10 characters.")
    .max(2000, "Description must be 2000 characters or fewer."),
});

export const updateRequestSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Title must be at least 3 characters.")
      .max(120, "Title must be 120 characters or fewer.")
      .optional(),
    description: z
      .string()
      .trim()
      .min(10, "Description must be at least 10 characters.")
      .max(2000, "Description must be 2000 characters or fewer.")
      .optional(),
  })
  .refine((data) => data.title !== undefined || data.description !== undefined, {
    message: "Provide at least one field to update (title or description).",
  });

export const transitionRequestSchema = z.object({
  status: z.enum(REQUEST_STATUSES, {
    errorMap: () => ({
      message: `Status must be one of: ${REQUEST_STATUSES.join(", ")}.`,
    }),
  }),
  comment: z
    .string()
    .trim()
    .max(500, "Comment must be 500 characters or fewer.")
    .optional(),
});

export const SORT_OPTIONS = [
  "updated_desc",
  "created_desc",
  "title_asc",
  "status_asc",
] as const;
export type SortOption = (typeof SORT_OPTIONS)[number];

export const requestIdSchema = z
  .string()
  .trim()
  .min(1, "Request ID is required.")
  .max(64, "Request ID is too long.")
  .regex(/^[a-zA-Z0-9_-]+$/, "Request ID contains invalid characters.");

export const listRequestsQuerySchema = z.object({
  status: z.enum(REQUEST_STATUSES).optional(),
  createdBy: z.string().trim().min(1).max(64).optional(),
  search: z.string().trim().max(120).optional(),
  sort: z.enum(SORT_OPTIONS).optional(),
});

export type CreateRequestInput = z.infer<typeof createRequestSchema>;
export type UpdateRequestInput = z.infer<typeof updateRequestSchema>;
export type TransitionRequestInput = z.infer<typeof transitionRequestSchema>;
export type ListRequestsQuery = z.infer<typeof listRequestsQuerySchema>;
