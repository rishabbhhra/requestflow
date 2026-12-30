"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Send,
  CheckCircle2,
  XCircle,
  Ban,
  ShieldCheck,
  History,
  Pencil,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  UserCircle2,
  Loader2,
  GitBranch,
  Check,
  X,
} from "lucide-react";
import {
  REQUEST_STATUSES,
  type ApiErrorBody,
  type RequestDTO,
  type RequestStatus,
  type User,
} from "@/lib/types";
import { StatusBadge } from "./StatusBadge";
import { WorkflowStepper } from "./WorkflowStepper";
import { RequestModal } from "./RequestModal";

type StatusFilter = "All" | RequestStatus;

const FILTER_TABS: StatusFilter[] = ["All", ...REQUEST_STATUSES];

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function formatFullDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

interface ToastState {
  type: "success" | "error";
  title: string;
  message: string;
}

interface GuardrailResponse {
  status: number;
  ok: boolean;
  body: unknown;
  targetStatus: RequestStatus;
}

export function RequestApp({ users }: { users: User[] }) {
  const [activeUserId, setActiveUserId] = useState<string>(
    users[0]?.id ?? "user-creator-1"
  );
  const activeUser = useMemo(
    () => users.find((u) => u.id === activeUserId) ?? users[0],
    [users, activeUserId]
  );

  const [requests, setRequests] = useState<RequestDTO[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState<RequestStatus | null>(null);
  const [comment, setComment] = useState("");
  const [toast, setToast] = useState<ToastState | null>(null);

  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [showGuardrails, setShowGuardrails] = useState(false);
  const [guardrailResult, setGuardrailResult] =
    useState<GuardrailResponse | null>(null);

  const showToast = useCallback((next: ToastState) => {
    setToast(next);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "All") params.set("status", statusFilter);
      if (search.trim()) params.set("search", search.trim());

      const res = await fetch(`/api/requests?${params.toString()}`, {
        headers: { "x-user-id": activeUserId },
        cache: "no-store",
      });

      const data = await res.json();
      if (!res.ok) {
        const err = (data as ApiErrorBody).error;
        showToast({
          type: "error",
          title: `HTTP ${res.status} · ${err.code}`,
          message: err.message,
        });
        return;
      }

      const list = data.requests as RequestDTO[];
      setRequests(list);
      setCounts(data.counts as Record<string, number>);
      setSelectedId((prev) =>
        prev && list.some((r) => r.id === prev) ? prev : (list[0]?.id ?? null)
      );
    } catch {
      showToast({
        type: "error",
        title: "Network Error",
        message: "Failed to load requests from the server.",
      });
    } finally {
      setLoading(false);
    }
  }, [activeUserId, statusFilter, search, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchRequests();
    }, search ? 180 : 0);
    return () => clearTimeout(timer);
  }, [fetchRequests, search]);

  useEffect(() => {
    setComment("");
    setGuardrailResult(null);
  }, [selectedId, activeUserId]);

  const selectedRequest = useMemo(
    () => requests.find((r) => r.id === selectedId) ?? null,
    [requests, selectedId]
  );

  async function executeTransition(
    targetStatus: RequestStatus,
    isGuardrailProbe = false
  ) {
    if (!selectedRequest) return;
    setActionBusy(targetStatus);
    if (!isGuardrailProbe) setGuardrailResult(null);

    try {
      const res = await fetch(
        `/api/requests/${encodeURIComponent(selectedRequest.id)}/transition`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-user-id": activeUserId,
          },
          body: JSON.stringify({
            status: targetStatus,
            ...(comment.trim() ? { comment: comment.trim() } : {}),
          }),
        }
      );

      const data = await res.json();

      if (isGuardrailProbe) {
        setGuardrailResult({
          status: res.status,
          ok: res.ok,
          body: data,
          targetStatus,
        });
      }

      if (!res.ok) {
        const err = (data as ApiErrorBody).error;
        showToast({
          type: "error",
          title: `Blocked (HTTP ${res.status} · ${err.code})`,
          message: err.message,
        });
        return;
      }

      setComment("");
      showToast({
        type: "success",
        title: `Status Updated to ${targetStatus}`,
        message: `${selectedRequest.id} transitioned from ${selectedRequest.status} to ${targetStatus}.`,
      });
      await fetchRequests();
    } catch {
      showToast({
        type: "error",
        title: "Network Error",
        message: "Could not complete the status transition.",
      });
    } finally {
      setActionBusy(null);
    }
  }

  function handleModalSuccess(record: RequestDTO, message: string) {
    showToast({
      type: "success",
      title: modalMode === "create" ? "Draft Created" : "Draft Updated",
      message,
    });
    setSelectedId(record.id);
    if (statusFilter !== "All" && statusFilter !== "Draft") {
      setStatusFilter("All");
    } else {
      void fetchRequests();
    }
  }

  function getTransitionButtonStyle(to: RequestStatus): string {
    switch (to) {
      case "Submitted":
        return "bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm";
      case "Approved":
        return "bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm";
      case "Rejected":
        return "bg-rose-600 hover:bg-rose-700 text-white shadow-sm";
      case "Cancelled":
        return "bg-white hover:bg-zinc-50 text-zinc-700 border border-zinc-300";
      default:
        return "bg-slate-800 text-white";
    }
  }

  function getTransitionIcon(to: RequestStatus) {
    switch (to) {
      case "Submitted":
        return <Send className="h-3.5 w-3.5" />;
      case "Approved":
        return <CheckCircle2 className="h-3.5 w-3.5" />;
      case "Rejected":
        return <XCircle className="h-3.5 w-3.5" />;
      case "Cancelled":
        return <Ban className="h-3.5 w-3.5" />;
      default:
        return null;
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <GitBranch className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-semibold text-slate-900 leading-tight">
                RequestFlow
              </h1>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                Backend-enforced workflow &amp; role-based access control
              </p>
            </div>
          </div>

          {/* Role / User Switcher */}
          <div className="flex items-center gap-2.5">
            <div className="hidden md:flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-medium text-slate-600">
              <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
              <span>Acting as</span>
              <span
                className={`font-semibold ${
                  activeUser?.role === "Reviewer"
                    ? "text-emerald-700"
                    : "text-indigo-700"
                }`}
              >
                {activeUser?.role}
              </span>
            </div>

            <div className="relative flex items-center">
              <UserCircle2 className="pointer-events-none absolute left-2.5 h-4 w-4 text-slate-400" />
              <select
                aria-label="Switch active user and role"
                value={activeUserId}
                onChange={(e) => setActiveUserId(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white pl-8 pr-8 py-1.5 text-xs font-medium text-slate-800 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 cursor-pointer"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        {/* Toolbar: Status Filter Tabs + Search + New Request */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div
            className="flex items-center gap-1 overflow-x-auto pb-1 lg:pb-0"
            role="tablist"
            aria-label="Filter requests by status"
          >
            {FILTER_TABS.map((tab) => {
              const active = statusFilter === tab;
              const count = counts[tab] ?? 0;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(tab)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? "bg-slate-900 text-white shadow-xs"
                      : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  <span>{tab}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] font-semibold ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative flex-1 sm:w-64">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, ID, author..."
                className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <button
              type="button"
              onClick={() => setModalMode("create")}
              disabled={activeUser?.role !== "Creator"}
              title={
                activeUser?.role !== "Creator"
                  ? "Only Creators can create new requests"
                  : "Create a new draft request"
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              New Request
            </button>
          </div>
        </div>

        {/* Split Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Request List */}
          <section className="lg:col-span-5 space-y-2">
            {loading && requests.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 flex items-center justify-center gap-2 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                Loading requests...
              </div>
            ) : requests.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <p className="text-sm font-medium text-slate-700">
                  No requests match your filter
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Try clearing the search query or switching status filters.
                </p>
              </div>
            ) : (
              requests.map((req) => {
                const isSelected = req.id === selectedId;
                return (
                  <button
                    key={req.id}
                    type="button"
                    onClick={() => setSelectedId(req.id)}
                    className={`w-full text-left rounded-xl border p-4 transition-all ${
                      isSelected
                        ? "border-indigo-500 bg-white shadow-sm ring-1 ring-indigo-500/20"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-[11px] font-medium text-slate-400">
                        {req.id}
                      </span>
                      <StatusBadge status={req.status} />
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold text-slate-900 line-clamp-1">
                      {req.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 line-clamp-2">
                      {req.description}
                    </p>
                    <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
                      <span>by {req.creatorName}</span>
                      <span>{formatRelativeTime(req.updatedAt)}</span>
                    </div>
                  </button>
                );
              })
            )}
          </section>

          {/* Detail Pane */}
          <section className="lg:col-span-7">
            {!selectedRequest ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-14 text-center text-sm text-slate-500">
                Select a request to inspect its workflow status, actions, and
                audit history.
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
                {/* Detail Header */}
                <div className="border-b border-slate-100 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-600">
                        {selectedRequest.id}
                      </span>
                      <StatusBadge status={selectedRequest.status} size="md" />
                    </div>

                    {selectedRequest.canEdit && (
                      <button
                        type="button"
                        onClick={() => setModalMode("edit")}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit Draft
                      </button>
                    )}
                  </div>

                  <h2 className="mt-3 text-xl font-semibold text-slate-900 tracking-tight">
                    {selectedRequest.title}
                  </h2>

                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600 whitespace-pre-line">
                    {selectedRequest.description}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-500">
                    <span>
                      Created by{" "}
                      <strong className="font-medium text-slate-700">
                        {selectedRequest.creatorName}
                      </strong>
                    </span>
                    <span>Created {formatFullDate(selectedRequest.createdAt)}</span>
                    <span>Updated {formatFullDate(selectedRequest.updatedAt)}</span>
                  </div>
                </div>

                {/* Workflow Progress & Actions */}
                <div className="p-6 space-y-5 border-b border-slate-100">
                  <WorkflowStepper status={selectedRequest.status} />

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Available Actions ({activeUser?.role})
                      </h3>
                    </div>

                    {selectedRequest.allowedTransitions.length > 0 ? (
                      <>
                        <textarea
                          rows={2}
                          value={comment}
                          onChange={(e) => setComment(e.target.value)}
                          placeholder="Optional note or review feedback (recorded in audit history)..."
                          className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 resize-none"
                        />
                        <div className="flex flex-wrap items-center gap-2.5">
                          {selectedRequest.allowedTransitions.map((t) => (
                            <button
                              key={t.to}
                              type="button"
                              disabled={actionBusy !== null}
                              onClick={() => void executeTransition(t.to)}
                              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${getTransitionButtonStyle(
                                t.to
                              )}`}
                            >
                              {actionBusy === t.to ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                getTransitionIcon(t.to)
                              )}
                              {t.label}
                            </button>
                          ))}
                        </div>
                      </>
                    ) : (
                      <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                        No transitions are permitted for role{" "}
                        <strong className="font-semibold text-slate-800">
                          {activeUser?.role}
                        </strong>{" "}
                        while this request is in{" "}
                        <strong className="font-semibold text-slate-800">
                          {selectedRequest.status}
                        </strong>{" "}
                        status. Switch users in the header to act as a different
                        role.
                      </div>
                    )}
                  </div>

                  {/* Interactive Backend Guardrail Tester */}
                  <div className="rounded-xl border border-slate-200 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setShowGuardrails((prev) => !prev)}
                      className="w-full flex items-center justify-between bg-slate-50 px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                        Test Backend Workflow Enforcement
                      </span>
                      {showGuardrails ? (
                        <ChevronUp className="h-4 w-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                    </button>

                    {showGuardrails && (
                      <div className="p-4 space-y-3 bg-white border-t border-slate-200">
                        <p className="text-xs text-slate-500">
                          Send a raw{" "}
                          <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-700">
                            POST /api/requests/{selectedRequest.id}/transition
                          </code>{" "}
                          request as{" "}
                          <strong className="text-slate-700">
                            {activeUser?.role}
                          </strong>{" "}
                          to verify invalid transitions and unauthorized roles
                          are rejected server-side.
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {REQUEST_STATUSES.map((target) => (
                            <button
                              key={target}
                              type="button"
                              disabled={actionBusy !== null}
                              onClick={() => void executeTransition(target, true)}
                              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 hover:border-slate-300 transition-colors"
                            >
                              Try → {target}
                            </button>
                          ))}
                        </div>

                        {guardrailResult && (
                          <div
                            className={`rounded-lg border p-3 text-xs ${
                              guardrailResult.ok
                                ? "border-emerald-200 bg-emerald-50/60"
                                : "border-rose-200 bg-rose-50/60"
                            }`}
                          >
                            <div className="flex items-center justify-between mb-1.5 font-mono text-[11px] font-semibold">
                              <span
                                className={
                                  guardrailResult.ok
                                    ? "text-emerald-800"
                                    : "text-rose-800"
                                }
                              >
                                HTTP {guardrailResult.status} (
                                {selectedRequest.status} →{" "}
                                {guardrailResult.targetStatus})
                              </span>
                            </div>
                            <pre className="overflow-x-auto font-mono text-[11px] text-slate-800 leading-relaxed">
                              {JSON.stringify(guardrailResult.body, null, 2)}
                            </pre>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Audit History */}
                <div className="p-6">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-4">
                    <History className="h-3.5 w-3.5" />
                    Audit History
                  </h3>

                  <ol className="relative border-l border-slate-200 ml-2 space-y-4">
                    {[...selectedRequest.history].reverse().map((entry) => (
                      <li key={entry.id} className="pl-5 relative">
                        <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-indigo-500 shadow-xs" />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5 text-xs">
                            <span className="font-semibold text-slate-800">
                              {entry.actorName}
                            </span>
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                              {entry.actorRole}
                            </span>
                            <span className="text-slate-500">
                              {entry.action === "CREATED"
                                ? "created as"
                                : entry.action === "UPDATED"
                                  ? "updated draft details"
                                  : `moved from ${entry.fromStatus} to`}
                            </span>
                            {entry.action !== "UPDATED" && (
                              <StatusBadge status={entry.toStatus} />
                            )}
                          </div>
                          <time className="text-[11px] text-slate-400">
                            {formatFullDate(entry.timestamp)}
                          </time>
                        </div>
                        {entry.comment && (
                          <p className="mt-1.5 rounded-lg bg-slate-50 border border-slate-100 px-3 py-2 text-xs text-slate-600 italic">
                            &ldquo;{entry.comment}&rdquo;
                          </p>
                        )}
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Modal */}
      <RequestModal
        open={modalMode !== null}
        mode={modalMode ?? "create"}
        initialTitle={modalMode === "edit" ? selectedRequest?.title : ""}
        initialDescription={
          modalMode === "edit" ? selectedRequest?.description : ""
        }
        requestId={modalMode === "edit" ? selectedRequest?.id : undefined}
        activeUserId={activeUserId}
        onClose={() => setModalMode(null)}
        onSuccess={handleModalSuccess}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm rounded-xl border bg-white p-4 shadow-lg flex items-start gap-3 transition-all"
        >
          <span
            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
              toast.type === "success"
                ? "bg-emerald-100 text-emerald-700"
                : "bg-rose-100 text-rose-700"
            }`}
          >
            {toast.type === "success" ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <X className="h-3.5 w-3.5" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-slate-900">{toast.title}</p>
            <p className="mt-0.5 text-xs text-slate-600 leading-snug">
              {toast.message}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-slate-400 hover:text-slate-600"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
