import type { RequestRecord, User } from "./types.ts";

export const SEEDED_USERS: readonly User[] = [
  {
    id: "user-creator-1",
    name: "Alex Rivera",
    email: "alex.rivera@prewise.demo",
    role: "Creator",
    title: "Product Manager",
  },
  {
    id: "user-creator-2",
    name: "Sam Patel",
    email: "sam.patel@prewise.demo",
    role: "Creator",
    title: "Operations Lead",
  },
  {
    id: "user-reviewer-1",
    name: "Jordan Lee",
    email: "jordan.lee@prewise.demo",
    role: "Reviewer",
    title: "VP of Engineering",
  },
  {
    id: "user-reviewer-2",
    name: "Morgan Chen",
    email: "morgan.chen@prewise.demo",
    role: "Reviewer",
    title: "Finance Director",
  },
];

function createSeedRequests(): RequestRecord[] {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 60 * 60 * 1000).toISOString();

  return [
    {
      id: "req-1001",
      title: "Cloud Infrastructure Upgrade for Q1 Launch",
      description:
        "Upgrade staging and production clusters to handle 3x projected traffic for the Q1 release. Includes auto-scaling rules, multi-region failover verification, and cost alerts.",
      status: "Submitted",
      createdBy: "user-creator-1",
      createdAt: hoursAgo(28),
      updatedAt: hoursAgo(24),
      history: [
        {
          id: "aud-1",
          action: "CREATED",
          fromStatus: null,
          toStatus: "Draft",
          actorId: "user-creator-1",
          actorName: "Alex Rivera",
          actorRole: "Creator",
          timestamp: hoursAgo(28),
        },
        {
          id: "aud-2",
          action: "STATUS_CHANGED",
          fromStatus: "Draft",
          toStatus: "Submitted",
          actorId: "user-creator-1",
          actorName: "Alex Rivera",
          actorRole: "Creator",
          comment: "Ready for engineering & budget sign-off.",
          timestamp: hoursAgo(24),
        },
      ],
    },
    {
      id: "req-1002",
      title: "Annual Design Tooling License Renewal",
      description:
        "Renew 12 seat licenses for Figma Organization and add 2 Dev Mode seats for the frontend platform team.",
      status: "Draft",
      createdBy: "user-creator-1",
      createdAt: hoursAgo(6),
      updatedAt: hoursAgo(6),
      history: [
        {
          id: "aud-3",
          action: "CREATED",
          fromStatus: null,
          toStatus: "Draft",
          actorId: "user-creator-1",
          actorName: "Alex Rivera",
          actorRole: "Creator",
          timestamp: hoursAgo(6),
        },
      ],
    },
    {
      id: "req-1003",
      title: "SOC 2 Type II External Audit Engagement",
      description:
        "Engage accredited auditor to complete readiness assessment and Type II observation window starting next month.",
      status: "Approved",
      createdBy: "user-creator-2",
      createdAt: hoursAgo(120),
      updatedAt: hoursAgo(72),
      history: [
        {
          id: "aud-4",
          action: "CREATED",
          fromStatus: null,
          toStatus: "Draft",
          actorId: "user-creator-2",
          actorName: "Sam Patel",
          actorRole: "Creator",
          timestamp: hoursAgo(120),
        },
        {
          id: "aud-5",
          action: "STATUS_CHANGED",
          fromStatus: "Draft",
          toStatus: "Submitted",
          actorId: "user-creator-2",
          actorName: "Sam Patel",
          actorRole: "Creator",
          timestamp: hoursAgo(96),
        },
        {
          id: "aud-6",
          action: "STATUS_CHANGED",
          fromStatus: "Submitted",
          toStatus: "Approved",
          actorId: "user-reviewer-2",
          actorName: "Morgan Chen",
          actorRole: "Reviewer",
          comment: "Approved under FY compliance budget.",
          timestamp: hoursAgo(72),
        },
      ],
    },
    {
      id: "req-1004",
      title: "Legacy Analytics Vendor Migration",
      description:
        "Migrate historical dashboard events from the legacy vendor to our internal warehouse pipeline ahead of contract expiration.",
      status: "Rejected",
      createdBy: "user-creator-1",
      createdAt: hoursAgo(80),
      updatedAt: hoursAgo(40),
      history: [
        {
          id: "aud-7",
          action: "CREATED",
          fromStatus: null,
          toStatus: "Draft",
          actorId: "user-creator-1",
          actorName: "Alex Rivera",
          actorRole: "Creator",
          timestamp: hoursAgo(80),
        },
        {
          id: "aud-8",
          action: "STATUS_CHANGED",
          fromStatus: "Draft",
          toStatus: "Submitted",
          actorId: "user-creator-1",
          actorName: "Alex Rivera",
          actorRole: "Creator",
          timestamp: hoursAgo(64),
        },
        {
          id: "aud-9",
          action: "STATUS_CHANGED",
          fromStatus: "Submitted",
          toStatus: "Rejected",
          actorId: "user-reviewer-1",
          actorName: "Jordan Lee",
          actorRole: "Reviewer",
          comment: "Missing data retention sign-off from legal. Please resubmit as a new request with the appendix attached.",
          timestamp: hoursAgo(40),
        },
      ],
    },
    {
      id: "req-1005",
      title: "Office Ergonomic Monitor Stands",
      description:
        "Order adjustable monitor arms for the hybrid engineering floor to complete workstation upgrades.",
      status: "Cancelled",
      createdBy: "user-creator-2",
      createdAt: hoursAgo(50),
      updatedAt: hoursAgo(30),
      history: [
        {
          id: "aud-10",
          action: "CREATED",
          fromStatus: null,
          toStatus: "Draft",
          actorId: "user-creator-2",
          actorName: "Sam Patel",
          actorRole: "Creator",
          timestamp: hoursAgo(50),
        },
        {
          id: "aud-11",
          action: "STATUS_CHANGED",
          fromStatus: "Draft",
          toStatus: "Cancelled",
          actorId: "user-creator-2",
          actorName: "Sam Patel",
          actorRole: "Creator",
          comment: "Consolidated into Q2 facilities purchase order.",
          timestamp: hoursAgo(30),
        },
      ],
    },
  ];
}

interface StoreState {
  users: Map<string, User>;
  requests: Map<string, RequestRecord>;
  nextSequence: number;
}

const globalForStore = globalThis as unknown as {
  __requestFlowStore?: StoreState;
};

function getStore(): StoreState {
  if (!globalForStore.__requestFlowStore) {
    const users = new Map<string, User>(SEEDED_USERS.map((u) => [u.id, u]));
    const requests = new Map<string, RequestRecord>(
      createSeedRequests().map((r) => [r.id, r])
    );
    globalForStore.__requestFlowStore = {
      users,
      requests,
      nextSequence: 1006,
    };
  }
  return globalForStore.__requestFlowStore;
}

export function listUsers(): User[] {
  return Array.from(getStore().users.values());
}

export function findUserById(id: string): User | undefined {
  return getStore().users.get(id);
}

export function findAllRequests(): RequestRecord[] {
  return Array.from(getStore().requests.values()).sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}

export function findRequestById(id: string): RequestRecord | undefined {
  return getStore().requests.get(id);
}

export function saveRequest(record: RequestRecord): RequestRecord {
  getStore().requests.set(record.id, record);
  return record;
}

export function generateRequestId(): string {
  const store = getStore();
  const id = `req-${store.nextSequence}`;
  store.nextSequence += 1;
  return id;
}

export function generateAuditId(): string {
  return `aud-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Helper for automated tests to reset in-memory store to a clean seeded state.
 */
export function resetStore(): void {
  globalForStore.__requestFlowStore = undefined;
  getStore();
}
