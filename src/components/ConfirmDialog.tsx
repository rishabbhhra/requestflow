"use client";

import { useEffect, useState } from "react";
import {
  Send,
  CheckCircle2,
  XCircle,
  Ban,
  Loader2,
  X,
  ArrowRight,
} from "lucide-react";
import type { RequestStatus } from "@/lib/types";
import { StatusBadge } from "./StatusBadge";

interface ConfirmDialogProps {
  open: boolean;
  requestId: string;
  requestTitle: string;
  fromStatus: RequestStatus;
  toStatus: RequestStatus;
  actionLabel: string;
  actionDescription: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: (comment: string) => void;
}

const DIALOG_META: Record<
  RequestStatus,
  {
    icon: typeof Send;
    iconWrap: string;
    button: string;
    commentPlaceholder: string;
    commentLabel: string;
  }
> = {
  Draft: {
    icon: Send,
    iconWrap: "bg-slate-100 text-slate-700",
    button: "bg-slate-900 hover:bg-slate-800 text-white",
    commentPlaceholder: "Add an optional note...",
    commentLabel: "Optional note",
  },
  Submitted: {
    icon: Send,
    iconWrap: "bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-200",
    button: "bg-indigo-600 hover:bg-indigo-700 text-white",
    commentPlaceholder:
      "Add context for reviewers (e.g., priority, budget code, target date)...",
    commentLabel: "Submission note (optional)",
  },
  Approved: {
    icon: CheckCircle2,
    iconWrap:
      "bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-200",
    button: "bg-emerald-600 hover:bg-emerald-700 text-white",
    commentPlaceholder:
      "Optional approval note (e.g., approved under Q1 budget)...",
    commentLabel: "Approval note (optional)",
  },
  Rejected: {
    icon: XCircle,
    iconWrap: "bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-200",
    button: "bg-rose-600 hover:bg-rose-700 text-white",
    commentPlaceholder:
      "Explain why this request is rejected so the creator knows what to revise...",
    commentLabel: "Rejection feedback (recommended)",
  },
  Cancelled: {
    icon: Ban,
    iconWrap: "bg-zinc-100 text-zinc-700 ring-1 ring-inset ring-zinc-300",
    button: "bg-zinc-900 hover:bg-zinc-800 text-white",
    commentPlaceholder:
      "Optional reason for cancelling this request...",
    commentLabel: "Cancellation reason (optional)",
  },
};

export function ConfirmDialog({
  open,
  requestId,
  requestTitle,
  fromStatus,
  toStatus,
  actionLabel,
  actionDescription,
  busy,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const [comment, setComment] = useState("");

  useEffect(() => {
    if (open) setComment("");
  }, [open, toStatus, requestId]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !busy) {
        onCancel();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, busy, onCancel]);

  if (!open) return null;

  const meta = DIALOG_META[toStatus];
  const Icon = meta.icon;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/40 backdrop-blur-[2px] p-4 animate-rf-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={() => {
        if (!busy) onCancel();
      }}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white border border-slate-200/90 shadow-[0_24px_50px_-12px_rgba(15,23,42,0.28)] overflow-hidden animate-rf-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3.5">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.iconWrap}`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <h2
                  id="confirm-dialog-title"
                  className="text-base font-semibold text-slate-900 tracking-[-0.01em]"
                >
                  {actionLabel}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {actionDescription}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onCancel}
              disabled={busy}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors disabled:opacity-50"
              aria-label="Close confirmation dialog"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5">
            <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
              <span>{requestId}</span>
              <span className="inline-flex items-center gap-1.5 font-sans">
                <StatusBadge status={fromStatus} variant="dot" />
                <ArrowRight className="h-3 w-3 text-slate-400" />
                <StatusBadge status={toStatus} variant="dot" />
              </span>
            </div>
            <p className="mt-1.5 text-xs font-medium text-slate-800 line-clamp-2">
              {requestTitle}
            </p>
          </div>

          <div className="mt-4">
            <label
              htmlFor="transition-comment"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              {meta.commentLabel}
            </label>
            <textarea
              id="transition-comment"
              rows={3}
              maxLength={500}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={meta.commentPlaceholder}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 resize-none transition-colors"
            />
            <div className="mt-1 flex justify-end text-[11px] text-slate-400">
              {comment.length}/500
            </div>
          </div>

          {(toStatus === "Approved" || toStatus === "Cancelled") && (
            <p className="mt-2 rounded-lg bg-amber-50/80 border border-amber-200/70 px-3 py-2 text-[11px] text-amber-800">
              {toStatus === "Approved"
                ? "Final state: Approved requests cannot be cancelled or edited afterwards."
                : "Final state: Cancelled requests cannot be reopened or changed later."}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/60 px-6 py-3.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            Back
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onConfirm(comment.trim())}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold shadow-xs transition-colors disabled:opacity-60 ${meta.button}`}
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Confirm {actionLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
