"use client";

import { useState, useEffect } from "react";
import { X, AlertCircle, Loader2, FileEdit } from "lucide-react";
import type { ApiErrorBody, RequestDTO } from "@/lib/types";

interface RequestModalProps {
  open: boolean;
  mode: "create" | "edit";
  initialTitle?: string;
  initialDescription?: string;
  requestId?: string;
  activeUserId: string;
  onClose: () => void;
  onSuccess: (record: RequestDTO, message: string) => void;
}

export function RequestModal({
  open,
  mode,
  initialTitle = "",
  initialDescription = "",
  requestId,
  activeUserId,
  onClose,
  onSuccess,
}: RequestModalProps) {
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (open) {
      setTitle(initialTitle);
      setDescription(initialDescription);
      setFormError(null);
      setFieldErrors({});
    }
  }, [open, initialTitle, initialDescription]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, submitting, onClose]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    setFieldErrors({});

    try {
      const url =
        mode === "create"
          ? "/api/requests"
          : `/api/requests/${encodeURIComponent(requestId ?? "")}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "x-user-id": activeUserId,
        },
        body: JSON.stringify({ title, description }),
      });

      const data = await res.json();

      if (!res.ok) {
        const err = (data as ApiErrorBody).error;
        setFormError(`${err.code}: ${err.message}`);
        const fields = err.details?.fields;
        if (fields && typeof fields === "object") {
          setFieldErrors(fields as Record<string, string[]>);
        }
        return;
      }

      onSuccess(
        data.request as RequestDTO,
        mode === "create"
          ? `Created draft request ${data.request.id}.`
          : `Updated draft request ${data.request.id}.`
      );
      onClose();
    } catch {
      setFormError("Network error while saving the request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/40 backdrop-blur-[2px] p-4 animate-rf-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="request-modal-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white shadow-[0_24px_50px_-12px_rgba(15,23,42,0.28)] border border-slate-200/90 overflow-hidden animate-rf-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/50">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-200/80">
              <FileEdit className="h-4 w-4" />
            </span>
            <div>
              <h2
                id="request-modal-title"
                className="text-base font-semibold text-slate-900 tracking-[-0.01em]"
              >
                {mode === "create" ? "New Draft Request" : "Edit Draft Request"}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {mode === "create"
                  ? "Requests start in Draft status and are validated with Zod on the backend."
                  : "Changes are logged in the request activity timeline."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600 transition-colors disabled:opacity-50"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {formError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="req-title"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Title <span className="text-rose-500">*</span>
            </label>
            <input
              id="req-title"
              type="text"
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Production Database Read Replica"
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${
                fieldErrors.title
                  ? "border-rose-300 focus:border-rose-500 focus:ring-rose-200"
                  : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-100"
              }`}
            />
            <div className="mt-1 flex items-center justify-between">
              {fieldErrors.title ? (
                <p className="text-xs text-rose-600">{fieldErrors.title[0]}</p>
              ) : (
                <span className="text-[11px] text-slate-400">
                  Min 3 characters · Concise summary
                </span>
              )}
              <span className="text-[11px] text-slate-400 tabular-nums">
                {title.length}/120
              </span>
            </div>
          </div>

          <div>
            <label
              htmlFor="req-description"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Description <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="req-description"
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what is being requested, business justification, scope, and any risks or deadlines..."
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors resize-none leading-relaxed ${
                fieldErrors.description
                  ? "border-rose-300 focus:border-rose-500 focus:ring-rose-200"
                  : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-100"
              }`}
            />
            <div className="mt-1 flex items-center justify-between">
              {fieldErrors.description ? (
                <p className="text-xs text-rose-600">
                  {fieldErrors.description[0]}
                </p>
              ) : (
                <span className="text-[11px] text-slate-400">
                  Min 10 characters · Max 2000
                </span>
              )}
              <span className="text-[11px] text-slate-400 tabular-nums">
                {description.length}/2000
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 transition-colors"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {mode === "create" ? "Create Draft" : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
