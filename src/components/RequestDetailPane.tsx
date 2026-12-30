"use client";

import { useState } from "react";
import {
  Send,
  CheckCircle2,
  XCircle,
  Ban,
  History,
  Pencil,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  Copy,
  Check,
  Calendar,
  User as UserIcon,
  Shield,
  Loader2,
} from "lucide-react";
import {
  REQUEST_STATUSES,
  type RequestDTO,
  type RequestStatus,
  type User,
} from "@/lib/types";
import { StatusBadge } from "./StatusBadge";
import { WorkflowStepper } from "./WorkflowStepper";
import {
  formatFullDate,
  formatRelativeTime,
  getAvatarColors,
  getInitials,
} from "./ui-utils";

export interface GuardrailResponse {
  status: number;
  ok: boolean;
  body: unknown;
  targetStatus: RequestStatus;
}

interface RequestDetailPaneProps {
  request: RequestDTO;
  activeUser: User;
  actionBusy: RequestStatus | null;
  guardrailResult: GuardrailResponse | null;
  onBackMobile: () => void;
  onEdit: () => void;
  onCopyId: (id: string) => void;
  onRequestTransition: (transition: {
    to: RequestStatus;
    label: string;
    description: string;
  }) => void;
  onProbeTransition: (target: RequestStatus) => void;
}

export function RequestDetailPane({
  request,
  activeUser,
  actionBusy,
  guardrailResult,
  onBackMobile,
  onEdit,
  onCopyId,
  onRequestTransition,
  onProbeTransition,
}: RequestDetailPaneProps) {
  const [showGuardrails, setShowGuardrails] = useState(false);
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    onCopyId(request.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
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
        return "bg-slate-900 text-white";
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
    <div className="rounded-2xl border border-slate-200/90 bg-white shadow-2xs overflow-hidden animate-rf-fade-in">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/40 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBackMobile}
            className="lg:hidden inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>

          <button
            type="button"
            onClick={handleCopy}
            title="Copy request ID"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            {request.id}
            {copied ? (
              <Check className="h-3 w-3 text-emerald-600" />
            ) : (
              <Copy className="h-3 w-3 text-slate-400" />
            )}
          </button>

          <StatusBadge status={request.status} size="md" />
        </div>

        <div className="flex items-center gap-2">
          {request.canEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Draft
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="p-5 sm:p-6 space-y-6">
        {/* Title & Description */}
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-slate-900 leading-snug">
            {request.title}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 whitespace-pre-line">
            {request.description}
          </p>
        </div>

        {/* Metadata Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5">
          <div className="flex items-center gap-2.5">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ring-1 ring-inset ${getAvatarColors(
                "Creator"
              )}`}
            >
              {getInitials(request.creatorName)}
            </span>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider font-medium text-slate-400 flex items-center gap-1">
                <UserIcon className="h-2.5 w-2.5" />
                Requester
              </p>
              <p className="text-xs font-semibold text-slate-800 truncate">
                {request.creatorName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white ring-1 ring-inset ring-slate-200 text-slate-500">
              <Calendar className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider font-medium text-slate-400">
                Created
              </p>
              <p className="text-xs font-medium text-slate-800 truncate">
                {formatFullDate(request.createdAt)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white ring-1 ring-inset ring-slate-200 text-slate-500">
              <History className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider font-medium text-slate-400">
                Last Updated
              </p>
              <p className="text-xs font-medium text-slate-800 truncate">
                {formatRelativeTime(request.updatedAt)}
              </p>
            </div>
          </div>
        </div>

        {/* Workflow Stepper */}
        <div>
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
            Workflow Progress
          </h3>
          <WorkflowStepper status={request.status} history={request.history} />
        </div>

        {/* Actions Panel */}
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-indigo-600" />
              Available Actions
            </h3>
            <span className="text-[11px] text-slate-500">
              Acting as{" "}
              <strong className="font-semibold text-slate-800">
                {activeUser.name}
              </strong>{" "}
              ({activeUser.role})
            </span>
          </div>

          {request.allowedTransitions.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2.5">
              {request.allowedTransitions.map((t) => (
                <button
                  key={t.to}
                  type="button"
                  disabled={actionBusy !== null}
                  onClick={() => onRequestTransition(t)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-all disabled:opacity-60 ${getTransitionButtonStyle(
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
          ) : (
            <p className="rounded-lg bg-slate-50 border border-slate-200/70 px-3.5 py-2.5 text-xs text-slate-600">
              No status transitions are permitted for role{" "}
              <strong className="font-semibold text-slate-800">
                {activeUser.role}
              </strong>{" "}
              while this request is{" "}
              <strong className="font-semibold text-slate-800">
                {request.status}
              </strong>
              . Switch users in the sidebar to test another role.
            </p>
          )}
        </div>

        {/* Collapsible Backend Guardrail Tester */}
        <div className="rounded-xl border border-slate-200/90 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowGuardrails((prev) => !prev)}
            className="w-full flex items-center justify-between bg-slate-50/80 px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100/80 transition-colors"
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
            <div className="p-4 space-y-3 bg-white border-t border-slate-200/80">
              <p className="text-xs text-slate-500">
                Send a raw{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-700">
                  POST /api/requests/{request.id}/transition
                </code>{" "}
                call as{" "}
                <strong className="text-slate-700">{activeUser.role}</strong> to
                verify invalid transitions and unauthorized roles are blocked
                server-side.
              </p>
              <div className="flex flex-wrap gap-2">
                {REQUEST_STATUSES.map((target) => (
                  <button
                    key={target}
                    type="button"
                    disabled={actionBusy !== null}
                    onClick={() => onProbeTransition(target)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 hover:border-slate-300 transition-colors disabled:opacity-50"
                  >
                    Try → {target}
                  </button>
                ))}
              </div>

              {guardrailResult && (
                <div
                  className={`rounded-xl border p-3.5 text-xs ${
                    guardrailResult.ok
                      ? "border-emerald-200 bg-emerald-50/70"
                      : "border-rose-200 bg-rose-50/70"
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
                      HTTP {guardrailResult.status} ({request.status} →{" "}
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

        {/* Activity Timeline */}
        <div className="pt-1">
          <div className="flex items-center justify-between mb-4">
            <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <History className="h-3.5 w-3.5" />
              Activity Timeline
            </h3>
            <span className="text-[11px] text-slate-400">
              {request.history.length}{" "}
              {request.history.length === 1 ? "event" : "events"}
            </span>
          </div>

          <ol className="relative space-y-5 before:absolute before:left-[15px] before:top-2 before:bottom-2 before:w-px before:bg-slate-200">
            {[...request.history].reverse().map((entry, idx) => (
              <li key={entry.id} className="relative flex items-start gap-3.5">
                <span
                  className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ring-2 ring-white ${getAvatarColors(
                    entry.actorRole
                  )} ${idx === 0 ? "shadow-xs" : ""}`}
                >
                  {getInitials(entry.actorName)}
                </span>
                <div className="min-w-0 flex-1 rounded-xl border border-slate-100 bg-slate-50/50 px-3.5 py-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="font-semibold text-slate-900">
                        {entry.actorName}
                      </span>
                      <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-600 ring-1 ring-inset ring-slate-200">
                        {entry.actorRole}
                      </span>
                      <span className="text-slate-500">
                        {entry.action === "CREATED"
                          ? "created request as"
                          : entry.action === "UPDATED"
                            ? "updated draft details"
                            : `changed status from ${entry.fromStatus} to`}
                      </span>
                      {entry.action !== "UPDATED" && (
                        <StatusBadge status={entry.toStatus} variant="dot" />
                      )}
                    </div>
                    <time
                      title={formatFullDate(entry.timestamp)}
                      className="text-[11px] text-slate-400 whitespace-nowrap"
                    >
                      {formatRelativeTime(entry.timestamp)}
                    </time>
                  </div>
                  {entry.comment && (
                    <p className="mt-2 rounded-lg bg-white border border-slate-200/70 px-3 py-2 text-xs text-slate-600 leading-relaxed">
                      {entry.comment}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
