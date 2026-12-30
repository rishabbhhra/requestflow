"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Plus,
  Search,
  GitBranch,
  LayoutDashboard,
  Inbox,
  CheckSquare,
  ShieldCheck,
  Menu,
  X,
  RefreshCw,
  ArrowUpDown,
  ChevronRight,
  SlidersHorizontal,
} from "lucide-react";
import {
  REQUEST_STATUSES,
  type ActivityFeedItem,
  type ApiErrorBody,
  type DashboardSummary,
  type ListRequestsResponse,
  type RequestDTO,
  type RequestStatus,
  type User,
} from "@/lib/types";
import type { SortOption } from "@/lib/schemas";
import { StatusBadge } from "./StatusBadge";
import { DashboardView } from "./DashboardView";
import {
  RequestDetailPane,
  type GuardrailResponse,
} from "./RequestDetailPane";
import { WorkflowRulesView } from "./WorkflowRulesView";
import { RequestModal } from "./RequestModal";
import { ConfirmDialog } from "./ConfirmDialog";
import { ToastStack, type ToastItem } from "./Toast";
import {
  formatRelativeTime,
  getAvatarColors,
  getInitials,
} from "./ui-utils";

type NavView = "dashboard" | "requests" | "actionable" | "rules";
type StatusFilter = "All" | RequestStatus;

const FILTER_TABS: StatusFilter[] = ["All", ...REQUEST_STATUSES];

const SORT_LABELS: Record<SortOption, string> = {
  updated_desc: "Recently updated",
  created_desc: "Newest created",
  title_asc: "Title A–Z",
  status_asc: "Status priority",
};

interface PendingTransition {
  to: RequestStatus;
  label: string;
  description: string;
}

export function RequestApp({ users }: { users: User[] }) {
  const [activeUserId, setActiveUserId] = useState<string>(
    users[0]?.id ?? "user-creator-1"
  );
  const activeUser = useMemo(
    () => users.find((u) => u.id === activeUserId) ?? users[0],
    [users, activeUserId]
  );

  const [activeView, setActiveView] = useState<NavView>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  const [allRequests, setAllRequests] = useState<RequestDTO[]>([]);
  const [filteredRequests, setFilteredRequests] = useState<RequestDTO[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [recentActivity, setRecentActivity] = useState<ActivityFeedItem[]>([]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("updated_desc");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionBusy, setActionBusy] = useState<RequestStatus | null>(null);
  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [pendingTransition, setPendingTransition] =
    useState<PendingTransition | null>(null);
  const [guardrailResult, setGuardrailResult] =
    useState<GuardrailResponse | null>(null);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastCounter = useRef(0);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastItem, "id">) => {
      toastCounter.current += 1;
      const id = `toast-${toastCounter.current}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4800);
    },
    []
  );

  const fetchAllAndFiltered = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (opts?.silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const params = new URLSearchParams();
        if (statusFilter !== "All") params.set("status", statusFilter);
        if (search.trim()) params.set("search", search.trim());
        params.set("sort", sortBy);

        const [filteredRes, allRes] = await Promise.all([
          fetch(`/api/requests?${params.toString()}`, {
            headers: { "x-user-id": activeUserId },
            cache: "no-store",
          }),
          fetch(`/api/requests?sort=updated_desc`, {
            headers: { "x-user-id": activeUserId },
            cache: "no-store",
          }),
        ]);

        const [filteredData, allData] = await Promise.all([
          filteredRes.json(),
          allRes.json(),
        ]);

        if (!filteredRes.ok) {
          const err = (filteredData as ApiErrorBody).error;
          pushToast({
            type: "error",
            title: `HTTP ${filteredRes.status} · ${err.code}`,
            message: err.message,
          });
          return;
        }

        const fPayload = filteredData as ListRequestsResponse;
        const aPayload = allRes.ok
          ? (allData as ListRequestsResponse)
          : fPayload;

        setFilteredRequests(fPayload.requests);
        setCounts(aPayload.counts);
        setSummary(aPayload.summary);
        setRecentActivity(aPayload.recentActivity);
        setAllRequests(aPayload.requests);

        setSelectedId((prev) => {
          if (prev && aPayload.requests.some((r) => r.id === prev)) return prev;
          return fPayload.requests[0]?.id ?? aPayload.requests[0]?.id ?? null;
        });
      } catch {
        pushToast({
          type: "error",
          title: "Network Error",
          message: "Failed to load requests from the server.",
        });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [activeUserId, statusFilter, search, sortBy, pushToast]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchAllAndFiltered();
    }, search ? 160 : 0);
    return () => clearTimeout(timer);
  }, [fetchAllAndFiltered, search]);

  useEffect(() => {
    setGuardrailResult(null);
  }, [selectedId, activeUserId]);

  const visibleRequests = useMemo(() => {
    if (activeView === "actionable") {
      return filteredRequests.filter((r) => r.allowedTransitions.length > 0);
    }
    return filteredRequests;
  }, [activeView, filteredRequests]);

  const selectedRequest = useMemo(() => {
    return (
      visibleRequests.find((r) => r.id === selectedId) ??
      allRequests.find((r) => r.id === selectedId) ??
      visibleRequests[0] ??
      null
    );
  }, [visibleRequests, allRequests, selectedId]);

  async function executeTransition(
    targetStatus: RequestStatus,
    comment = "",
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
            ...(comment ? { comment } : {}),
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
        pushToast({
          type: "error",
          title: `Blocked (HTTP ${res.status} · ${err.code})`,
          message: err.message,
        });
        return;
      }

      setPendingTransition(null);
      pushToast({
        type: "success",
        title: `Moved to ${targetStatus}`,
        message: `${selectedRequest.id} transitioned from ${selectedRequest.status} to ${targetStatus}.`,
      });
      await fetchAllAndFiltered({ silent: true });
    } catch {
      pushToast({
        type: "error",
        title: "Network Error",
        message: "Could not complete the status transition.",
      });
    } finally {
      setActionBusy(null);
    }
  }

  function handleModalSuccess(record: RequestDTO, message: string) {
    pushToast({
      type: "success",
      title: modalMode === "create" ? "Draft Created" : "Draft Updated",
      message,
    });
    setSelectedId(record.id);
    if (activeView === "dashboard" || activeView === "rules") {
      setActiveView("requests");
    }
    setMobileDetailOpen(true);
    if (statusFilter !== "All" && statusFilter !== "Draft") {
      setStatusFilter("All");
    } else {
      void fetchAllAndFiltered({ silent: true });
    }
  }

  function handleSelectFromDashboard(id: string) {
    setSelectedId(id);
    setStatusFilter("All");
    setSearch("");
    setActiveView("requests");
    setMobileDetailOpen(true);
  }

  function handleFilterFromDashboard(status: StatusFilter) {
    setStatusFilter(status);
    setActiveView("requests");
    setMobileDetailOpen(false);
  }

  function handleCopyId(id: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(id);
    }
    pushToast({
      type: "info",
      title: "Copied to clipboard",
      message: `Request ID ${id} copied.`,
    });
  }

  function handleClearFilters() {
    setStatusFilter("All");
    setSearch("");
    setSortBy("updated_desc");
  }

  const hasActiveFilters =
    statusFilter !== "All" || search.trim() !== "" || sortBy !== "updated_desc";

  const navItems: Array<{
    id: NavView;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { id: "dashboard", label: "Overview", icon: LayoutDashboard },
    {
      id: "requests",
      label: "All Requests",
      icon: Inbox,
      badge: summary?.total,
    },
    {
      id: "actionable",
      label: "Needs My Action",
      icon: CheckSquare,
      badge: summary?.actionableCount,
    },
    { id: "rules", label: "Workflow Rules", icon: ShieldCheck },
  ];

  const viewTitle =
    activeView === "dashboard"
      ? "Overview"
      : activeView === "requests"
        ? "All Requests"
        : activeView === "actionable"
          ? "Needs My Action"
          : "Workflow Rules";

  const SidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200/90">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-slate-100">
        <button
          type="button"
          onClick={() => {
            setActiveView("dashboard");
            setMobileMenuOpen(false);
          }}
          className="flex items-center gap-2.5 text-left"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white shadow-xs">
            <GitBranch className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-semibold tracking-[-0.02em] text-slate-900 leading-none">
              RequestFlow
            </p>
            <p className="text-[10px] text-slate-400 mt-1">
              Workflow Governance
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
          aria-label="Close navigation menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
        <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Workspace
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveView(item.id);
                setMobileMenuOpen(false);
                setMobileDetailOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                active
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon
                  className={`h-4 w-4 ${
                    active ? "text-white" : "text-slate-400"
                  }`}
                />
                {item.label}
              </span>
              {typeof item.badge === "number" && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                    active
                      ? "bg-white/20 text-white"
                      : item.id === "actionable" && item.badge > 0
                        ? "bg-amber-100 text-amber-800"
                        : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        <div className="pt-5">
          <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Status Filters
          </p>
          <div className="space-y-0.5">
            {REQUEST_STATUSES.map((st) => {
              const count = counts[st] ?? 0;
              const isSelected =
                activeView === "requests" && statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st);
                    setActiveView("requests");
                    setMobileMenuOpen(false);
                    setMobileDetailOpen(false);
                  }}
                  className={`w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
                    isSelected
                      ? "bg-indigo-50 text-indigo-700 font-medium"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <span>{st}</span>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Active User / Role Switcher */}
      <div className="border-t border-slate-100 p-3 bg-slate-50/60">
        <div className="rounded-xl border border-slate-200/80 bg-white p-3 space-y-2.5 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ring-1 ring-inset ${getAvatarColors(
                activeUser.role
              )}`}
            >
              {getInitials(activeUser.name)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900 truncate">
                {activeUser.name}
              </p>
              <p className="text-[10px] text-slate-500 truncate">
                {activeUser.title}
              </p>
            </div>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                activeUser.role === "Reviewer"
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
                  : "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200"
              }`}
            >
              {activeUser.role}
            </span>
          </div>

          <label className="block">
            <span className="sr-only">Switch active user and role</span>
            <select
              aria-label="Switch active user and role"
              value={activeUserId}
              onChange={(e) => {
                setActiveUserId(e.target.value);
                pushToast({
                  type: "info",
                  title: "Switched User",
                  message: `Now acting as ${
                    users.find((u) => u.id === e.target.value)?.name ??
                    e.target.value
                  }.`,
                });
              }}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 cursor-pointer"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  Switch to {u.name} ({u.role})
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f7f8fa]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex animate-rf-fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 border-b border-slate-200/80 bg-white/90 backdrop-blur px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-semibold tracking-[-0.015em] text-slate-900 truncate">
                {viewTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void fetchAllAndFiltered({ silent: true })}
              disabled={refreshing}
              title="Refresh requests"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white p-2 sm:px-3 sm:py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => setModalMode("create")}
              disabled={activeUser.role !== "Creator"}
              title={
                activeUser.role !== "Creator"
                  ? "Only Creators can create new requests"
                  : "Create a new draft request"
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 sm:px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New Request</span>
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {activeView === "dashboard" && (
            <DashboardView
              activeUser={activeUser}
              summary={summary}
              allRequests={allRequests}
              recentActivity={recentActivity}
              loading={loading}
              onCreateRequest={() => setModalMode("create")}
              onFilterByStatus={handleFilterFromDashboard}
              onSelectRequest={handleSelectFromDashboard}
            />
          )}

          {activeView === "rules" && (
            <WorkflowRulesView activeUser={activeUser} />
          )}

          {(activeView === "requests" || activeView === "actionable") && (
            <div className="space-y-4 animate-rf-fade-in">
              {/* Filter & Search Toolbar */}
              <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
                <div
                  className="flex items-center gap-1.5 overflow-x-auto pb-1 xl:pb-0"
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
                        onClick={() => {
                          setStatusFilter(tab);
                          setMobileDetailOpen(false);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                          active
                            ? "bg-slate-900 text-white shadow-xs"
                            : "bg-white text-slate-600 border border-slate-200/90 hover:bg-slate-100"
                        }`}
                      >
                        <span>{tab}</span>
                        <span
                          className={`rounded-full px-1.5 py-0.2 text-[10px] font-semibold tabular-nums ${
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

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                  <div className="relative flex-1 sm:w-64">
                    <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search ID, title, author..."
                      className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                    />
                  </div>

                  <div className="relative flex items-center shrink-0">
                    <ArrowUpDown className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
                    <select
                      aria-label="Sort requests"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      className="rounded-lg border border-slate-200 bg-white pl-8 pr-7 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 cursor-pointer"
                    >
                      {(Object.keys(SORT_LABELS) as SortOption[]).map((key) => (
                        <option key={key} value={key}>
                          {SORT_LABELS[key]}
                        </option>
                      ))}
                    </select>
                  </div>

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors shrink-0"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>

              {/* Split View */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* List Column */}
                <section
                  className={`lg:col-span-5 xl:col-span-4 space-y-2 ${
                    mobileDetailOpen ? "hidden lg:block" : "block"
                  }`}
                >
                  {loading && visibleRequests.length === 0 ? (
                    <div className="space-y-2.5">
                      {[1, 2, 3, 4].map((i) => (
                        <div
                          key={i}
                          className="h-28 rounded-xl border border-slate-200 bg-white p-4 animate-pulse"
                        >
                          <div className="h-3 w-16 rounded bg-slate-100" />
                          <div className="mt-3 h-4 w-3/4 rounded bg-slate-100" />
                          <div className="mt-2 h-3 w-full rounded bg-slate-100" />
                        </div>
                      ))}
                    </div>
                  ) : visibleRequests.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                      <SlidersHorizontal className="h-7 w-7 text-slate-300 mx-auto mb-2.5" />
                      <p className="text-sm font-medium text-slate-800">
                        {activeView === "actionable"
                          ? "Nothing awaiting your action"
                          : "No matching requests"}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {activeView === "actionable"
                          ? `Switch roles or check All Requests to view the full queue.`
                          : "Try adjusting your search or clearing active filters."}
                      </p>
                      <div className="mt-4 flex items-center justify-center gap-2">
                        {hasActiveFilters && (
                          <button
                            type="button"
                            onClick={handleClearFilters}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Clear filters
                          </button>
                        )}
                        {activeUser.role === "Creator" && (
                          <button
                            type="button"
                            onClick={() => setModalMode("create")}
                            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            New Request
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    visibleRequests.map((req) => {
                      const isSelected = selectedRequest?.id === req.id;
                      return (
                        <button
                          key={req.id}
                          type="button"
                          onClick={() => {
                            setSelectedId(req.id);
                            setMobileDetailOpen(true);
                          }}
                          className={`w-full text-left rounded-xl border p-4 transition-all group ${
                            isSelected
                              ? "border-indigo-500 bg-white shadow-sm ring-1 ring-indigo-500/20"
                              : "border-slate-200/90 bg-white hover:border-slate-300 hover:shadow-2xs"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] font-medium text-slate-400">
                              {req.id}
                            </span>
                            <StatusBadge status={req.status} variant="dot" />
                          </div>
                          <h3 className="mt-1.5 text-sm font-semibold text-slate-900 line-clamp-1 group-hover:text-indigo-700 transition-colors">
                            {req.title}
                          </h3>
                          <p className="mt-1 text-xs text-slate-500 line-clamp-2 leading-relaxed">
                            {req.description}
                          </p>
                          <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
                            <span className="truncate">
                              {req.creatorName}
                            </span>
                            <span className="inline-flex items-center gap-1 shrink-0">
                              {formatRelativeTime(req.updatedAt)}
                              <ChevronRight className="h-3 w-3 lg:hidden" />
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </section>

                {/* Detail Column */}
                <section
                  className={`lg:col-span-7 xl:col-span-8 lg:sticky lg:top-20 ${
                    mobileDetailOpen ? "block" : "hidden lg:block"
                  }`}
                >
                  {!selectedRequest ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-14 text-center text-sm text-slate-500">
                      Select a request to inspect its workflow status, actions,
                      and activity timeline.
                    </div>
                  ) : (
                    <RequestDetailPane
                      request={selectedRequest}
                      activeUser={activeUser}
                      actionBusy={actionBusy}
                      guardrailResult={guardrailResult}
                      onBackMobile={() => setMobileDetailOpen(false)}
                      onEdit={() => setModalMode("edit")}
                      onCopyId={handleCopyId}
                      onRequestTransition={(t) => setPendingTransition(t)}
                      onProbeTransition={(target) =>
                        void executeTransition(target, "", true)
                      }
                    />
                  )}
                </section>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Create / Edit Modal */}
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

      {/* Transition Confirmation Dialog */}
      {selectedRequest && (
        <ConfirmDialog
          open={pendingTransition !== null}
          requestId={selectedRequest.id}
          requestTitle={selectedRequest.title}
          fromStatus={selectedRequest.status}
          toStatus={pendingTransition?.to ?? "Submitted"}
          actionLabel={pendingTransition?.label ?? ""}
          actionDescription={pendingTransition?.description ?? ""}
          busy={actionBusy !== null}
          onCancel={() => setPendingTransition(null)}
          onConfirm={(comment) => {
            if (pendingTransition) {
              void executeTransition(pendingTransition.to, comment, false);
            }
          }}
        />
      )}

      {/* Toast Stack */}
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
