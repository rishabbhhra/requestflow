import type { RequestStatus } from "@/lib/types";
import { CheckCircle2, Clock, FileEdit, XCircle, Ban } from "lucide-react";

const STATUS_STYLES: Record<
  RequestStatus,
  {
    bg: string;
    text: string;
    ring: string;
    dot: string;
    Icon: typeof FileEdit;
  }
> = {
  Draft: {
    bg: "bg-slate-100/90",
    text: "text-slate-700",
    ring: "ring-slate-300/70",
    dot: "bg-slate-400",
    Icon: FileEdit,
  },
  Submitted: {
    bg: "bg-amber-50",
    text: "text-amber-800",
    ring: "ring-amber-300/70",
    dot: "bg-amber-500",
    Icon: Clock,
  },
  Approved: {
    bg: "bg-emerald-50",
    text: "text-emerald-800",
    ring: "ring-emerald-300/70",
    dot: "bg-emerald-500",
    Icon: CheckCircle2,
  },
  Rejected: {
    bg: "bg-rose-50",
    text: "text-rose-800",
    ring: "ring-rose-300/70",
    dot: "bg-rose-500",
    Icon: XCircle,
  },
  Cancelled: {
    bg: "bg-zinc-100",
    text: "text-zinc-600",
    ring: "ring-zinc-300/80",
    dot: "bg-zinc-400",
    Icon: Ban,
  },
};

export function StatusBadge({
  status,
  size = "sm",
  variant = "icon",
}: {
  status: RequestStatus;
  size?: "sm" | "md";
  variant?: "icon" | "dot";
}) {
  const style = STATUS_STYLES[status];
  const Icon = style.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full ring-1 ring-inset font-medium tracking-[-0.01em] whitespace-nowrap ${style.bg} ${style.text} ${style.ring} ${
        size === "md" ? "px-2.5 py-1 text-xs" : "px-2 py-0.5 text-[11px]"
      }`}
    >
      {variant === "dot" ? (
        <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      ) : (
        <Icon className={size === "md" ? "h-3.5 w-3.5" : "h-3 w-3"} />
      )}
      {status}
    </span>
  );
}
