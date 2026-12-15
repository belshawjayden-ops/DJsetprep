"use client";

import { usePlan } from "@/hooks/use-session";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useDeferredValue, useMemo, useState, type DragEvent } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  CopyPlus,
  Disc3,
  Download,
  Wand2,
  GripVertical,
  Info,
  ListMusic,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useWorkspace } from "@/hooks/use-workspace";
import { setActions } from "@/hooks/use-set-actions";
import { canCreateSet } from "@/lib/billing/plans";
import { DEFAULT_QUERY, queryLibrary } from "@/lib/domain/library-query";
import { hasVersions, setLabel, type PlannedSlot, type SetPlan } from "@/lib/domain/set-plan";
import { analyseSet, suggestNext, type AnalysedTransition } from "@/lib/domain/set-analysis";
import { csvFileName, setToCsv } from "@/lib/export/csv";
import { toast } from "@/components/ui/toast";
import type { DjSet, Track, WorkspaceData } from "@/lib/domain/schemas";
import { formatBpm, formatDuration, formatLongDuration, pluralise } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button, ButtonLink } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { Badge } from "@/components/ui/badge";
import { Checkbox, Input } from "@/components/ui/field";
import { Dialog } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { KeyBadge } from "@/components/music/key-badge";
import { EnergyMeter } from "@/components/music/energy-meter";
import { SetForm, setToFormValues } from "./set-form";
import { TransitionStrip } from "./transition-strip";
import { SetAnalysisPanel } from "./set-analysis-panel";
import { AutoBuildDialog } from "./auto-build-dialog";

const POS_TYPE = "application/x-djsetprep-position";
const TRACK_TYPE = "application/x-djsetprep-track";
const PICKER_PAGE = 50;
/** How far from the planned BPM a track can be before we point it out. */
const BPM_TOLERANCE = 2;
const NEAR_BPM = 4;

export function SetBuilder() {
  const params = useParams<{ setId: string }>();
  const ws = useWorkspace();

  if (ws.status === "loading") {
    return (
      <div className="space-y-5">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-28" />
        <div className="grid gap-5 lg:grid-cols-[1fr_400px]">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }
  if (ws.status === "error") {
    return (
      <Panel className="flex items-start gap-3 p-6">
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-risk" />
        <p className="text-[13px] text-fg-muted">{ws.error}</p>
      </Panel>
    );
  }
  const set = ws.data.sets.find((s) => s.id === params.setId);
  if (!set) {
    return (
      <Panel>
        <EmptyState
          icon={Disc3}
          title="Set not found"
          description="It may have been deleted, or it was created in a different browser. Sets are saved in this browser only for now."
          action={
            <ButtonLink href="/sets" size="sm" variant="secondary">
              Back to sets
            </ButtonLink>
          }
          className="py-16"
        />
      </Panel>
    );
  }
  return <Builder key={set.id} set={set} data={ws.data} />;
}

function Builder({ set, data }: { set: DjSet; data: WorkspaceData }) {
  const router = useRouter();
  const planId = usePlan();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [autoOpen, setAutoOpen] = useState(false);
  const byId = useMemo(() => new Map(data.tracks.map((t) => [t.id, t])), [data.tracks]);
  const analysis = useMemo(() => analyseSet(set, byId), [set, byId]);
  const plan = analysis.plan;
  const canCopy = canCreateSet(planId, data.sets.length);
  // BPM the plan expects for the next track added at the end.
  const nextTargetBpm =
    Math.round(
      (set.startBpm +
        (set.endBpm - set.startBpm) * Math.min(1, plan.targetSec ? plan.plannedSec / plan.targetSec : 0)) *
        10,
    ) / 10;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <Link href="/sets" className="inline-flex items-center gap-1 text-[12px] text-fg-subtle hover:text-fg">
            <ArrowLeft className="size-3.5" /> Sets
          </Link>
          <h1 className="mt-1 flex items-center gap-2 text-[22px] font-semibold tracking-tight text-fg">
            <span className="truncate">{set.name}</span>
            {hasVersions(set, data.sets) ? <Badge tone="accent">v{set.version}</Badge> : null}
          </h1>
          {set.notes ? (
            <p className="mt-1 max-w-2xl whitespace-pre-line text-[13px] text-fg-muted">{set.notes}</p>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setEditing(true)}>
            <Pencil className="size-4" /> Edit details
          </Button>
          <Button
            variant="secondary"
            disabled={!canCopy}
            title={canCopy ? "Copy this set so you can try a different order" : "Free plan set limit reached"}
            onClick={async () => {
              const id = await setActions.duplicate(set.id);
              if (id) router.push(`/sets/${id}`);
            }}
          >
            <CopyPlus className="size-4" /> Save as new version
          </Button>
          <Button
            variant="secondary"
            disabled={set.trackIds.length === 0}
            title={set.trackIds.length ? "Download a CSV prep sheet" : "Add tracks to export"}
            onClick={() => {
              const url = URL.createObjectURL(
                new Blob([setToCsv(set, analysis)], {
                  type: "text/csv;charset=utf-8",
                }),
              );
              const a = document.createElement("a");
              a.href = url;
              a.download = csvFileName(set);
              document.body.append(a);
              a.click();
              a.remove();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
              void setActions.markExported(set.id);
              toast("Prep sheet downloaded");
            }}
          >
            <Download className="size-4" /> Export CSV
          </Button>
          <Button
            variant="ghost"
            className="text-fg-subtle hover:text-risk"
            onClick={() => setConfirmDelete(true)}
            aria-label="Delete set"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>

      <PlanSummary set={set} plan={plan} />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        <RunningOrder
          set={set}
          plan={plan}
          transitions={analysis.transitions}
          onClear={() => setConfirmClear(true)}
          onAutoBuild={() => setAutoOpen(true)}
        />
        <TrackPicker
          set={set}
          tracks={data.tracks}
          nextTargetBpm={nextTargetBpm}
          lastTrack={plan.slots.at(-1)?.track ?? null}
        />
      </div>

      <SetAnalysisPanel set={set} analysis={analysis} />

      <AutoBuildDialog
        open={autoOpen}
        onClose={() => setAutoOpen(false)}
        set={set}
        current={plan.slots.map((s) => s.track)}
        library={data.tracks}
      />

      <Dialog open={editing} onClose={() => setEditing(false)} title="Edit set details">
        {editing ? (
          <SetForm
            initial={setToFormValues(set)}
            submitLabel="Save details"
            onSubmit={async (details) => {
              const ok = await setActions.updateDetails(set.id, details);
              if (ok) setEditing(false);
              return ok;
            }}
          />
        ) : null}
      </Dialog>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete set?"
        destructive
        confirmLabel="Delete set"
        body={
          <p>
            <span className="text-fg">{setLabel(set)}</span> and its running order will be deleted. Your tracks stay in
            your library.
          </p>
        }
        onClose={() => setConfirmDelete(false)}
        onConfirm={async () => {
          if (await setActions.remove(set.id, setLabel(set))) router.push("/sets");
        }}
      />
      <ConfirmDialog
        open={confirmClear}
        title="Clear the running order?"
        destructive
        confirmLabel="Clear"
        body={
          <p>All {pluralise(set.trackIds.length, "track")} will be removed from this set. They stay in your library.</p>
        }
        onClose={() => setConfirmClear(false)}
        onConfirm={async () => {
          if (await setActions.clear(set.id)) setConfirmClear(false);
        }}
      />
    </div>
  );
}

/* ------------------------------------------------------------- Summary */

function PlanSummary({ set, plan }: { set: DjSet; plan: SetPlan }) {
  const over = plan.remainingSec < 0;
  const direction = set.startBpm === set.endBpm ? "steady" : set.startBpm < set.endBpm ? "building" : "winding down";
  return (
    <Panel>
      <dl className="grid grid-cols-2 divide-ink-700 sm:grid-cols-4 sm:divide-x">
        <SummaryItem label="Planned">
          <span className="tnum font-mono">{formatDuration(plan.plannedSec)}</span>
          <span className="text-fg-subtle"> / {formatLongDuration(plan.targetSec)}</span>
        </SummaryItem>
        <SummaryItem label={over ? "Over target" : "Left to fill"}>
          <span
            className={cn(
              "tnum font-mono",
              over ? "text-experimental" : plan.remainingSec === 0 ? "text-excellent" : "",
            )}
          >
            {formatDuration(Math.abs(plan.remainingSec))}
          </span>
        </SummaryItem>
        <SummaryItem label="Tempo plan">
          <span className="tnum font-mono">
            {formatBpm(set.startBpm)} → {formatBpm(set.endBpm)}
          </span>
          <span className="text-[12px] text-fg-subtle"> {direction}</span>
        </SummaryItem>
        <SummaryItem label="Tracks">
          <span className="tnum font-mono">{set.trackIds.length}</span>
          {plan.bpmRange ? (
            <span className="text-[12px] text-fg-subtle">
              {" "}
              · {formatBpm(plan.bpmRange.min)} to {formatBpm(plan.bpmRange.max)} BPM
            </span>
          ) : null}
        </SummaryItem>
      </dl>
      <div className="px-4 pb-4">
        <div className="h-1.5 overflow-hidden rounded-full bg-ink-700">
          <div
            className={cn("h-full rounded-full transition-[width]", over ? "bg-experimental" : "bg-accent")}
            style={{ width: `${Math.min(100, plan.progress * 100)}%` }}
          />
        </div>
        <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-fg-subtle">
          <Info className="mt-px size-3 shrink-0" />
          Times add full track lengths end to end. Your real set will run shorter, depending on how long you mix each
          transition.
          {plan.unknownKeys || plan.unratedEnergy ? (
            <span className="text-experimental">
              {" "}
              {[
                plan.unknownKeys ? pluralise(plan.unknownKeys, "track") + " without a key" : "",
                plan.unratedEnergy ? pluralise(plan.unratedEnergy, "track") + " without an energy rating" : "",
              ]
                .filter(Boolean)
                .join(", ")}
              .
            </span>
          ) : null}
        </p>
      </div>
    </Panel>
  );
}

function SummaryItem({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="px-4 py-3">
      <dt className="text-[10px] uppercase tracking-[0.12em] text-fg-subtle">{label}</dt>
      <dd className="mt-1 text-[17px] font-semibold text-fg">{children}</dd>
    </div>
  );
}

/* ------------------------------------------------------- Running order */

function readDrag(e: DragEvent): { kind: "move"; from: number } | { kind: "add"; trackId: string } | null {
  const pos = e.dataTransfer.getData(POS_TYPE);
  if (pos !== "") return { kind: "move", from: Number(pos) };
  const trackId = e.dataTransfer.getData(TRACK_TYPE);
  if (trackId) return { kind: "add", trackId };
  return null;
}

const isOurDrag = (e: DragEvent) =>
  e.dataTransfer.types.includes(POS_TYPE) || e.dataTransfer.types.includes(TRACK_TYPE);

function RunningOrder({
  set,
  plan,
  transitions,
  onClear,
  onAutoBuild,
}: {
  set: DjSet;
  plan: SetPlan;
  transitions: AnalysedTransition[];
  onClear: () => void;
  onAutoBuild: () => void;
}) {
  /** Insertion point while dragging: 0..n, where n means "at the end". */
  const [dropAt, setDropAt] = useState<number | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const n = plan.slots.length;

  const drop = async (e: DragEvent, at: number) => {
    e.preventDefault();
    setDropAt(null);
    setDragging(null);
    const d = readDrag(e);
    if (!d) return;
    if (d.kind === "add") await setActions.addTracks(set.id, [d.trackId], at);
    else {
      const to = d.from < at ? at - 1 : at;
      if (to !== d.from) await setActions.move(set.id, d.from, to);
    }
  };

  const overRow = (e: DragEvent<HTMLLIElement>, index: number) => {
    if (!isOurDrag(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = e.dataTransfer.types.includes(POS_TYPE) ? "move" : "copy";
    const r = e.currentTarget.getBoundingClientRect();
    setDropAt(e.clientY < r.top + r.height / 2 ? index : index + 1);
  };

  return (
    <Panel>
      <PanelHeader
        title="Running order"
        description={
          n ? "Drag to reorder, or use the arrows. Drop tracks from your library anywhere in the list." : undefined
        }
        action={
          n ? (
            <div className="flex gap-1">
              <Button size="sm" variant="secondary" onClick={onAutoBuild}>
                <Wand2 className="size-3.5" /> Auto-build
              </Button>
              <Button size="sm" variant="ghost" onClick={onClear}>
                Clear
              </Button>
            </div>
          ) : null
        }
      />
      {n === 0 ? (
        <div
          onDragOver={(e) => {
            if (!isOurDrag(e)) return;
            e.preventDefault();
            setDropAt(0);
          }}
          onDragLeave={() => setDropAt(null)}
          onDrop={(e) => drop(e, 0)}
          className={cn(
            "m-3 rounded-md border border-dashed",
            dropAt === 0 ? "border-accent bg-accent-soft" : "border-ink-600",
          )}
        >
          <EmptyState
            icon={ListMusic}
            title="Start your running order"
            description={
              <>
                Let Auto-build pick tracks that mix well for your tempo plan, or add them yourself with the{" "}
                <Plus className="inline size-3" /> button or by dragging them here.
              </>
            }
            action={
              <Button onClick={onAutoBuild}>
                <Wand2 className="size-4" /> Build it for me
              </Button>
            }
          />
        </div>
      ) : (
        <ol
          aria-label="Running order"
          className="divide-y divide-ink-800"
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropAt(null);
          }}
        >
          {plan.slots.map((slot) => (
            <OrderRow
              key={slot.track.id}
              slot={slot}
              transition={slot.index > 0 ? transitions[slot.index - 1] : undefined}
              total={n}
              setId={set.id}
              dragging={dragging === slot.index}
              lineBefore={dropAt === slot.index}
              lineAfter={dropAt === n && slot.index === n - 1}
              onDragStart={(e) => {
                e.dataTransfer.setData(POS_TYPE, String(slot.index));
                e.dataTransfer.setData("text/plain", `${slot.track.artist} - ${slot.track.title}`);
                e.dataTransfer.effectAllowed = "move";
                setDragging(slot.index);
              }}
              onDragEnd={() => {
                setDragging(null);
                setDropAt(null);
              }}
              onDragOver={(e) => overRow(e, slot.index)}
              onDrop={(e) => drop(e, dropAt ?? slot.index)}
            />
          ))}
        </ol>
      )}
      {n > 0 ? (
        <div className="flex items-center justify-between border-t border-ink-700 px-4 py-2.5 text-[12px] text-fg-subtle">
          <span>Ends at {formatDuration(plan.plannedSec)}</span>
          <a href="#add-tracks" className="text-accent hover:text-accent-hover lg:hidden">
            Add tracks
          </a>
        </div>
      ) : null}
    </Panel>
  );
}

function OrderRow({
  slot,
  transition,
  total,
  setId,
  dragging,
  lineBefore,
  lineAfter,
  ...drag
}: {
  slot: PlannedSlot;
  transition?: AnalysedTransition;
  total: number;
  setId: string;
  dragging: boolean;
  lineBefore: boolean;
  lineAfter: boolean;
  onDragStart: (e: DragEvent<HTMLLIElement>) => void;
  onDragEnd: () => void;
  onDragOver: (e: DragEvent<HTMLLIElement>) => void;
  onDrop: (e: DragEvent<HTMLLIElement>) => void;
}) {
  const { track: t, index } = slot;
  const off = Math.abs(slot.bpmOffset) > BPM_TOLERANCE;
  return (
    <li draggable {...drag} className={cn("group relative", dragging && "opacity-40")}>
      {lineBefore ? <span className="pointer-events-none absolute inset-x-2 -top-px h-0.5 rounded bg-accent" /> : null}
      {lineAfter ? (
        <span className="pointer-events-none absolute inset-x-2 -bottom-px h-0.5 rounded bg-accent" />
      ) : null}
      {transition ? <TransitionStrip setId={setId} transition={transition} /> : null}
      <div
        className={cn(
          "grid grid-cols-[20px_22px_minmax(0,1fr)_auto] items-center gap-x-3 px-3 py-2 sm:grid-cols-[20px_22px_52px_minmax(0,1fr)_74px_64px_78px_48px_auto]",
          !dragging && "hover:bg-ink-850",
        )}
      >
        <GripVertical className="size-4 cursor-grab text-fg-subtle active:cursor-grabbing" aria-hidden />
        <span className="tnum text-right font-mono text-[12px] text-fg-subtle">{index + 1}</span>
        <span className="tnum hidden font-mono text-[11px] text-fg-subtle sm:block" title="Starts at">
          {formatDuration(slot.startSec)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[13px] text-fg">{t.title}</p>
          <p className="truncate text-[11px] text-fg-subtle">
            {t.artist}
            <span className="sm:hidden">
              {" "}
              · {formatBpm(t.bpm)} BPM · {t.camelotKey ?? "no key"} · {formatDuration(t.durationSec)}
            </span>
          </p>
        </div>
        <div className="hidden text-right sm:block">
          <p className="tnum font-mono text-[12px] text-fg-muted">{formatBpm(t.bpm)}</p>
          <p
            className={cn("tnum font-mono text-[10px]", off ? "text-experimental" : "text-fg-subtle")}
            title={`The tempo plan expects about ${formatBpm(slot.targetBpm)} BPM here`}
          >
            {off
              ? `${slot.bpmOffset > 0 ? "+" : ""}${formatBpm(slot.bpmOffset)} vs plan`
              : `plan ${formatBpm(slot.targetBpm)}`}
          </p>
        </div>
        <span className="hidden sm:block">
          <KeyBadge camelot={t.camelotKey} />
        </span>
        <span className="hidden sm:block">
          <EnergyMeter value={t.energy} unset={t.energyUnset} />
        </span>
        <span className="tnum hidden text-right font-mono text-[12px] text-fg-subtle sm:block">
          {formatDuration(t.durationSec)}
        </span>
        <div className="flex justify-end gap-0.5">
          <IconButton
            label={`Move ${t.title} up`}
            disabled={index === 0}
            onClick={() => setActions.move(setId, index, index - 1)}
          >
            <ArrowUp className="size-3.5" />
          </IconButton>
          <IconButton
            label={`Move ${t.title} down`}
            disabled={index === total - 1}
            onClick={() => setActions.move(setId, index, index + 1)}
          >
            <ArrowDown className="size-3.5" />
          </IconButton>
          <IconButton label={`Remove ${t.title} from set`} danger onClick={() => setActions.removeTrack(setId, t.id)}>
            <X className="size-3.5" />
          </IconButton>
        </div>
      </div>
    </li>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        "grid size-7 place-items-center rounded-sm text-fg-subtle disabled:opacity-25",
        danger ? "hover:bg-risk/15 hover:text-risk" : "hover:bg-ink-700 hover:text-fg",
      )}
    >
      {children}
    </button>
  );
}

/* --------------------------------------------------------------- Picker */

function TrackPicker({
  set,
  tracks,
  nextTargetBpm,
  lastTrack,
}: {
  set: DjSet;
  tracks: Track[];
  nextTargetBpm: number;
  lastTrack: Track | null;
}) {
  const [search, setSearch] = useState("");
  const [nearPlan, setNearPlan] = useState(false);
  const [mixes, setMixes] = useState(false);
  const [hideAdded, setHideAdded] = useState(true);
  const [limit, setLimit] = useState(PICKER_PAGE);
  const deferred = useDeferredValue(search);
  const inSet = useMemo(() => new Set(set.trackIds), [set.trackIds]);

  const results = useMemo(() => {
    const base = queryLibrary(tracks, {
      ...DEFAULT_QUERY,
      search: deferred,
      sortKey: "bpm",
      sortDir: "asc",
    });
    const keep = (t: Track) =>
      (!hideAdded || !inSet.has(t.id)) && (!nearPlan || Math.abs(t.bpm - nextTargetBpm) <= NEAR_BPM);
    if (mixes && lastTrack) {
      // Best matches first, so the DJ sees the safest next track at the top.
      const allowed = new Set(base.filter(keep).map((t) => t.id));
      return suggestNext(lastTrack, tracks, inSet, Infinity)
        .filter((x) => allowed.has(x.track.id))
        .map((x) => x.track);
    }
    return base.filter(keep);
  }, [tracks, deferred, hideAdded, inSet, nearPlan, nextTargetBpm, mixes, lastTrack]);
  const visible = results.slice(0, limit);

  return (
    <Panel id="add-tracks" className="scroll-mt-20 lg:sticky lg:top-20">
      <PanelHeader title="Add tracks" description={`${pluralise(tracks.length, "track")} in your library`} />
      <div className="space-y-2.5 border-b border-ink-700 p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-subtle" />
          <Input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setLimit(PICKER_PAGE);
            }}
            placeholder="Search title, artist or genre"
            aria-label="Search library"
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] text-fg-muted">
          <label className="flex items-center gap-2">
            <Checkbox checked={nearPlan} onChange={(e) => setNearPlan(e.target.checked)} />
            Near plan ({formatBpm(nextTargetBpm)} ±{NEAR_BPM} BPM)
          </label>
          <label
            className={cn("flex items-center gap-2", !lastTrack && "opacity-50")}
            title={lastTrack ? `Key and tempo work after ${lastTrack.title}` : "Add a track first"}
          >
            <Checkbox
              checked={mixes && !!lastTrack}
              disabled={!lastTrack}
              onChange={(e) => setMixes(e.target.checked)}
            />
            Mixes with last track
          </label>
          <label className="flex items-center gap-2">
            <Checkbox checked={hideAdded} onChange={(e) => setHideAdded(e.target.checked)} />
            Hide tracks in set
          </label>
        </div>
      </div>
      {tracks.length === 0 ? (
        <EmptyState
          icon={ListMusic}
          title="Your library is empty"
          description="Import a Rekordbox XML or add tracks to your library first."
          action={
            <ButtonLink href="/import" size="sm">
              Import XML
            </ButtonLink>
          }
        />
      ) : results.length === 0 ? (
        <p className="px-4 py-8 text-center text-[13px] text-fg-subtle">
          {mixes && lastTrack ? `Nothing in your library mixes cleanly after ${lastTrack.title}.` : "No tracks match."}
        </p>
      ) : (
        <ul className="max-h-[60vh] divide-y divide-ink-800 overflow-y-auto lg:max-h-[calc(100vh-17rem)]">
          {visible.map((t) => {
            const added = inSet.has(t.id);
            return (
              <li
                key={t.id}
                draggable={!added}
                onDragStart={(e) => {
                  e.dataTransfer.setData(TRACK_TYPE, t.id);
                  e.dataTransfer.setData("text/plain", `${t.artist} - ${t.title}`);
                  e.dataTransfer.effectAllowed = "copy";
                }}
                className={cn(
                  "flex items-center gap-3 px-3 py-2",
                  added ? "opacity-50" : "cursor-grab hover:bg-ink-850",
                )}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] text-fg">{t.title}</p>
                  <p className="truncate text-[11px] text-fg-subtle">{t.artist}</p>
                </div>
                <span className="tnum w-11 text-right font-mono text-[12px] text-fg-muted">{formatBpm(t.bpm)}</span>
                <KeyBadge camelot={t.camelotKey} />
                <span className="tnum hidden w-10 text-right font-mono text-[11px] text-fg-subtle sm:block">
                  {formatDuration(t.durationSec)}
                </span>
                {added ? (
                  <span className="grid size-7 place-items-center text-excellent" title="In this set">
                    <Check className="size-4" />
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActions.addTracks(set.id, [t.id])}
                    className="grid size-7 place-items-center rounded-sm border border-ink-600 text-fg-muted hover:border-accent hover:bg-accent-soft hover:text-fg"
                    aria-label={`Add ${t.title} to set`}
                    title="Add to end of set"
                  >
                    <Plus className="size-4" />
                  </button>
                )}
              </li>
            );
          })}
          {results.length > visible.length ? (
            <li className="flex justify-center p-3">
              <Button size="sm" variant="secondary" onClick={() => setLimit((l) => l + PICKER_PAGE)}>
                Show more ({results.length - visible.length})
              </Button>
            </li>
          ) : null}
        </ul>
      )}
    </Panel>
  );
}
