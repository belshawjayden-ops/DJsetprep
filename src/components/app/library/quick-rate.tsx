"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Gauge, Undo2 } from "lucide-react";
import { useWorkspace } from "@/hooks/use-workspace";
import { setActions } from "@/hooks/use-set-actions";
import type { Track } from "@/lib/domain/schemas";
import { formatBpm, formatDuration, pluralise } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/ui/panel";
import { Button, ButtonLink } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { KeyBadge } from "@/components/music/key-badge";
import { energyColour } from "@/components/music/energy-meter";

const GUIDE: Array<[string, string]> = [
  ["1 to 3", "Warm-up, deep, minimal"],
  ["4 to 6", "Groove, building"],
  ["7 to 8", "Driving, big room"],
  ["9 to 10", "Peak time, the biggest moments"],
];

/** Unrated tracks grouped by genre, then tempo, so similar tracks come together. */
function queueFrom(tracks: Track[]): string[] {
  return tracks
    .filter((t) => t.energyUnset)
    .sort((a, b) => (a.genre ?? "~").localeCompare(b.genre ?? "~") || a.bpm - b.bpm || a.title.localeCompare(b.title))
    .map((t) => t.id);
}

export function QuickRate() {
  const ws = useWorkspace();
  const header = (
    <PageHeader
      title="Quick rate energy"
      description="One track at a time. Press 1 to 9, or 0 for 10. Your ratings power the energy curve and Auto-build."
      actions={
        <ButtonLink href="/library" variant="secondary">
          <ArrowLeft className="size-4" /> Library
        </ButtonLink>
      }
    />
  );
  if (ws.status !== "ready") {
    return (
      <div className="space-y-6">
        {header}
        {ws.status === "error" ? <p className="text-[13px] text-risk">{ws.error}</p> : <Skeleton className="h-80 max-w-2xl" />}
      </div>
    );
  }
  return (
    <div className="space-y-6">
      {header}
      <Rater tracks={ws.data.tracks} />
    </div>
  );
}

function Rater({ tracks }: { tracks: Track[] }) {
  // The queue is fixed when the page opens, so tracks do not jump around as you rate.
  const [queue] = useState(() => queueFrom(tracks));
  const [pos, setPos] = useState(0);
  const [last, setLast] = useState<{ id: string; energy: number } | null>(null);
  const byId = new Map(tracks.map((t) => [t.id, t]));
  const current = pos < queue.length ? byId.get(queue[pos]) : undefined;
  const ratedCount = queue.filter((id) => byId.get(id) && !byId.get(id)!.energyUnset).length;

  const rate = useCallback(
    (energy: number) => {
      if (!current) return;
      setLast({ id: current.id, energy });
      setPos((p) => p + 1);
      // Saved in the background; a failure shows a message and reloads what was saved.
      void setActions.setEnergy([current.id], energy, { quiet: true });
    },
    [current],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        rate(e.key === "0" ? 10 : Number(e.key));
      } else if (e.key === "ArrowRight" || e.key.toLowerCase() === "s") {
        e.preventDefault();
        setPos((p) => Math.min(queue.length, p + 1));
      } else if (e.key === "ArrowLeft" || e.key === "Backspace") {
        e.preventDefault();
        setPos((p) => Math.max(0, p - 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rate, queue.length]);

  if (queue.length === 0) {
    return (
      <Panel className="max-w-2xl p-8 text-center">
        <CheckCircle2 className="mx-auto size-8 text-excellent" />
        <p className="mt-3 text-[15px] font-medium text-fg">Every track has an energy rating</p>
        <p className="mt-1 text-[13px] text-fg-muted">Change any rating from the Library.</p>
        <ButtonLink href="/sets" className="mt-5">
          Build a set
        </ButtonLink>
      </Panel>
    );
  }

  const lastTrack = last ? byId.get(last.id) : undefined;

  return (
    <div className="grid max-w-4xl gap-5 lg:grid-cols-[minmax(0,1fr)_240px]">
      <Panel className="p-5 sm:p-6">
        <div className="flex items-center justify-between text-[12px] text-fg-subtle">
          <span>
            Track <span className="tnum font-mono text-fg-muted">{Math.min(pos + 1, queue.length)}</span> of{" "}
            <span className="tnum font-mono">{queue.length}</span>
          </span>
          <span className="tnum">{ratedCount} rated</span>
        </div>
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-ink-700">
          <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${(pos / queue.length) * 100}%` }} />
        </div>

        {current ? (
          <>
            <div className="mt-6 min-h-[92px]" aria-live="polite">
              <p className="text-[22px] font-semibold leading-tight tracking-tight text-fg">{current.title}</p>
              <p className="mt-1 text-[15px] text-fg-muted">{current.artist}</p>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-[12px] text-fg-subtle">
                <span className="tnum font-mono text-fg-muted">{formatBpm(current.bpm)} BPM</span>
                <KeyBadge camelot={current.camelotKey} />
                <span>{current.genre ?? "No genre"}</span>
                <span className="tnum font-mono">{formatDuration(current.durationSec)}</span>
                {!current.energyUnset ? <span className="text-accent">Rated {current.energy}</span> : null}
              </div>
            </div>
            <div className="mt-6 grid grid-cols-5 gap-2 sm:grid-cols-10" role="group" aria-label="Energy rating">
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => rate(n)}
                  aria-label={`Energy ${n}`}
                  className={cn(
                    "tnum flex h-12 flex-col items-center justify-center rounded-md border border-ink-600 font-mono text-[15px] text-fg hover:border-accent hover:bg-accent-soft",
                    !current.energyUnset && current.energy === n && "border-accent bg-accent-soft",
                  )}
                >
                  {n}
                  <span className="mt-1 h-0.5 w-5 rounded" style={{ background: energyColour(n) }} />
                </button>
              ))}
            </div>
            <div className="mt-4 flex justify-between">
              <Button variant="ghost" size="sm" onClick={() => setPos((p) => Math.max(0, p - 1))} disabled={pos === 0}>
                <Undo2 className="size-3.5" /> Back
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setPos((p) => p + 1)}>
                Skip <ArrowRight className="size-3.5" />
              </Button>
            </div>
          </>
        ) : (
          <div className="py-10 text-center">
            <CheckCircle2 className="mx-auto size-8 text-excellent" />
            <p className="mt-3 text-[15px] font-medium text-fg">
              Done: {pluralise(ratedCount, "track")} rated
              {queue.length - ratedCount ? `, ${queue.length - ratedCount} skipped` : ""}
            </p>
            <div className="mt-5 flex justify-center gap-2">
              <ButtonLink href="/sets">Build a set</ButtonLink>
              <Button variant="secondary" onClick={() => setPos(0)}>
                Go through again
              </Button>
            </div>
          </div>
        )}
      </Panel>

      <aside className="space-y-4">
        <Panel className="p-4">
          <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] text-fg-subtle">
            <Gauge className="size-3.5" /> Guide
          </p>
          <dl className="mt-2 space-y-1.5 text-[12px]">
            {GUIDE.map(([k, v]) => (
              <div key={k} className="flex gap-2">
                <dt className="tnum w-14 shrink-0 font-mono text-fg-muted">{k}</dt>
                <dd className="text-fg-subtle">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[11px] leading-relaxed text-fg-subtle">
            Compare with your own tracks rather than any absolute scale. Keys: 1 to 9, 0 for 10, → skip, ← back.
          </p>
        </Panel>
        {lastTrack && last ? (
          <Panel className="p-4">
            <p className="text-[11px] uppercase tracking-[0.12em] text-fg-subtle">Last rated</p>
            <p className="mt-1.5 truncate text-[13px] text-fg">{lastTrack.title}</p>
            <p className="text-[12px] text-fg-muted">Energy {last.energy}</p>
          </Panel>
        ) : null}
        <p className="px-1 text-[11px] text-fg-subtle">
          Each rating saves as you go. Lots to do?{" "}
          <Link href="/library/analyse" className="text-accent hover:text-accent-hover">
            Measure them from your audio
          </Link>
          .{" "}
          <Link href="/library" className="text-accent hover:text-accent-hover">
            Back to library
          </Link>
        </p>
      </aside>
    </div>
  );
}
