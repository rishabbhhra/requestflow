import type { RequestStatus } from "@/lib/types";
import { Check, X, Ban } from "lucide-react";

export function WorkflowStepper({ status }: { status: RequestStatus }) {
  const isDraftDone = status !== "Draft";
  const isSubmittedActive = status === "Submitted";
  const isSubmittedDone =
    status === "Approved" || status === "Rejected";
  const isApproved = status === "Approved";
  const isRejected = status === "Rejected";
  const isCancelled = status === "Cancelled";

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3.5">
      <div className="flex items-center justify-between gap-2">
        {/* Step 1: Draft */}
        <StepNode
          label="Draft"
          state={status === "Draft" ? "active" : isDraftDone ? "done" : "upcoming"}
        />

        <Connector active={isDraftDone && !isCancelled} />

        {/* Step 2: Submitted */}
        <StepNode
          label="Submitted"
          state={
            isSubmittedActive
              ? "active"
              : isSubmittedDone
                ? "done"
                : "upcoming"
          }
        />

        <Connector active={isApproved || isRejected} />

        {/* Step 3: Terminal Outcome */}
        {isRejected ? (
          <StepNode label="Rejected" state="rejected" />
        ) : isApproved ? (
          <StepNode label="Approved" state="approved" />
        ) : isCancelled ? (
          <StepNode label="Cancelled" state="cancelled" />
        ) : (
          <StepNode label="Decision" state="upcoming" />
        )}
      </div>

      {isCancelled && (
        <p className="mt-2.5 flex items-center gap-1.5 text-xs text-zinc-600">
          <Ban className="h-3.5 w-3.5 text-zinc-500" />
          This request was cancelled and can no longer change status.
        </p>
      )}
      {isApproved && (
        <p className="mt-2.5 flex items-center gap-1.5 text-xs text-emerald-700">
          <Check className="h-3.5 w-3.5" />
          Approved requests are final and cannot be cancelled or edited.
        </p>
      )}
    </div>
  );
}

function StepNode({
  label,
  state,
}: {
  label: string;
  state: "active" | "done" | "upcoming" | "approved" | "rejected" | "cancelled";
}) {
  const styles = {
    active: "border-indigo-600 bg-indigo-600 text-white shadow-sm",
    done: "border-indigo-600 bg-indigo-50 text-indigo-700",
    upcoming: "border-slate-300 bg-white text-slate-400",
    approved: "border-emerald-600 bg-emerald-600 text-white shadow-sm",
    rejected: "border-rose-600 bg-rose-600 text-white shadow-sm",
    cancelled: "border-zinc-500 bg-zinc-600 text-white shadow-sm",
  }[state];

  const textStyles = {
    active: "text-indigo-700 font-semibold",
    done: "text-slate-700 font-medium",
    upcoming: "text-slate-400 font-medium",
    approved: "text-emerald-700 font-semibold",
    rejected: "text-rose-700 font-semibold",
    cancelled: "text-zinc-700 font-semibold",
  }[state];

  return (
    <div className="flex items-center gap-2 shrink-0">
      <span
        className={`flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-semibold transition-colors ${styles}`}
      >
        {state === "done" || state === "approved" ? (
          <Check className="h-3.5 w-3.5" />
        ) : state === "rejected" ? (
          <X className="h-3.5 w-3.5" />
        ) : state === "cancelled" ? (
          <Ban className="h-3 w-3" />
        ) : (
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
        )}
      </span>
      <span className={`text-xs ${textStyles}`}>{label}</span>
    </div>
  );
}

function Connector({ active }: { active: boolean }) {
  return (
    <div
      className={`h-0.5 flex-1 rounded-full transition-colors ${
        active ? "bg-indigo-400" : "bg-slate-200"
      }`}
    />
  );
}
