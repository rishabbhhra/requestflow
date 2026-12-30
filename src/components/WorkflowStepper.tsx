import type { AuditEntry, RequestStatus } from "@/lib/types";
import { Check, X, Ban, Clock, FileEdit } from "lucide-react";
import { formatShortDate } from "./ui-utils";

export function WorkflowStepper({
  status,
  history = [],
}: {
  status: RequestStatus;
  history?: AuditEntry[];
}) {
  const isDraftDone = status !== "Draft";
  const isSubmittedActive = status === "Submitted";
  const isSubmittedDone = status === "Approved" || status === "Rejected";
  const isApproved = status === "Approved";
  const isRejected = status === "Rejected";
  const isCancelled = status === "Cancelled";

  const createdEntry = history.find((h) => h.action === "CREATED");
  const submittedEntry = history.find((h) => h.toStatus === "Submitted");
  const finalEntry = history.find(
    (h) =>
      h.toStatus === "Approved" ||
      h.toStatus === "Rejected" ||
      h.toStatus === "Cancelled"
  );

  return (
    <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 px-4 py-4 sm:px-5">
      <div className="flex items-start justify-between gap-2">
        <StepNode
          label="Draft"
          sublabel={createdEntry ? formatShortDate(createdEntry.timestamp) : "Created"}
          state={status === "Draft" ? "active" : isDraftDone ? "done" : "upcoming"}
          Icon={FileEdit}
        />

        <Connector active={isDraftDone && !isCancelled} />

        <StepNode
          label="Submitted"
          sublabel={
            submittedEntry ? formatShortDate(submittedEntry.timestamp) : "Pending"
          }
          state={
            isSubmittedActive
              ? "active"
              : isSubmittedDone
                ? "done"
                : "upcoming"
          }
          Icon={Clock}
        />

        <Connector active={isApproved || isRejected} cancelled={isCancelled} />

        {isRejected ? (
          <StepNode
            label="Rejected"
            sublabel={finalEntry ? formatShortDate(finalEntry.timestamp) : "Closed"}
            state="rejected"
            Icon={X}
          />
        ) : isApproved ? (
          <StepNode
            label="Approved"
            sublabel={finalEntry ? formatShortDate(finalEntry.timestamp) : "Final"}
            state="approved"
            Icon={Check}
          />
        ) : isCancelled ? (
          <StepNode
            label="Cancelled"
            sublabel={finalEntry ? formatShortDate(finalEntry.timestamp) : "Withdrawn"}
            state="cancelled"
            Icon={Ban}
          />
        ) : (
          <StepNode
            label="Decision"
            sublabel="Awaiting"
            state="upcoming"
            Icon={Check}
          />
        )}
      </div>

      {isCancelled && (
        <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-zinc-100/90 px-3 py-1.5 text-[11px] text-zinc-700">
          <Ban className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
          This request was cancelled and is now in a terminal state.
        </p>
      )}
      {isApproved && (
        <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-emerald-50/90 px-3 py-1.5 text-[11px] text-emerald-800">
          <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          Approved requests are final and cannot be cancelled or edited.
        </p>
      )}
      {isRejected && (
        <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-rose-50/80 px-3 py-1.5 text-[11px] text-rose-800">
          <X className="h-3.5 w-3.5 shrink-0 text-rose-600" />
          Rejected by a reviewer. A Creator may cancel this request to close it out.
        </p>
      )}
    </div>
  );
}

function StepNode({
  label,
  sublabel,
  state,
  Icon,
}: {
  label: string;
  sublabel: string;
  state: "active" | "done" | "upcoming" | "approved" | "rejected" | "cancelled";
  Icon: typeof Check;
}) {
  const styles = {
    active:
      "border-indigo-600 bg-indigo-600 text-white shadow-sm ring-4 ring-indigo-100",
    done: "border-indigo-600 bg-indigo-50 text-indigo-700",
    upcoming: "border-slate-300 bg-white text-slate-400",
    approved:
      "border-emerald-600 bg-emerald-600 text-white shadow-sm ring-4 ring-emerald-100",
    rejected:
      "border-rose-600 bg-rose-600 text-white shadow-sm ring-4 ring-rose-100",
    cancelled:
      "border-zinc-600 bg-zinc-600 text-white shadow-sm ring-4 ring-zinc-200",
  }[state];

  const textStyles = {
    active: "text-indigo-700 font-semibold",
    done: "text-slate-800 font-semibold",
    upcoming: "text-slate-400 font-medium",
    approved: "text-emerald-700 font-semibold",
    rejected: "text-rose-700 font-semibold",
    cancelled: "text-zinc-700 font-semibold",
  }[state];

  return (
    <div className="flex flex-col items-center gap-1.5 shrink-0 min-w-[64px]">
      <span
        className={`flex h-7 w-7 items-center justify-center rounded-full border transition-all ${styles}`}
      >
        {state === "done" ? (
          <Check className="h-3.5 w-3.5" />
        ) : (
          <Icon className="h-3.5 w-3.5" />
        )}
      </span>
      <div className="text-center leading-tight">
        <p className={`text-xs ${textStyles}`}>{label}</p>
        <p className="text-[10px] text-slate-400 mt-0.5">{sublabel}</p>
      </div>
    </div>
  );
}

function Connector({
  active,
  cancelled = false,
}: {
  active: boolean;
  cancelled?: boolean;
}) {
  return (
    <div className="flex-1 pt-[13px] px-1">
      <div
        className={`h-0.5 w-full rounded-full transition-colors ${
          active
            ? "bg-indigo-500"
            : cancelled
              ? "bg-zinc-300 border-t border-dashed border-zinc-400 bg-transparent"
              : "bg-slate-200"
        }`}
      />
    </div>
  );
}
