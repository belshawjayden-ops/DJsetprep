"use client";

import { useWorkspace } from "@/hooks/use-workspace";
import { PLANS } from "@/lib/billing/plans";
import { Skeleton } from "@/components/ui/skeleton";
import { usePlan } from "@/hooks/use-session";

/** Shows the current plan and saved-set usage against its limit. */
export function PlanUsage() {
  const ws = useWorkspace();
  const plan = PLANS[usePlan()];
  const max = plan.entitlements.maxSavedSets;

  return (
    <div className="rounded-md border border-ink-700 bg-ink-850 p-3">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-medium text-fg">{plan.name} plan</span>
        {plan.id === "free" ? (
          <span className="text-[10px] font-medium uppercase tracking-wider text-fg-subtle">Pro soon</span>
        ) : null}
      </div>
      {ws.status === "ready" ? (
        <>
          <div className="mt-2.5 flex items-center justify-between text-[11px] text-fg-subtle">
            <span>Saved sets</span>
            <span className="tnum font-mono text-fg-muted">
              {ws.data.sets.length}
              {max !== null ? ` / ${max}` : ""}
            </span>
          </div>
          {max !== null ? (
            <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-ink-700">
              <div
                className="h-full rounded-full bg-accent transition-[width]"
                style={{ width: `${Math.min(100, (ws.data.sets.length / max) * 100)}%` }}
              />
            </div>
          ) : null}
        </>
      ) : (
        <Skeleton className="mt-2.5 h-5 w-full" />
      )}
    </div>
  );
}
