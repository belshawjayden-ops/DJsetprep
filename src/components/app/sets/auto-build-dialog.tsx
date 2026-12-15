"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, Info, Wand2 } from "lucide-react";
import {
  ENERGY_SHAPES,
  ENERGY_SHAPE_LABEL,
  autoBuild,
  autoOrder,
  type AutoBuildOptions,
  type EnergyShape,
} from "@/lib/music/auto-build";
import { analyseSet } from "@/lib/domain/set-analysis";
import type { DjSet, Track } from "@/lib/domain/schemas";
import { formatBpm, formatDuration, pluralise } from "@/lib/format";
import { cn } from "@/lib/utils";
import { setActions } from "@/hooks/use-set-actions";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { KeyBadge } from "@/components/music/key-badge";
import { EnergyMeter } from "@/components/music/energy-meter";
import { TierLabel } from "./transition-strip";

type Mode = "fill" | "replace" | "reorder";

const MODE_LABEL: Record<Mode, { label: string; hint: string }> = {
  fill: { label: "Keep my tracks, fill the rest", hint: "Continues from your last track" },
  replace: { label: "Start again", hint: "Builds a new running order from your library" },
  reorder: { label: "Re-order my tracks", hint: "Same tracks, smoothest order" },
};

const NO_GENRE = "\u0000none";

export function AutoBuildDialog({
  open,
  onClose,
  set,
  current,
  library,
}: {
  open: boolean;
  onClose: () => void;
  set: DjSet;
  /** Tracks currently in the set, in order. */
  current: Track[];
  library: Track[];
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Auto-build"
      description="Picks and orders tracks using key, tempo and energy. You review it before anything changes."
      className="max-w-2xl"
    >
      {open ? <Body set={set} current={current} library={library} onClose={onClose} /> : null}
    </Dialog>
  );
}

function Body({ set, current, library, onClose }: { set: DjSet; current: Track[]; library: Track[]; onClose: () => void }) {
  const planned = current.reduce((s, t) => s + t.durationSec, 0);
  const targetSec = set.targetDurationMin * 60;
  const modes: Mode[] = current.length === 0 ? [] : current.length >= 3 ? ["fill", "replace", "reorder"] : ["fill", "replace"];
  const [mode, setMode] = useState<Mode>(current.length === 0 ? "replace" : planned < targetSec - 120 ? "fill" : "reorder");
  const [shape, setShape] = useState<EnergyShape>(set.startBpm < set.endBpm ? "build" : "steady");
  const [genres, setGenres] = useState<Set<string>>(new Set());
  const [result, setResult] = useState<{ tracks: Track[]; short: boolean } | null>(null);
  const [saving, setSaving] = useState(false);

  const genreCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const t of library) m.set(t.genre ?? NO_GENRE, (m.get(t.genre ?? NO_GENRE) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [library]);

  const pool = useMemo(
    () => (genres.size ? library.filter((t) => genres.has(t.genre ?? NO_GENRE)) : library),
    [library, genres],
  );
  const unrated = (mode === "reorder" ? current : pool).filter((t) => t.energyUnset).length;
  const opts: AutoBuildOptions = { targetSec, startBpm: set.startBpm, endBpm: set.endBpm, shape };

  const run = () => {
    if (mode === "reorder") return setResult({ tracks: autoOrder(current, opts), short: false });
    const keep = mode === "fill" ? current : [];
    const r = autoBuild(pool, opts, keep);
    setResult({ tracks: r.tracks, short: r.short });
  };

  if (result) {
    return (
      <Preview
        set={set}
        tracks={result.tracks}
        short={result.short}
        keptCount={mode === "fill" ? current.length : 0}
        saving={saving}
        onBack={() => setResult(null)}
        onUse={async () => {
          setSaving(true);
          const ok = await setActions.setOrder(
            set.id,
            result.tracks.map((t) => t.id),
            mode === "reorder" ? "Running order re-ordered" : `Running order built: ${pluralise(result.tracks.length, "track")}`,
          );
          setSaving(false);
          if (ok) onClose();
        }}
      />
    );
  }

  return (
    <div className="space-y-5 px-5 py-4">
      {modes.length ? (
        <Choice label="What should it do?">
          {modes.map((m) => (
            <Option key={m} name="mode" checked={mode === m} onChange={() => setMode(m)} {...MODE_LABEL[m]} />
          ))}
        </Choice>
      ) : null}

      <Choice label="Energy shape">
        {ENERGY_SHAPES.map((s) => (
          <Option key={s} name="shape" checked={shape === s} onChange={() => setShape(s)} {...ENERGY_SHAPE_LABEL[s]} />
        ))}
      </Choice>

      {mode !== "reorder" && genreCounts.length > 1 ? (
        <div>
          <p className="mb-2 text-[12px] font-medium text-fg-muted">
            Genres <span className="font-normal text-fg-subtle">· none selected uses all</span>
          </p>
          <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
            {genreCounts.map(([g, n]) => {
              const on = genres.has(g);
              return (
                <button
                  key={g}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    setGenres((prev) => {
                      const next = new Set(prev);
                      if (on) next.delete(g);
                      else next.add(g);
                      return next;
                    })
                  }
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-[12px]",
                    on ? "border-accent bg-accent-soft text-fg" : "border-ink-600 text-fg-muted hover:border-ink-500",
                  )}
                >
                  {g === NO_GENRE ? "No genre" : g} <span className="text-fg-subtle">{n}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {shape !== "ignore" && unrated > 0 ? (
        <p className="flex items-start gap-2 rounded-md border border-ink-700 bg-ink-850 p-3 text-[12px] leading-relaxed text-fg-muted">
          <Info className="mt-0.5 size-3.5 shrink-0 text-accent" />
          <span>
            {pluralise(unrated, "track")} {unrated === 1 ? "has" : "have"} no energy rating, so the energy shape can only
            use the rest.{" "}
            <Link href="/library/analyse" className="text-accent hover:text-accent-hover">
              Measure them from your audio
            </Link>{" "}
            or{" "}
            <Link href="/library/rate" className="text-accent hover:text-accent-hover">
              rate them yourself
            </Link>{" "}
            for better results.
          </span>
        </p>
      ) : null}

      <div className="flex items-center justify-between gap-3 border-t border-ink-700 pt-4">
        <p className="text-[12px] text-fg-subtle">
          {formatBpm(set.startBpm)} → {formatBpm(set.endBpm)} BPM · {set.targetDurationMin} min
          {mode !== "reorder" ? ` · ${pluralise(pool.length, "track")} to pick from` : ""}
        </p>
        <Button onClick={run} disabled={mode !== "reorder" && pool.length === 0}>
          <Wand2 className="size-4" /> {mode === "reorder" ? "Re-order" : "Build"}
        </Button>
      </div>
    </div>
  );
}

function Preview({
  set,
  tracks,
  short,
  keptCount,
  saving,
  onBack,
  onUse,
}: {
  set: DjSet;
  tracks: Track[];
  short: boolean;
  keptCount: number;
  saving: boolean;
  onBack: () => void;
  onUse: () => void;
}) {
  const analysis = useMemo(
    () =>
      analyseSet(
        { ...set, trackIds: tracks.map((t) => t.id), transitionOverrides: undefined },
        new Map(tracks.map((t) => [t.id, t])),
      ),
    [set, tracks],
  );
  const c = analysis.counts;
  return (
    <div>
      <div className="space-y-2 border-b border-ink-700 px-5 py-3 text-[13px]">
        <p className="text-fg">
          {pluralise(tracks.length, "track")} · {formatDuration(analysis.plan.plannedSec)} of {set.targetDurationMin} min
          {keptCount ? <span className="text-fg-subtle"> · your first {keptCount} kept</span> : null}
        </p>
        <p className="text-[12px] text-fg-muted">
          {[
            c.excellent && `${c.excellent} Excellent`,
            c.compatible && `${c.compatible} Compatible`,
            c.experimental && `${c.experimental} Experimental`,
            c.risk && `${c.risk} Risky`,
            c.unknown && `${c.unknown} key unknown`,
          ]
            .filter(Boolean)
            .join(" · ") || "Add more tracks to rate transitions"}
        </p>
        {short ? (
          <p className="text-[12px] text-experimental">
            Not enough matching tracks to fill {set.targetDurationMin} minutes. Try more genres, or widen the tempo plan.
          </p>
        ) : null}
      </div>
      <ol className="max-h-[50vh] overflow-y-auto px-3 py-2" aria-label="Suggested running order">
        {analysis.plan.slots.map((slot, i) => (
          <li key={slot.track.id}>
            {i > 0 ? (
              <div className="py-0.5 pl-9 text-[11px]">
                <TierLabel tier={analysis.transitions[i - 1].tier} />
                <span className="text-fg-subtle"> {analysis.transitions[i - 1].report.summary}</span>
              </div>
            ) : null}
            <div className="grid grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-x-3 rounded-sm px-2 py-1.5 sm:grid-cols-[24px_minmax(0,1fr)_48px_52px_70px]">
              <span className="tnum text-right font-mono text-[12px] text-fg-subtle">{i + 1}</span>
              <div className="min-w-0">
                <p className="truncate text-[13px] text-fg">{slot.track.title}</p>
                <p className="truncate text-[11px] text-fg-subtle">{slot.track.artist}</p>
              </div>
              <span className="tnum text-right font-mono text-[12px] text-fg-muted">{formatBpm(slot.track.bpm)}</span>
              <span className="hidden sm:block">
                <KeyBadge camelot={slot.track.camelotKey} />
              </span>
              <span className="hidden sm:block">
                <EnergyMeter value={slot.track.energy} unset={slot.track.energyUnset} />
              </span>
            </div>
          </li>
        ))}
      </ol>
      <footer className="flex items-center justify-between gap-2 border-t border-ink-700 px-5 py-3.5">
        <Button variant="ghost" size="sm" onClick={onBack} disabled={saving}>
          <ArrowLeft className="size-4" /> Change options
        </Button>
        <Button size="sm" onClick={onUse} disabled={saving || tracks.length === 0}>
          Use this running order
        </Button>
      </footer>
    </div>
  );
}

function Choice({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 text-[12px] font-medium text-fg-muted">{label}</legend>
      <div className="grid gap-2 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

function Option({
  name,
  label,
  hint,
  checked,
  onChange,
}: {
  name: string;
  label: string;
  hint: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-2.5 rounded-md border p-2.5",
        checked ? "border-accent bg-accent-soft" : "border-ink-600 hover:border-ink-500",
      )}
    >
      <input type="radio" name={name} checked={checked} onChange={onChange} className="mt-0.5 accent-[#2f86ff]" />
      <span>
        <span className="block text-[13px] text-fg">{label}</span>
        <span className="block text-[11px] text-fg-subtle">{hint}</span>
      </span>
    </label>
  );
}
