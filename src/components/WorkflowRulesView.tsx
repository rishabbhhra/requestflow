"use client";

import { ArrowRight, CheckCircle2, Lock, ShieldCheck } from "lucide-react";
import { TRANSITION_RULES } from "@/lib/workflow";
import type { User } from "@/lib/types";
import { StatusBadge } from "./StatusBadge";

export function WorkflowRulesView({ activeUser }: { activeUser: User }) {
  return (
    <div className="space-y-6 animate-rf-fade-in max-w-4xl">
      <div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 mb-2">
          <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
          PRD Enforced State Machine
        </div>
        <h2 className="text-2xl font-semibold tracking-[-0.025em] text-slate-900">
          Workflow &amp; Permission Rules
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Every transition below is validated server-side by{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-700">
            validateStatusTransition()
          </code>{" "}
          in{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-700">
            src/lib/workflow.ts
          </code>
          . Currently highlighting permissions for{" "}
          <strong className="text-slate-800">{activeUser.role}</strong>.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3">Transition</th>
                <th className="px-5 py-3">Action</th>
                <th className="px-5 py-3">Allowed Role</th>
                <th className="px-5 py-3">Your Access ({activeUser.role})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {TRANSITION_RULES.map((rule) => {
                const permitted = rule.allowedRoles.includes(activeUser.role);
                return (
                  <tr
                    key={`${rule.from}-${rule.to}`}
                    className="hover:bg-slate-50/50 transition-colors"
                  >
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span className="inline-flex items-center gap-2">
                        <StatusBadge status={rule.from} variant="dot" />
                        <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                        <StatusBadge status={rule.to} variant="dot" />
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-900">{rule.label}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {rule.description}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                        {rule.allowedRoles.join(", ")}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      {permitted ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
                          <CheckCircle2 className="h-3 w-3" />
                          Permitted
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-500 ring-1 ring-inset ring-slate-200">
                          <Lock className="h-3 w-3" />
                          Blocked (403)
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <h3 className="text-sm font-semibold text-slate-900">
            Terminal States
          </h3>
          <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
            <strong>Approved</strong> and <strong>Cancelled</strong> are final
            states. Attempting any transition out of them (including{" "}
            <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">
              Approved → Cancelled
            </code>
            ) is rejected with{" "}
            <code className="rounded bg-rose-50 px-1 py-0.5 font-mono text-[11px] text-rose-700">
              409 INVALID_TRANSITION
            </code>
            .
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <h3 className="text-sm font-semibold text-slate-900">
            Validation &amp; Auth Guards
          </h3>
          <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
            Every API request validates the{" "}
            <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">
              x-user-id
            </code>{" "}
            header (<code className="font-mono text-[11px]">401</code> if
            missing/unknown), input shapes via <strong>Zod</strong> (
            <code className="font-mono text-[11px]">400</code>), and self-moves (
            <code className="font-mono text-[11px]">409 ALREADY_IN_STATUS</code>
            ).
          </p>
        </div>
      </div>
    </div>
  );
}
