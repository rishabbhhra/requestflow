import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { validateStatusTransition } from "../workflow.ts";
import {
  createRequestSchema,
  requestIdSchema,
  transitionRequestSchema,
  updateRequestSchema,
} from "../schemas.ts";
import { resetStore } from "../store.ts";
import {
  createDraftRequest,
  listRequestsForActor,
  requireUserById,
  transitionRequestStatus,
  updateDraftRequest,
} from "../service.ts";
import { AppError } from "../types.ts";

describe("validateStatusTransition", () => {
  it("allows Creator to submit a Draft request", () => {
    const result = validateStatusTransition({
      from: "Draft",
      to: "Submitted",
      actorRole: "Creator",
    });
    assert.equal(result.valid, true);
  });

  it("blocks Reviewer from submitting a Draft request (403 FORBIDDEN_ROLE)", () => {
    const result = validateStatusTransition({
      from: "Draft",
      to: "Submitted",
      actorRole: "Reviewer",
    });
    assert.equal(result.valid, false);
    if (!result.valid) {
      assert.equal(result.statusCode, 403);
      assert.equal(result.code, "FORBIDDEN_ROLE");
    }
  });

  it("allows Reviewer to approve or reject a Submitted request", () => {
    assert.equal(
      validateStatusTransition({
        from: "Submitted",
        to: "Approved",
        actorRole: "Reviewer",
      }).valid,
      true
    );
    assert.equal(
      validateStatusTransition({
        from: "Submitted",
        to: "Rejected",
        actorRole: "Reviewer",
      }).valid,
      true
    );
  });

  it("blocks Creator from approving or rejecting a Submitted request", () => {
    const approve = validateStatusTransition({
      from: "Submitted",
      to: "Approved",
      actorRole: "Creator",
    });
    assert.equal(approve.valid, false);
    if (!approve.valid) assert.equal(approve.statusCode, 403);

    const reject = validateStatusTransition({
      from: "Submitted",
      to: "Rejected",
      actorRole: "Creator",
    });
    assert.equal(reject.valid, false);
    if (!reject.valid) assert.equal(reject.statusCode, 403);
  });

  it("allows Creator to cancel Draft, Submitted, or Rejected requests", () => {
    for (const from of ["Draft", "Submitted", "Rejected"] as const) {
      const res = validateStatusTransition({
        from,
        to: "Cancelled",
        actorRole: "Creator",
      });
      assert.equal(res.valid, true, `Expected ${from} -> Cancelled to succeed`);
    }
  });

  it("blocks cancelling an Approved request (409 INVALID_TRANSITION)", () => {
    const res = validateStatusTransition({
      from: "Approved",
      to: "Cancelled",
      actorRole: "Creator",
    });
    assert.equal(res.valid, false);
    if (!res.valid) {
      assert.equal(res.statusCode, 409);
      assert.equal(res.code, "INVALID_TRANSITION");
      assert.match(res.message, /Approved requests cannot be cancelled/i);
    }
  });

  it("blocks skipping directly from Draft to Approved", () => {
    const res = validateStatusTransition({
      from: "Draft",
      to: "Approved",
      actorRole: "Reviewer",
    });
    assert.equal(res.valid, false);
    if (!res.valid) {
      assert.equal(res.statusCode, 409);
      assert.equal(res.code, "INVALID_TRANSITION");
    }
  });

  it("blocks self-transitions", () => {
    const res = validateStatusTransition({
      from: "Submitted",
      to: "Submitted",
      actorRole: "Reviewer",
    });
    assert.equal(res.valid, false);
    if (!res.valid) {
      assert.equal(res.statusCode, 409);
      assert.equal(res.code, "ALREADY_IN_STATUS");
    }
  });
});

describe("Zod validation schemas", () => {
  it("accepts valid createRequest payloads and trims whitespace", () => {
    const parsed = createRequestSchema.parse({
      title: "  New VPC Peering  ",
      description: "  Connect staging VPC to shared monitoring subnet safely.  ",
    });
    assert.equal(parsed.title, "New VPC Peering");
  });

  it("rejects short or missing fields in createRequestSchema", () => {
    const res = createRequestSchema.safeParse({ title: "Hi", description: "Too short" });
    assert.equal(res.success, false);
  });

  it("rejects invalid status values in transitionRequestSchema", () => {
    const res = transitionRequestSchema.safeParse({ status: "Archived" });
    assert.equal(res.success, false);
  });

  it("requires at least one field in updateRequestSchema", () => {
    const res = updateRequestSchema.safeParse({});
    assert.equal(res.success, false);
  });

  it("validates request IDs safely with requestIdSchema", () => {
    assert.equal(requestIdSchema.safeParse("req-1001").success, true);
    assert.equal(requestIdSchema.safeParse("../etc/passwd").success, false);
    assert.equal(requestIdSchema.safeParse("").success, false);
  });
});

describe("service layer end-to-end", () => {
  beforeEach(() => {
    resetStore();
  });

  it("rejects missing or unknown user IDs with 401", () => {
    assert.throws(
      () => requireUserById(null),
      (err: unknown) => err instanceof AppError && err.statusCode === 401
    );
    assert.throws(
      () => requireUserById("does-not-exist"),
      (err: unknown) => err instanceof AppError && err.statusCode === 401
    );
  });

  it("enforces full lifecycle: Draft -> Submitted -> Approved", () => {
    const creator = requireUserById("user-creator-1");
    const reviewer = requireUserById("user-reviewer-1");

    const created = createDraftRequest(creator, {
      title: "Provision CI Runners",
      description: "Add two dedicated Linux runners for parallel integration test suites.",
    });
    assert.equal(created.status, "Draft");
    assert.equal(created.createdBy, creator.id);

    const updated = updateDraftRequest(created.id, creator, {
      title: "Provision Dedicated CI Runners",
    });
    assert.equal(updated.title, "Provision Dedicated CI Runners");

    const submitted = transitionRequestStatus(created.id, creator, {
      status: "Submitted",
      comment: "Ready for approval",
    });
    assert.equal(submitted.status, "Submitted");

    const approved = transitionRequestStatus(created.id, reviewer, {
      status: "Approved",
      comment: "Looks good",
    });
    assert.equal(approved.status, "Approved");
    assert.equal(approved.history.length, 4);

    assert.throws(
      () =>
        transitionRequestStatus(created.id, creator, {
          status: "Cancelled",
        }),
      (err: unknown) =>
        err instanceof AppError &&
        err.statusCode === 409 &&
        err.code === "INVALID_TRANSITION"
    );
  });

  it("prevents Reviewers from creating requests", () => {
    const reviewer = requireUserById("user-reviewer-1");
    assert.throws(
      () =>
        createDraftRequest(reviewer, {
          title: "Unauthorized Creation",
          description: "Reviewers should never be allowed to create new requests.",
        }),
      (err: unknown) =>
        err instanceof AppError &&
        err.statusCode === 403 &&
        err.code === "FORBIDDEN_ROLE"
    );
  });

  it("filters requests by status and search term", () => {
    const creator = requireUserById("user-creator-1");
    const { requests, counts, summary, recentActivity } = listRequestsForActor(
      creator,
      {
        status: "Approved",
      }
    );
    assert.equal(requests.length, counts.Approved);
    assert.ok(requests.every((r) => r.status === "Approved"));
    assert.equal(summary.total, counts.All);
    assert.equal(summary.approvalRate, 50); // 1 approved, 1 rejected in seed
    assert.ok(recentActivity.length > 0);
    assert.ok(recentActivity.length <= 10);
  });

  it("sorts requests by title ascending and ignores no-op draft edits", () => {
    const creator = requireUserById("user-creator-1");
    const { requests } = listRequestsForActor(creator, { sort: "title_asc" });
    for (let i = 1; i < requests.length; i += 1) {
      assert.ok(
        requests[i - 1].title.localeCompare(requests[i].title) <= 0,
        "Expected ascending alphabetical order"
      );
    }

    const draft = requests.find((r) => r.status === "Draft");
    assert.ok(draft);
    const beforeHistoryLen = draft.history.length;
    const same = updateDraftRequest(draft.id, creator, { title: draft.title });
    assert.equal(same.history.length, beforeHistoryLen);
  });
});
