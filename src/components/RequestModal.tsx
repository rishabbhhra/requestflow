"use client";

import { useState, useEffect } from "react";
import { X, AlertCircle, Loader2 } from "lucide-react";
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="request-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2
              id="request-modal-title"
              className="text-base font-semibold text-slate-900"
            >
              {mode === "create" ? "New Draft Request" : "Edit Draft Request"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {mode === "create"
                ? "Requests start in Draft status and are validated by Zod on the server."
                : "Only Draft requests can be edited before submission."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {formError && (
            <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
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
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Production Database Read Replica"
              className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${
                fieldErrors.title
                  ? "border-rose-300 focus:border-rose-500 focus:ring-rose-200"
                  : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100"
              }`}
            />
            {fieldErrors.title && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.title[0]}
              </p>
            )}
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
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain what is being requested, why it is needed, and any key constraints (minimum 10 characters)..."
              className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors resize-none ${
                fieldErrors.description
                  ? "border-rose-300 focus:border-rose-500 focus:ring-rose-200"
                  : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100"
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
              <span className="text-[11px] text-slate-400">
                {description.length}/2000
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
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
