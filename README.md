# RequestFlow — Request Management Application

A full-stack request-management application built with **Next.js (App Router)**, **TypeScript**, **Zod**, and **Tailwind CSS**, featuring role-based access control (RBAC), a strict backend-enforced status workflow, structured error responses, and an audit history trail.

## Submission Links

- **Live Deployment**: [https://requestflow-blond.vercel.app](https://requestflow-blond.vercel.app)
- **Demo Video**: _Add short demo video link here (e.g., Loom / YouTube / Drive)_

---

## Features

- **Role-Based Access Control (RBAC)** enforced on the backend via `x-user-id` identity header resolution:
  - **Creator**: Create draft requests, edit drafts, submit drafts for review, cancel requests prior to approval.
  - **Reviewer**: Approve or reject submitted requests.
- **Centralized Status Transition Engine** (`src/lib/workflow.ts`) acting as the single source of truth for allowed state transitions and role permissions.
- **Strict Input Validation** with **Zod** (`src/lib/schemas.ts`) for creation, draft updates, status transitions, and query parameters.
- **Structured Error Responses** with proper HTTP status codes (`400`, `401`, `403`, `404`, `409`, `500`) and machine-readable error codes.
- **Audit History Timeline** recording creation, draft edits, status changes, actor details, optional comments, and timestamps.
- **Interactive UI** with:
  - Active User / Role Switcher in the header
  - Live status filter tabs with counts & search
  - Visual workflow lifecycle stepper (`Draft → Submitted → Approved / Rejected / Cancelled`)
  - Context-aware action buttons & draft editing modal
  - Collapsible **Backend Workflow Enforcement Tester** to fire raw transition calls and inspect live HTTP status + JSON responses

---

## Status Workflow Matrix

| From Status | To Status | Allowed Role(s) | Notes |
| --- | --- | --- | --- |
| `Draft` | `Submitted` | `Creator` | Sends request for review |
| `Draft` | `Cancelled` | `Creator` | Withdraws draft before submission |
| `Submitted` | `Approved` | `Reviewer` | Terminal state |
| `Submitted` | `Rejected` | `Reviewer` | Includes optional reviewer feedback |
| `Submitted` | `Cancelled` | `Creator` | Allowed before approval |
| `Rejected` | `Cancelled` | `Creator` | Allowed because request is not `Approved` |
| `Approved` | _Any_ | _None_ | Terminal state — cannot be cancelled or edited |
| `Cancelled` | _Any_ | _None_ | Terminal state |

Self-transitions (e.g. `Submitted → Submitted`) return `409 Conflict` with code `ALREADY_IN_STATUS`.

---

## Project Architecture

```text
src/
├── app/
│   ├── api/
│   │   ├── users/route.ts                     # GET seeded users
│   │   └── requests/
│   │       ├── route.ts                       # GET list, POST create draft
│   │       └── [id]/
│   │           ├── route.ts                   # GET detail, PATCH edit draft
│   │           └── transition/route.ts        # POST status transition
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── RequestApp.tsx                         # Main split-view workspace
│   ├── RequestModal.tsx                       # Create/Edit draft modal
│   ├── StatusBadge.tsx                        # Accessible status pill
│   └── WorkflowStepper.tsx                    # Lifecycle progress bar
└── lib/
    ├── __tests__/workflow.test.ts             # Unit tests (node:test)
    ├── http.ts                                # JSON parsing & error mapping
    ├── schemas.ts                             # Zod validation schemas
    ├── service.ts                             # Business logic & RBAC
    ├── store.ts                               # In-memory store (HMR-safe)
    ├── types.ts                               # Domain types & AppError
    └── workflow.ts                            # Centralized transition rules
```

### Separation of Concerns
- **API Route Handlers** (`src/app/api/**`): Thin HTTP layer responsible only for header extraction, JSON parsing, Zod schema parsing, delegating to `service.ts`, and formatting responses.
- **Business Logic** (`src/lib/service.ts`): Enforces authentication, role authorization, draft edit guards, and audit logging.
- **Workflow Engine** (`src/lib/workflow.ts`): Pure, framework-agnostic state machine module containing `TRANSITION_RULES`, `getAvailableTransitions`, and `validateStatusTransition`.
- **Storage** (`src/lib/store.ts`): In-memory `Map`-backed store persisted on `globalThis` across Next.js dev HMR reloads, pre-seeded with realistic requests across all 5 statuses.

---

## Getting Started (Local Setup)

### Prerequisites
- Node.js **20+** (Node 22.6+ or 24+ recommended to run TypeScript unit tests natively via `--experimental-strip-types`)
- npm

### Installation & Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. No database, Docker container, or `.env` configuration is required.

### Scripts

```bash
npm run dev        # Start development server
npm run build      # Build for production
npm run start      # Start production server
npm run typecheck  # Run TypeScript type check
npm run lint       # Run ESLint
npm test           # Run unit tests (workflow, Zod schemas, service layer)
```

---

## API Reference

All `/api/requests*` endpoints require the `x-user-id` header identifying an active user from `GET /api/users`.

### Seeded Users

| User ID | Name | Role |
| --- | --- | --- |
| `user-creator-1` | Alex Rivera | `Creator` |
| `user-creator-2` | Sam Patel | `Creator` |
| `user-reviewer-1` | Jordan Lee | `Reviewer` |
| `user-reviewer-2` | Morgan Chen | `Reviewer` |

### Endpoints

| Method | Endpoint | Description | Success Status |
| --- | --- | --- | --- |
| `GET` | `/api/users` | List seeded users for role switching | `200 OK` |
| `GET` | `/api/requests?status=&search=&createdBy=` | List requests with status counts | `200 OK` |
| `POST` | `/api/requests` | Create a new `Draft` request (`Creator` only) | `201 Created` |
| `GET` | `/api/requests/:id` | Get a single request with audit history | `200 OK` |
| `PATCH` | `/api/requests/:id` | Update `title` / `description` of a `Draft` (`Creator` only) | `200 OK` |
| `POST` | `/api/requests/:id/transition` | Transition status (`{ status, comment? }`) | `200 OK` |

### Structured Error Format

```json
{
  "error": {
    "code": "INVALID_TRANSITION",
    "message": "Cannot transition request from 'Approved' to 'Cancelled'. Approved requests cannot be cancelled. 'Approved' is a terminal state and cannot transition to any other status.",
    "details": {
      "from": "Approved",
      "to": "Cancelled",
      "actorRole": "Creator",
      "allowedTransitions": []
    }
  }
}
```

### Quick `curl` Verification

```bash
# List requests as Creator
curl -s http://localhost:3000/api/requests -H "x-user-id: user-creator-1"

# Create a draft request
curl -s -X POST http://localhost:3000/api/requests \
  -H "Content-Type: application/json" \
  -H "x-user-id: user-creator-1" \
  -d '{"title":"Add Redis Cache","description":"Add read-through caching for product catalog lookups."}'

# Invalid role check: Reviewer attempts to submit a Draft (expects 403)
curl -i -X POST http://localhost:3000/api/requests/req-1002/transition \
  -H "Content-Type: application/json" \
  -H "x-user-id: user-reviewer-1" \
  -d '{"status":"Submitted"}'

# Invalid workflow transition: Creator attempts to cancel Approved request (expects 409)
curl -i -X POST http://localhost:3000/api/requests/req-1003/transition \
  -H "Content-Type: application/json" \
  -H "x-user-id: user-creator-1" \
  -d '{"status":"Cancelled"}'
```

---

## Assumptions & Design Decisions

1. **Authentication Simulation**: Per the PRD ("should run locally without additional infrastructure"), authentication is modeled using a seeded user directory and the `x-user-id` request header rather than full OAuth/JWT sessions. Missing or invalid IDs are rejected with `401 Unauthorized`.
2. **Cancellation Before Approval**: User Story 4 states *"Request can move to Cancelled only if not Approved."* Accordingly, a `Creator` can transition `Draft`, `Submitted`, or `Rejected` requests to `Cancelled`, while `Approved → Cancelled` is strictly blocked with `409 Conflict`.
3. **Terminal States**: `Approved` and `Cancelled` are terminal states. If a `Rejected` request needs rework, a Creator cancels it (optional) and creates a new request to preserve an immutable decision history.
4. **Role-Level Ownership**: The PRD specifies role-level permissions ("Only Creator role can perform this action") without restricting actions to the original creator ID. Any `Creator` can submit, edit (in `Draft`), or cancel a non-approved request; this simplifies collaborative team workflows and testing.
5. **In-Memory Storage**: Data is stored in memory on `globalThis` so it persists across hot module reloads during local development while requiring zero external setup. In production serverless deployments (such as Vercel), in-memory state is ephemeral per instance—swapping `src/lib/store.ts` for Postgres/Neon/Prisma requires no changes to API routes or business logic.
6. **UI Guardrails + Backend Enforcement**: The UI disables actions that are invalid for the active role to prevent accidental mistakes, **and** every rule is strictly re-validated on the backend. The collapsible *Test Backend Workflow Enforcement* panel in the detail view lets reviewers intentionally send forbidden/invalid requests straight from the UI.
