"use client";

import {
  FileText,
  Clock,
  CheckCircle2,
  FileEdit,
  Plus,
  ArrowRight,
  Activity,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type {
  ActivityFeedItem,
  DashboardSummary,
  RequestDTO,
  RequestStatus,
  User,
} from "@/lib/types";
import { StatusBadge } from "./StatusBadge";
import { formatRelativeTime, getAvatarColors, getInitials } from "./ui-utils";

interface DashboardViewProps {
  activeUser: User;
  summary: DashboardSummary | null;
  allRequests: RequestDTO[];
  recentActivity: ActivityFeedItem[];
  loading: boolean;
  onCreateRequest: () => void;
  onFilterByStatus: (status: "All" | RequestStatus) => void;
  onSelectRequest: (id: string) => void;
}

const PIPELINE_SEGMENTS: Array<{
  status: RequestStatus;
  label: string;
  barColor: string;
  dotColor: string;
}> = [
  { status: "Draft", label: "Draft", barColor: "bg-slate-400", dotColor: "bg-slate-400" },
  { status: "Submitted", label: "Submitted", barColor: "bg-amber-500", dotColor: "bg-amber-500" },
  { status: "Approved", label: "Approved", barColor: "bg-emerald-500", dotColor: "bg-emerald-500" },
  { status: "Rejected", label: "Rejected", barColor: "bg-rose-500", dotColor: "bg-rose-500" },
  { status: "Cancelled", label: "Cancelled", barColor: "bg-zinc-400", dotColor: "bg-zinc-400" },
];

export function DashboardView({
  activeUser,
  summary,
  allRequests,
  recentActivity,
  loading,
  onCreateRequest,
  onFilterByStatus,
  onSelectRequest,
}: DashboardViewProps) {
  const actionable = allRequests.filter(
    (r) => r.allowedTransitions.length > 0
  );

  const isCreator = activeUser.role === "Creator";

  return (
    <div className="space-y-6 animate-rf-fade-in">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700 ring-1 ring-inset ring-indigo-200/70 mb-2">
            <Sparkles className="h-3 w-3" />
            {activeUser.role} Workspace
          </div>
          <h2 className="text-2xl font-semibold tracking-[-0.025em] text-slate-900">
            Welcome back, {activeUser.name.split(" ")[0]}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {isCreator
              ? "Prepare draft requests, submit them for review, and track approvals in real time."
              : "Review submitted requests and enforce controlled approval decisions."}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onFilterByStatus("All")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50 transition-colors"
          >
            View All Requests
            <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
          </button>
          {isCreator && (
            <button
              type="button"
              onClick={onCreateRequest}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              New Request
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Total Requests"
          value={loading && !summary ? null : (summary?.total ?? 0)}
          sublabel={`${summary?.actionableCount ?? 0} actionable for you`}
          icon={FileText}
          iconStyle="bg-slate-100 text-slate-700"
          onClick={() => onFilterByStatus("All")}
        />
        <KpiCard
          label="Awaiting Review"
          value={loading && !summary ? null : (summary?.submitted ?? 0)}
          sublabel={
            isCreator ? "Pending reviewer decision" : "Ready for your review"
          }
          icon={Clock}
          iconStyle="bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200/70"
          onClick={() => onFilterByStatus("Submitted")}
          highlight={(summary?.submitted ?? 0) > 0 && !isCreator}
        />
        <KpiCard
          label="Approved"
          value={loading && !summary ? null : (summary?.approved ?? 0)}
          sublabel={
            summary?.approvalRate !== null && summary?.approvalRate !== undefined
              ? `${summary.approvalRate}% approval rate`
              : "No decisions yet"
          }
          icon={CheckCircle2}
          iconStyle="bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/70"
          onClick={() => onFilterByStatus("Approved")}
        />
        <KpiCard
          label="Open Drafts"
          value={loading && !summary ? null : (summary?.draft ?? 0)}
          sublabel={`${summary?.rejected ?? 0} rejected · ${summary?.cancelled ?? 0} cancelled`}
          icon={FileEdit}
          iconStyle="bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200/70"
          onClick={() => onFilterByStatus("Draft")}
        />
      </div>

      {/* Pipeline Distribution Bar */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-indigo-600" />
              Request Pipeline Summary
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any status to filter the request queue
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500">
            {summary?.total ?? 0} total
          </span>
        </div>

        {/* Stacked horizontal bar */}
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100 gap-0.5">
          {summary && summary.total > 0 ? (
            PIPELINE_SEGMENTS.map((seg) => {
              const count = summary[seg.status.toLowerCase() as keyof DashboardSummary] as number;
              if (!count) return null;
              const pct = (count / summary.total) * 100;
              return (
                <button
                  key={seg.status}
                  type="button"
                  onClick={() => onFilterByStatus(seg.status)}
                  title={`${seg.label}: ${count} (${Math.round(pct)}%)`}
                  style={{ width: `${pct}%` }}
                  className={`${seg.barColor} h-full transition-opacity hover:opacity-80 first:rounded-l-full last:rounded-r-full`}
                />
              );
            })
          ) : (
            <div className="h-full w-full bg-slate-100 rounded-full" />
          )}
        </div>

        {/* Legend pills */}
        <div className="mt-4 flex flex-wrap gap-2">
          {PIPELINE_SEGMENTS.map((seg) => {
            const count = summary
              ? (summary[seg.status.toLowerCase() as keyof DashboardSummary] as number)
              : 0;
            return (
              <button
                key={seg.status}
                type="button"
                onClick={() => onFilterByStatus(seg.status)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-1.5 text-xs hover:bg-slate-100 hover:border-slate-300 transition-colors"
              >
                <span className={`h-2 w-2 rounded-full ${seg.dotColor}`} />
                <span className="font-medium text-slate-700">{seg.label}</span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Grid: Action Queue + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Needs Attention */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-200/90 bg-white shadow-2xs overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                {isCreator ? "Your Actionable Requests" : "Pending Review Queue"}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {isCreator
                  ? "Draft, submitted, or rejected requests you can submit or cancel."
                  : "Submitted requests waiting for approval or rejection."}
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 tabular-nums">
              {actionable.length}
            </span>
          </div>

          {loading && allRequests.length === 0 ? (
            <div className="p-5 space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-16 rounded-xl bg-slate-100 animate-pulse"
                />
              ))}
            </div>
          ) : actionable.length === 0 ? (
            <div className="p-10 text-center">
              <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto mb-2.5" />
              <p className="text-sm font-medium text-slate-800">
                All caught up
              </p>
              <p className="mt-1 text-xs text-slate-500">
                There are no requests requiring action from your{" "}
                {activeUser.role} role right now.
              </p>
              {isCreator && (
                <button
                  type="button"
                  onClick={onCreateRequest}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create Draft Request
                </button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {actionable.slice(0, 6).map((req) => (
                <li key={req.id}>
                  <button
                    type="button"
                    onClick={() => onSelectRequest(req.id)}
                    className="w-full text-left px-5 py-3.5 hover:bg-slate-50/80 transition-colors flex items-center justify-between gap-4 group"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-slate-400">
                          {req.id}
                        </span>
                        <StatusBadge status={req.status} variant="dot" />
                      </div>
                      <p className="mt-1 text-sm font-medium text-slate-900 truncate group-hover:text-indigo-700 transition-colors">
                        {req.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        by {req.creatorName} · Updated{" "}
                        {formatRelativeTime(req.updatedAt)}
                      </p>
                    </div>
                    <span className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 group-hover:border-indigo-300 group-hover:text-indigo-700 transition-colors">
                      Open
                      <ArrowRight className="h-3 w-3" />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Live Recent Activity */}
        <section className="lg:col-span-5 rounded-2xl border border-slate-200/90 bg-white shadow-2xs overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <Activity className="h-4 w-4 text-slate-500" />
                Recent Activity
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Latest live events across all requests
              </p>
            </div>
          </div>

          {recentActivity.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No activity recorded yet.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 max-h-[380px] overflow-y-auto">
              {recentActivity.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onSelectRequest(item.requestId)}
                    className="w-full text-left px-5 py-3 hover:bg-slate-50/80 transition-colors flex items-start gap-3"
                  >
                    <span
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ring-1 ring-inset ${getAvatarColors(
                        item.actorRole
                      )}`}
                    >
                      {getInitials(item.actorName)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-slate-600 leading-snug">
                        <span className="font-semibold text-slate-900">
                          {item.actorName}
                        </span>{" "}
                        {item.action === "CREATED"
                          ? "created"
                          : item.action === "UPDATED"
                            ? "edited"
                            : `moved to ${item.toStatus}`}{" "}
                        <span className="font-medium text-slate-800">
                          {item.requestId}
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {item.requestTitle}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {formatRelativeTime(item.timestamp)}
                      </p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function KpiCard({
  label,
  value,
  sublabel,
  icon: Icon,
  iconStyle,
  onClick,
  highlight = false,
}: {
  label: string;
  value: number | null;
  sublabel: string;
  icon: typeof FileText;
  iconStyle: string;
  onClick: () => void;
  highlight?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-left rounded-2xl border bg-white p-5 shadow-2xs transition-all hover:shadow-sm hover:-translate-y-0.5 ${
        highlight
          ? "border-amber-300/90 ring-1 ring-amber-200/70"
          : "border-slate-200/90 hover:border-slate-300"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        <span
          className={`flex h-8 w-8 items-center justify-center rounded-xl ${iconStyle}`}
        >
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="mt-3">
        {value === null ? (
          <div className="h-8 w-14 rounded-lg bg-slate-100 animate-pulse" />
        ) : (
          <p className="text-3xl font-semibold tracking-[-0.03em] text-slate-900 tabular-nums">
            {value}
          </p>
        )}
        <p className="mt-1 text-xs text-slate-500">{sublabel}</p>
      </div>
    </button>
  );
}
