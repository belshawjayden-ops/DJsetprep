"use client";

import { useMemo, useRef, useState } from "react";
import { ArrowLeft, AudioLines, CheckCircle2, FolderOpen, Loader2, ShieldCheck } from "lucide-react";
import { useWorkspace } from "@/hooks/use-workspace";
import { setActions } from "@/hooks/use-set-actions";
import type { Track } from "@/lib/domain/schemas";
import { pluralise } from "@/lib/format";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/app/page-header";
import { Panel } from "@/components/ui/panel";
import { Button, ButtonLink } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { EnergyMeter } from "@/components/music/energy-meter";
import { candidatesFor, confirmByDuration, isAudioFileName, type FileCandidate } from "@/lib/audio/match";
import { describeFeatures, energiesFromFeatures, extractFeatures, type AudioFeatures } from "@/lib/audio/features";
import { decodeToMono } from "@/lib/audio/decode";
import { readFeatureCache, writeFeatureCache } from "@/lib/audio/feature-cache";

export function AnalyseAudio() {
  const ws = useWorkspace();
  const header = (
    <PageHeader
      title="Measure energy from your audio"
      description="Pick your music folder. The app listens to each file on this device and estimates its energy from 1 to 10."
      actions={
        <ButtonLink href="/library" variant="secondary">
          <ArrowLeft className="size-4" /> Library
        </ButtonLink>
      }
    />
  );
  return (
    <div className="space-y-6">
      {header}
      {ws.status === "ready" ? (
        <Analyser tracks={ws.data.tracks} />
      ) : ws.status === "error" ? (
        <p className="text-[13px] text-risk">{ws.error}</p>
      ) : (
        <Skeleton className="h-72 max-w-3xl" />
      )}
    </div>
  );
}

type Job = { file: File; candidates: FileCandidate[] };
type Phase =
  | { kind: "pick" }
  | { kind: "ready"; jobs: Job[]; audioFiles: number }
  | { kind: "running"; done: number; total: number; current: string }
  | { kind: "review"; results: Result[]; problems: Problems }
  | { kind: "saved"; count: number };
type Result = { track: Track; energy: number; reasons: string[] };
type Problems = { unreadable: string[]; lengthMismatch: string[]; cancelled: boolean };

function Analyser({ tracks }: { tracks: Track[] }) {
  const [phase, setPhase] = useState<Phase>({ kind: "pick" });
  const [includeRated, setIncludeRated] = useState(false);
  const [saving, setSaving] = useState(false);
  const cancelRef = useRef(false);
  const folderRef = useRef<HTMLInputElement>(null);
  const filesRef = useRef<HTMLInputElement>(null);
  const byId = useMemo(() => new Map(tracks.map((t) => [t.id, t])), [tracks]);
  const unrated = tracks.filter((t) => t.energyUnset).length;

  const targets = useMemo(
    () => tracks.filter((t) => includeRated || t.energyUnset),
    [tracks, includeRated],
  );

  function onPick(list: FileList | null) {
    if (!list || list.length === 0) return;
    const files = Array.from(list).filter((f) => isAudioFileName(f.name));
    const cands = candidatesFor(
      files.map((f) => f.name),
      targets,
    );
    // One file per track: keep the file with the best name match.
    const best = new Map<string, { job: Job; score: number }>();
    const jobs: Job[] = [];
    files.forEach((file, i) => {
      const c = cands[i];
      if (!c.length) return;
      if (c.length === 1 || c[0].score - c[1].score > 0.05) {
        const prev = best.get(c[0].trackId);
        if (prev && prev.score >= c[0].score) return;
        const job = { file, candidates: [c[0]] };
        best.set(c[0].trackId, { job, score: c[0].score });
      } else jobs.push({ file, candidates: c }); // close call: the file length decides
    });
    setPhase({ kind: "ready", jobs: [...[...best.values()].map((b) => b.job), ...jobs], audioFiles: files.length });
  }

  async function run(jobs: Job[]) {
    cancelRef.current = false;
    const measured = new Map<string, AudioFeatures>();
    const problems: Problems = { unreadable: [], lengthMismatch: [], cancelled: false };
    for (let i = 0; i < jobs.length; i++) {
      if (cancelRef.current) {
        problems.cancelled = true;
        break;
      }
      const { file, candidates } = jobs[i];
      setPhase({ kind: "running", done: i, total: jobs.length, current: file.name });
      // Let the progress bar paint between files.
      await new Promise((r) => setTimeout(r, 0));
      try {
        const { samples, durationSec } = await decodeToMono(file);
        const trackId = confirmByDuration(
          candidates.filter((c) => !measured.has(c.trackId)),
          durationSec,
          byId,
        );
        if (!trackId) {
          problems.lengthMismatch.push(file.name);
          continue;
        }
        const f = extractFeatures(samples);
        if (f) measured.set(trackId, f);
        else problems.unreadable.push(file.name);
      } catch {
        problems.unreadable.push(file.name);
      }
    }
    // Rank against everything measured on this device before, for a steadier scale.
    const cache = readFeatureCache();
    for (const [id, f] of measured) cache.set(id, f);
    for (const id of [...cache.keys()]) if (!byId.has(id)) cache.delete(id);
    writeFeatureCache(cache);
    const pool = [...cache].map(([id, features]) => ({ id, features, bpm: byId.get(id)!.bpm }));
    const energies = energiesFromFeatures(pool);
    const all = [...cache.values()];
    const results: Result[] = [...measured]
      .map(([id, f]) => ({ track: byId.get(id)!, energy: energies.get(id)!, reasons: describeFeatures(f, all) }))
      .sort((a, b) => b.energy - a.energy || a.track.title.localeCompare(b.track.title));
    setPhase({ kind: "review", results, problems });
  }

  async function save(results: Result[]) {
    setSaving(true);
    const ok = await setActions.setEnergies(new Map(results.map((r) => [r.track.id, r.energy])));
    setSaving(false);
    if (ok) setPhase({ kind: "saved", count: results.length });
  }

  if (phase.kind === "saved") {
    return (
      <Panel className="max-w-3xl p-8 text-center">
        <CheckCircle2 className="mx-auto size-8 text-excellent" />
        <p className="mt-3 text-[15px] font-medium text-fg">Energy saved on {pluralise(phase.count, "track")}</p>
        <p className="mt-1 text-[13px] text-fg-muted">You can change any of them in the Library.</p>
        <div className="mt-5 flex justify-center gap-2">
          <ButtonLink href="/sets">Build a set</ButtonLink>
          <ButtonLink href="/library" variant="secondary">
            Library
          </ButtonLink>
        </div>
      </Panel>
    );
  }

  if (phase.kind === "running") {
    return (
      <Panel className="max-w-3xl p-6">
        <div className="flex items-center justify-between text-[13px]">
          <span className="flex items-center gap-2 text-fg">
            <Loader2 className="size-4 animate-spin text-accent" /> Listening to your tracks
          </span>
          <span className="tnum font-mono text-fg-muted">
            {phase.done} / {phase.total}
          </span>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink-700">
          <div
            className="h-full rounded-full bg-accent transition-[width]"
            style={{ width: `${(phase.done / phase.total) * 100}%` }}
          />
        </div>
        <p className="mt-3 truncate text-[12px] text-fg-subtle" aria-live="polite">
          {phase.current}
        </p>
        <p className="mt-4 text-[12px] text-fg-subtle">
          Usually a second or two per track. Keep this tab open.
        </p>
        <Button variant="secondary" size="sm" className="mt-4" onClick={() => (cancelRef.current = true)}>
          Stop and keep results so far
        </Button>
      </Panel>
    );
  }

  if (phase.kind === "review") {
    const { results, problems } = phase;
    const counts = Array.from({ length: 10 }, (_, i) => results.filter((r) => r.energy === i + 1).length);
    const max = Math.max(1, ...counts);
    return (
      <div className="max-w-3xl space-y-4">
        <Panel className="p-5">
          <p className="text-[15px] font-medium text-fg">
            {results.length ? `Measured ${pluralise(results.length, "track")}` : "No tracks could be measured"}
          </p>
          <p className="mt-1 text-[12px] text-fg-muted">
            Estimated from loudness, how much the track stays at full level, brightness and how hard the drums hit,
            then ranked against your other measured tracks. Nothing is saved until you choose.
          </p>
          {results.length ? (
            <div className="mt-4 flex h-16 items-end gap-1.5" aria-label="How the estimates spread">
              {counts.map((c, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1">
                  <div className="w-full rounded-sm bg-accent/70" style={{ height: `${(c / max) * 44 + 2}px` }} />
                  <span className="tnum font-mono text-[10px] text-fg-subtle">{i + 1}</span>
                </div>
              ))}
            </div>
          ) : null}
          {results.length < 15 && results.length > 0 ? (
            <p className="mt-3 text-[12px] text-experimental">
              Estimates are steadier when you measure more tracks, as each one is compared with the rest.
            </p>
          ) : null}
          <ProblemList problems={problems} />
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={() => save(results)} disabled={saving || results.length === 0}>
              Save {pluralise(results.length, "energy rating")}
            </Button>
            <Button variant="ghost" onClick={() => setPhase({ kind: "pick" })} disabled={saving}>
              Start again
            </Button>
          </div>
        </Panel>
        {results.length ? (
          <Panel className="overflow-hidden">
            <ol aria-label="Measured tracks" className="divide-y divide-ink-700">
              {results.map((r) => (
                <li key={r.track.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] text-fg">{r.track.title}</p>
                    <p className="truncate text-[12px] text-fg-subtle">
                      {r.track.artist}
                      {r.reasons.length ? ` · ${r.reasons.join(", ")}` : ""}
                      {!r.track.energyUnset ? ` · was ${r.track.energy}` : ""}
                    </p>
                  </div>
                  <EnergyMeter value={r.energy} />
                </li>
              ))}
            </ol>
          </Panel>
        ) : null}
      </div>
    );
  }

  const ready = phase.kind === "ready" ? phase : null;
  return (
    <div className="grid max-w-4xl gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
      <Panel className="p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <AudioLines className="mt-0.5 size-5 shrink-0 text-accent" />
          <div>
            <p className="text-[15px] font-medium text-fg">
              {unrated
                ? `${pluralise(unrated, "track")} in your library ${unrated === 1 ? "has" : "have"} no energy rating`
                : "Every track already has an energy rating"}
            </p>
            <p className="mt-1 text-[13px] text-fg-muted">
              Choose the folder your Rekordbox music is in. Files are matched to your library by name and length.
            </p>
          </div>
        </div>
        <label className="mt-4 flex items-center gap-2 text-[12px] text-fg-muted">
          <Checkbox
            checked={includeRated}
            onChange={(e) => {
              setIncludeRated(e.target.checked);
              setPhase({ kind: "pick" });
            }}
          />
          Also measure tracks that already have a rating (replaces them)
        </label>
        <input
          ref={folderRef}
          type="file"
          className="hidden"
          multiple
          {...{ webkitdirectory: "" }}
          onChange={(e) => onPick(e.target.files)}
          data-testid="folder-input"
        />
        <input
          ref={filesRef}
          type="file"
          className="hidden"
          multiple
          accept="audio/*,.mp3,.wav,.flac,.aiff,.aif,.m4a"
          onChange={(e) => onPick(e.target.files)}
          data-testid="files-input"
        />
        <div className="mt-5 flex flex-wrap gap-2">
          <Button onClick={() => folderRef.current?.click()} disabled={targets.length === 0}>
            <FolderOpen className="size-4" /> Choose music folder
          </Button>
          <Button variant="secondary" onClick={() => filesRef.current?.click()} disabled={targets.length === 0}>
            Choose files
          </Button>
        </div>
        {ready ? (
          <div className="mt-5 rounded-md border border-ink-600 p-4">
            <p className="text-[13px] text-fg">
              Found {pluralise(ready.audioFiles, "audio file")}.{" "}
              <span className={cn(ready.jobs.length ? "text-excellent" : "text-experimental")}>
                {ready.jobs.length
                  ? `${pluralise(ready.jobs.length, "file")} look${ready.jobs.length === 1 ? "s" : ""} like tracks to measure.`
                  : "None of them match the tracks to measure."}
              </span>
            </p>
            {ready.jobs.length ? (
              <Button className="mt-3" onClick={() => run(ready.jobs)}>
                Measure {pluralise(ready.jobs.length, "track")}
              </Button>
            ) : (
              <p className="mt-2 text-[12px] text-fg-subtle">
                Check it is the folder Rekordbox plays your files from, or tick the box above to include rated tracks.
              </p>
            )}
          </div>
        ) : null}
      </Panel>
      <aside className="space-y-4">
        <Panel className="p-4">
          <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] text-fg-subtle">
            <ShieldCheck className="size-3.5" /> Stays on your computer
          </p>
          <p className="mt-2 text-[12px] leading-relaxed text-fg-muted">
            Your files are read by this browser tab and never uploaded. Only the 1 to 10 result is saved to your
            library.
          </p>
        </Panel>
        <Panel className="p-4">
          <p className="text-[11px] uppercase tracking-[0.12em] text-fg-subtle">Good to know</p>
          <ul className="mt-2 list-disc space-y-1.5 pl-4 text-[12px] leading-relaxed text-fg-muted">
            <li>It is an estimate, compared against your own tracks. Trust your ears over it.</li>
            <li>Works best in Chrome or Edge on a computer. Some formats, such as AIFF in Chrome, cannot be read.</li>
            <li>Tracks you rated yourself are left alone unless you tick the box.</li>
          </ul>
        </Panel>
      </aside>
    </div>
  );
}

function ProblemList({ problems }: { problems: Problems }) {
  const lines: string[] = [];
  if (problems.cancelled) lines.push("Stopped early: the remaining files were not measured.");
  if (problems.unreadable.length)
    lines.push(`${pluralise(problems.unreadable.length, "file")} could not be read in this browser.`);
  if (problems.lengthMismatch.length)
    lines.push(
      `${pluralise(problems.lengthMismatch.length, "file")} had a similar name but a different length from the library track, so ${problems.lengthMismatch.length === 1 ? "it was" : "they were"} skipped.`,
    );
  if (!lines.length) return null;
  const names = [...problems.unreadable, ...problems.lengthMismatch];
  return (
    <div className="mt-3 space-y-1 text-[12px] text-fg-muted">
      {lines.map((l) => (
        <p key={l}>{l}</p>
      ))}
      {names.length ? (
        <details>
          <summary className="cursor-pointer text-fg-subtle hover:text-fg">Show files</summary>
          <ul className="mt-1 max-h-40 overflow-y-auto font-mono text-[11px] text-fg-subtle">
            {names.map((n, i) => (
              <li key={i} className="truncate">
                {n}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
