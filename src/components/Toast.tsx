"use client";

import { Check, X, Info } from "lucide-react";

export interface ToastItem {
  id: string;
  type: "success" | "error" | "info";
  title: string;
  message: string;
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-[70] flex flex-col gap-2.5 w-[calc(100vw-2.5rem)] max-w-sm pointer-events-none"
      aria-live="polite"
      aria-relevant="additions"
    >
      {toasts.map((toast) => {
        const iconStyle =
          toast.type === "success"
            ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
            : toast.type === "error"
              ? "bg-rose-50 text-rose-700 ring-rose-200"
              : "bg-indigo-50 text-indigo-700 ring-indigo-200";

        const borderAccent =
          toast.type === "success"
            ? "border-emerald-200/80"
            : toast.type === "error"
              ? "border-rose-200/80"
              : "border-indigo-200/80";

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto animate-rf-slide-up rounded-xl border ${borderAccent} bg-white/95 backdrop-blur p-3.5 shadow-[0_12px_30px_-8px_rgba(15,23,42,0.16)] flex items-start gap-3`}
          >
            <span
              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ring-1 ring-inset ${iconStyle}`}
            >
              {toast.type === "success" ? (
                <Check className="h-3.5 w-3.5" />
              ) : toast.type === "error" ? (
                <X className="h-3.5 w-3.5" />
              ) : (
                <Info className="h-3.5 w-3.5" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900">
                {toast.title}
              </p>
              <p className="mt-0.5 text-xs text-slate-600 leading-snug">
                {toast.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
