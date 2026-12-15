"use client";

import { usePlan } from "@/hooks/use-session";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AlertTriangle, CopyPlus, Disc3, Plus, Trash2 } from "lucide-react";
import { useWorkspace } from "@/hooks/use-workspace";
import { useNow } from "@/hooks/use-now";
import { setActions } from "@/hooks/use-set-actions";
import { PLANS, canCreateSet } from "@/lib/billing/plans";
import { hasVersions, planSet, setLabel } from "@/lib/domain/set-plan";
import type { DjSet, Track } from "@/lib/domain/schemas";
import { formatBpm, formatLongDuration, formatRelative, pluralise } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button, ButtonLink } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PageHeader } from "@/components/app/page-header";

const FREE_MAX_SETS = PLANS.free.entitlements.maxSavedSets;

export function SetsView() {
  const ws = useWorkspace();
  const plan = usePlan();
  const atLimit = ws.status === "ready" && !canCreateSet(plan, ws.data.sets.length);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sets"
        description="Running orders you are preparing. Each set has a target length and a BPM path."
        actions={
          atLimit ? (
            <Button disabled title="Free plan limit reached">
              <Plus className="size-4" /> New set
            </Button>
          ) : (
            <ButtonLink href="/sets/new">
              <Plus className="size-4" /> New set
            </ButtonLink>
          )
        }
      />
      {ws.status === "loading" ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-44" />
          ))}
        </div>
      ) : ws.status === "error" ? (
        <Panel className="flex items-start gap-3 p-6">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-risk" />
          <p className="text-[13px] text-fg-muted">{ws.error}</p>
        </Panel>
      ) : (
        <SetsList sets={ws.data.sets} tracks={ws.data.tracks} atLimit={atLimit} />
      )}
    </div>
  );
}

function SetsList({ sets, tracks, atLimit }: { sets: DjSet[]; tracks: Track[]; atLimit: boolean }) {
  const router = useRouter();
  const now = useNow();
  const [pendingDelete, setPendingDelete] = useState<DjSet | null>(null);
  const byId = useMemo(() => new Map(tracks.map((t) => [t.id, t])), [tracks]);
  const sorted = useMemo(() => [...sets].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [sets]);

  if (sets.length === 0) {
    return (
      <Panel>
        <EmptyState
          icon={Disc3}
          title="No sets yet"
          description="Create a set, give it a target length and BPM path, then build the running order from your library."
          action={
            <ButtonLink href="/sets/new" size="sm">
              <Plus className="size-4" /> Create your first set
            </ButtonLink>
          }
          className="py-16"
        />
      </Panel>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-fg-subtle">
        <span>
          {FREE_MAX_SETS !== null ? (
            <>
              <span className="tnum font-mono text-fg-muted">{sets.length}</span> of {FREE_MAX_SETS} sets on the Free
              plan. Saved versions count as sets.
            </>
          ) : (
            pluralise(sets.length, "set")
          )}
        </span>
        {atLimit ? (
          <span className="text-experimental">Limit reached. Delete a set to make room, or upgrade when Pro launches.</span>
        ) : null}
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {sorted.map((s) => {
          const plan = planSet(s, byId);
          const over = plan.remainingSec < 0;
          return (
            <Panel key={s.id} className="flex flex-col transition-colors hover:border-ink-600">
              <Link href={`/sets/${s.id}`} className="flex-1 px-4 pb-3 pt-4">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="min-w-0 truncate text-[15px] font-semibold text-fg">{s.name}</h2>
                  {hasVersions(s, sets) ? <Badge tone="accent">v{s.version}</Badge> : null}
                </div>
                <p className="mt-1 text-[12px] text-fg-subtle">
                  {pluralise(s.trackIds.length, "track")} · {formatBpm(s.startBpm)} → {formatBpm(s.endBpm)} BPM
                </p>
                <div className="mt-4">
                  <div className="flex justify-between text-[11px] text-fg-subtle">
                    <span className="tnum font-mono">{formatLongDuration(plan.plannedSec)} planned</span>
                    <span className="tnum font-mono">{formatLongDuration(plan.targetSec)} target</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink-700">
                    <div
                      className={cn("h-full rounded-full", over ? "bg-experimental" : "bg-accent")}
                      style={{ width: `${Math.min(100, plan.progress * 100)}%` }}
                    />
                  </div>
                  <p className={cn("mt-1.5 text-[11px]", over ? "text-experimental" : "text-fg-subtle")}>
                    {over
                      ? `${formatLongDuration(-plan.remainingSec)} over target`
                      : plan.remainingSec === 0
                        ? "Exactly on target"
                        : `${formatLongDuration(plan.remainingSec)} left to fill`}
                  </p>
                </div>
              </Link>
              <footer className="flex items-center justify-between border-t border-ink-700 px-2 py-1.5">
                <span className="px-2 text-[11px] text-fg-subtle">
                  {now ? `Updated ${formatRelative(s.updatedAt, now)}` : ""}
                </span>
                <div className="flex gap-0.5">
                  <button
                    onClick={async () => {
                      const id = await setActions.duplicate(s.id);
                      if (id) router.push(`/sets/${id}`);
                    }}
                    disabled={atLimit}
                    className="grid size-8 place-items-center rounded-sm text-fg-subtle hover:bg-ink-700 hover:text-fg disabled:opacity-40"
                    aria-label={`Save ${setLabel(s)} as a new version`}
                    title={atLimit ? "Set limit reached" : "Save as new version"}
                  >
                    <CopyPlus className="size-4" />
                  </button>
                  <button
                    onClick={() => setPendingDelete(s)}
                    className="grid size-8 place-items-center rounded-sm text-fg-subtle hover:bg-risk/15 hover:text-risk"
                    aria-label={`Delete ${setLabel(s)}`}
                    title="Delete set"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </footer>
            </Panel>
          );
        })}
      </div>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete set?"
        destructive
        confirmLabel="Delete set"
        body={
          <p>
            <span className="text-fg">{pendingDelete ? setLabel(pendingDelete) : ""}</span> and its running order will
            be deleted. Your tracks stay in your library.
          </p>
        }
        onClose={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (pendingDelete && (await setActions.remove(pendingDelete.id, setLabel(pendingDelete)))) setPendingDelete(null);
        }}
      />
    </>
  );
}
