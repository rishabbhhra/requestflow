export const USER_ROLES = ["Creator", "Reviewer"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const REQUEST_STATUSES = [
  "Draft",
  "Submitted",
  "Approved",
  "Rejected",
  "Cancelled",
] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  title: string;
}

export interface AuditEntry {
  id: string;
  action: "CREATED" | "UPDATED" | "STATUS_CHANGED";
  fromStatus: RequestStatus | null;
  toStatus: RequestStatus;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  comment?: string;
  timestamp: string;
}

export interface RequestRecord {
  id: string;
  title: string;
  description: string;
  status: RequestStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  history: AuditEntry[];
}

export interface RequestDTO extends RequestRecord {
  creatorName: string;
  creatorTitle: string;
  allowedTransitions: Array<{
    to: RequestStatus;
    label: string;
    description: string;
  }>;
  canEdit: boolean;
}

export interface ActivityFeedItem extends AuditEntry {
  requestId: string;
  requestTitle: string;
  requestStatus: RequestStatus;
}

export interface DashboardSummary {
  total: number;
  draft: number;
  submitted: number;
  approved: number;
  rejected: number;
  cancelled: number;
  approvalRate: number | null;
  actionableCount: number;
}

export interface ListRequestsResponse {
  requests: RequestDTO[];
  counts: Record<string, number>;
  summary: DashboardSummary;
  recentActivity: ActivityFeedItem[];
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details?: Record<string, unknown>;

  constructor(
    statusCode: number,
    code: string,
    message: string,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}
