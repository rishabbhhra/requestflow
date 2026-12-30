import {
  generateAuditId,
  generateRequestId,
  findAllRequests,
  findRequestById,
  findUserById,
  saveRequest,
} from "./store.ts";
import {
  AppError,
  type RequestDTO,
  type RequestRecord,
  type User,
} from "./types.ts";
import type {
  CreateRequestInput,
  ListRequestsQuery,
  TransitionRequestInput,
  UpdateRequestInput,
} from "./schemas.ts";
import {
  getAvailableTransitions,
  validateStatusTransition,
} from "./workflow.ts";

function toDTO(record: RequestRecord, actor: User): RequestDTO {
  const creator = findUserById(record.createdBy);
  const transitions = getAvailableTransitions(record.status, actor.role).map(
    (rule) => ({
      to: rule.to,
      label: rule.label,
      description: rule.description,
    })
  );

  return {
    ...record,
    creatorName: creator?.name ?? record.createdBy,
    allowedTransitions: transitions,
    canEdit: record.status === "Draft" && actor.role === "Creator",
  };
}

export function requireUserById(userId: string | null | undefined): User {
  if (!userId || userId.trim() === "") {
    throw new AppError(
      401,
      "UNAUTHENTICATED",
      "Missing 'x-user-id' header. Please identify the active user."
    );
  }

  const user = findUserById(userId.trim());
  if (!user) {
    throw new AppError(
      401,
      "INVALID_USER",
      `User '${userId.trim()}' does not exist.`
    );
  }

  return user;
}

export function listRequestsForActor(
  actor: User,
  query: ListRequestsQuery = {}
): { requests: RequestDTO[]; counts: Record<string, number> } {
  const all = findAllRequests();

  const counts: Record<string, number> = {
    All: all.length,
    Draft: 0,
    Submitted: 0,
    Approved: 0,
    Rejected: 0,
    Cancelled: 0,
  };
  for (const r of all) {
    counts[r.status] = (counts[r.status] ?? 0) + 1;
  }

  const filtered = all.filter((req) => {
    if (query.status && req.status !== query.status) return false;
    if (query.createdBy && req.createdBy !== query.createdBy) return false;
    if (query.search) {
      const needle = query.search.toLowerCase();
      const creatorName = findUserById(req.createdBy)?.name.toLowerCase() ?? "";
      const haystack = `${req.id} ${req.title} ${req.description} ${creatorName}`.toLowerCase();
      if (!haystack.includes(needle)) return false;
    }
    return true;
  });

  return {
    requests: filtered.map((r) => toDTO(r, actor)),
    counts,
  };
}

export function getRequestForActor(id: string, actor: User): RequestDTO {
  const record = findRequestById(id);
  if (!record) {
    throw new AppError(404, "NOT_FOUND", `Request '${id}' was not found.`);
  }
  return toDTO(record, actor);
}

export function createDraftRequest(
  actor: User,
  input: CreateRequestInput
): RequestDTO {
  if (actor.role !== "Creator") {
    throw new AppError(
      403,
      "FORBIDDEN_ROLE",
      `Role '${actor.role}' is not allowed to create requests. Only a Creator can create requests.`,
      { actorRole: actor.role, requiredRole: "Creator" }
    );
  }

  const now = new Date().toISOString();
  const id = generateRequestId();

  const record: RequestRecord = {
    id,
    title: input.title,
    description: input.description,
    status: "Draft",
    createdBy: actor.id,
    createdAt: now,
    updatedAt: now,
    history: [
      {
        id: generateAuditId(),
        action: "CREATED",
        fromStatus: null,
        toStatus: "Draft",
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        timestamp: now,
      },
    ],
  };

  saveRequest(record);
  return toDTO(record, actor);
}

export function updateDraftRequest(
  id: string,
  actor: User,
  input: UpdateRequestInput
): RequestDTO {
  const record = findRequestById(id);
  if (!record) {
    throw new AppError(404, "NOT_FOUND", `Request '${id}' was not found.`);
  }

  if (actor.role !== "Creator") {
    throw new AppError(
      403,
      "FORBIDDEN_ROLE",
      `Role '${actor.role}' is not allowed to edit requests. Only a Creator can edit draft requests.`,
      { actorRole: actor.role, requiredRole: "Creator" }
    );
  }

  if (record.status !== "Draft") {
    throw new AppError(
      409,
      "EDIT_NOT_ALLOWED",
      `Cannot edit a request in '${record.status}' status. Only 'Draft' requests can be edited.`,
      { currentStatus: record.status }
    );
  }

  const now = new Date().toISOString();
  const updated: RequestRecord = {
    ...record,
    title: input.title ?? record.title,
    description: input.description ?? record.description,
    updatedAt: now,
    history: [
      ...record.history,
      {
        id: generateAuditId(),
        action: "UPDATED",
        fromStatus: record.status,
        toStatus: record.status,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        comment: "Updated draft details.",
        timestamp: now,
      },
    ],
  };

  saveRequest(updated);
  return toDTO(updated, actor);
}

export function transitionRequestStatus(
  id: string,
  actor: User,
  input: TransitionRequestInput
): RequestDTO {
  const record = findRequestById(id);
  if (!record) {
    throw new AppError(404, "NOT_FOUND", `Request '${id}' was not found.`);
  }

  const validation = validateStatusTransition({
    from: record.status,
    to: input.status,
    actorRole: actor.role,
  });

  if (!validation.valid) {
    throw new AppError(
      validation.statusCode,
      validation.code,
      validation.message,
      validation.details
    );
  }

  const now = new Date().toISOString();
  const updated: RequestRecord = {
    ...record,
    status: input.status,
    updatedAt: now,
    history: [
      ...record.history,
      {
        id: generateAuditId(),
        action: "STATUS_CHANGED",
        fromStatus: record.status,
        toStatus: input.status,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        ...(input.comment ? { comment: input.comment } : {}),
        timestamp: now,
      },
    ],
  };

  saveRequest(updated);
  return toDTO(updated, actor);
}
