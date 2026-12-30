import { REQUEST_STATUSES } from "./types.ts";
import type { RequestStatus, UserRole } from "./types.ts";

export interface TransitionRule {
  from: RequestStatus;
  to: RequestStatus;
  allowedRoles: readonly UserRole[];
  label: string;
  description: string;
}

/**
 * Single source of truth for the request workflow state machine.
 *
 * Rules aligned with PRD:
 * - Draft      -> Submitted (Creator only)
 * - Draft      -> Cancelled (Creator only)
 * - Submitted  -> Approved  (Reviewer only)
 * - Submitted  -> Rejected  (Reviewer only)
 * - Submitted  -> Cancelled (Creator only)
 * - Rejected   -> Cancelled (Creator only; PRD US4: "only if not Approved")
 * - Approved   -> terminal (cannot be cancelled or modified)
 * - Cancelled  -> terminal
 */
export const TRANSITION_RULES: readonly TransitionRule[] = [
  {
    from: "Draft",
    to: "Submitted",
    allowedRoles: ["Creator"],
    label: "Submit for Review",
    description: "Send this draft request to reviewers for approval.",
  },
  {
    from: "Draft",
    to: "Cancelled",
    allowedRoles: ["Creator"],
    label: "Cancel Request",
    description: "Withdraw this draft before submission.",
  },
  {
    from: "Submitted",
    to: "Approved",
    allowedRoles: ["Reviewer"],
    label: "Approve",
    description: "Approve this submitted request. This is a final decision.",
  },
  {
    from: "Submitted",
    to: "Rejected",
    allowedRoles: ["Reviewer"],
    label: "Reject",
    description: "Reject this submitted request with optional feedback.",
  },
  {
    from: "Submitted",
    to: "Cancelled",
    allowedRoles: ["Creator"],
    label: "Cancel Request",
    description: "Cancel this submitted request before it is approved.",
  },
  {
    from: "Rejected",
    to: "Cancelled",
    allowedRoles: ["Creator"],
    label: "Cancel Request",
    description: "Close out this rejected request by cancelling it.",
  },
];

export type TransitionValidationResult =
  | {
      valid: true;
      rule: TransitionRule;
    }
  | {
      valid: false;
      statusCode: 403 | 409;
      code: "FORBIDDEN_ROLE" | "INVALID_TRANSITION" | "ALREADY_IN_STATUS";
      message: string;
      details: {
        from: RequestStatus;
        to: RequestStatus;
        actorRole: UserRole;
        allowedTransitions: RequestStatus[];
        allowedRoles?: UserRole[];
      };
    };

/**
 * Returns every transition rule permitted from a given status, optionally
 * filtered by actor role.
 */
export function getAvailableTransitions(
  from: RequestStatus,
  actorRole?: UserRole
): TransitionRule[] {
  return TRANSITION_RULES.filter(
    (rule) =>
      rule.from === from &&
      (actorRole === undefined || rule.allowedRoles.includes(actorRole))
  );
}

/**
 * Centralized status transition validator enforced on the backend.
 * Checks:
 * 1. Self-transitions (same status)
 * 2. Allowed state graph edges
 * 3. Role-based permission for that specific edge
 */
export function validateStatusTransition(params: {
  from: RequestStatus;
  to: RequestStatus;
  actorRole: UserRole;
}): TransitionValidationResult {
  const { from, to, actorRole } = params;
  const possibleFromCurrent = getAvailableTransitions(from).map((r) => r.to);

  if (from === to) {
    return {
      valid: false,
      statusCode: 409,
      code: "ALREADY_IN_STATUS",
      message: `Request is already in '${from}' status.`,
      details: {
        from,
        to,
        actorRole,
        allowedTransitions: possibleFromCurrent,
      },
    };
  }

  const rule = TRANSITION_RULES.find((r) => r.from === from && r.to === to);

  if (!rule) {
    const terminalNote =
      possibleFromCurrent.length === 0
        ? `'${from}' is a terminal state and cannot transition to any other status.`
        : `Allowed transitions from '${from}': ${possibleFromCurrent.join(", ")}.`;

    const approvedCancelNote =
      from === "Approved" && to === "Cancelled"
        ? " Approved requests cannot be cancelled."
        : "";

    return {
      valid: false,
      statusCode: 409,
      code: "INVALID_TRANSITION",
      message: `Cannot transition request from '${from}' to '${to}'.${approvedCancelNote} ${terminalNote}`.trim(),
      details: {
        from,
        to,
        actorRole,
        allowedTransitions: possibleFromCurrent,
      },
    };
  }

  if (!rule.allowedRoles.includes(actorRole)) {
    return {
      valid: false,
      statusCode: 403,
      code: "FORBIDDEN_ROLE",
      message: `Role '${actorRole}' is not allowed to transition a request from '${from}' to '${to}'. Required role: ${rule.allowedRoles.join(" or ")}.`,
      details: {
        from,
        to,
        actorRole,
        allowedTransitions: possibleFromCurrent,
        allowedRoles: [...rule.allowedRoles],
      },
    };
  }

  return { valid: true, rule };
}

export function isRequestStatus(value: string): value is RequestStatus {
  return (REQUEST_STATUSES as readonly string[]).includes(value);
}
