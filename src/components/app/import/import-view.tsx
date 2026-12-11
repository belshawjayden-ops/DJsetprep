"use client";

import Link from "next/link";
import { useMemo, useState, type DragEvent } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileCode2,
  FileUp,
  Info,
  Loader2,
  RotateCcw,
  Upload,
} from "lucide-react";
import { useWorkspace } from "@/hooks/use-workspace";
import { libraryActions } from "@/hooks/use-library-actions";
import { parseRekordboxXml, type RekordboxLibrary } from "@/lib/rekordbox/parse";
import {
  buildImportPlan,
  DEFAULT_IMPORT_OPTIONS,
  type CandidateStatus,
  type ImportCandidate,
  type ImportOptions,
} from "@/lib/rekordbox/plan";
import { PLANS } from "@/lib/billing/plans";
import type { WorkspaceData } from "@/lib/domain/schemas";
import { formatBpm, formatDuration, pluralise } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button, ButtonLink } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { Badge } from "@/components/ui/badge";
import { Checkbox, Select } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { KeyBadge } from "@/components/music/key-badge";
import { PageHeader } from "@/components/app/page-header";

const MAX_FILE_BYTES = 100 * 1024 * 1024;
const ROW_PAGE = 200;

type Stage =
  | { kind: "idle"; error?: string }
  | { kind: "reading"; fileName: string }
  | { kind: "preview"; fileName: string; library: RekordboxLibrary }
  | { kind: "done"; count: number; fileName: string };

export function ImportView() {
  const ws = useWorkspace();
  const [stage, setStage] = useState<Stage>({ kind: "idle" });

  async function handleFile(file: File) {
    if (!/\.xml$/i.test(file.name)) {
      setStage({ kind: "idle", error: `“${file.name}” is not an XML file. Upload the .xml file exported from Rekordbox.` });
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setStage({ kind: "idle", error: "That file is over 100 MB. Try exporting a single playlist from Rekordbox instead." });
      return;
    }
    setStage({ kind: "reading", fileName: file.name });
    try {
      const text = await file.text();
      // Yield so the "reading" state paints before parsing large files.
      await new Promise((r) => setTimeout(r, 30));
      const result = parseRekordboxXml(text);
      setStage(
        result.ok
          ? { kind: "preview", fileName: file.name, library: result.library }
          : { kind: "idle", error: result.error },
      );
    } catch {
      setStage({ kind: "idle", error: "The file could not be read. Check it is a valid Rekordbox XML export." });
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Rekordbox import"
        description="Bring your collection in from a Rekordbox XML export. Nothing is saved until you confirm."
        actions={
          stage.kind === "preview" ? (
            <Button variant="secondary" onClick={() => setStage({ kind: "idle" })}>
              <RotateCcw className="size-4" /> Choose another file
            </Button>
          ) : null
        }
      />

      {stage.kind === "idle" ? (
        <UploadStep error={stage.error} onFile={handleFile} />
      ) : stage.kind === "reading" ? (
        <Panel className="flex items-center gap-3 p-6 text-[13px] text-fg-muted">
          <Loader2 className="size-4 animate-spin text-accent" />
          Reading {stage.fileName}...
        </Panel>
      ) : stage.kind === "done" ? (
        <Panel className="p-8 text-center">
          <CheckCircle2 className="mx-auto size-8 text-excellent" />
          <h2 className="mt-3 text-lg font-semibold text-fg">
            Imported {pluralise(stage.count, "track")}
          </h2>
          <p className="mt-1 text-[13px] text-fg-muted">From {stage.fileName}. Your library is ready to browse.</p>
          <div className="mt-6 flex justify-center gap-2">
            <ButtonLink href="/library">
              Open library <ArrowRight className="size-4" />
            </ButtonLink>
            <Button variant="secondary" onClick={() => setStage({ kind: "idle" })}>
              Import another file
            </Button>
          </div>
        </Panel>
      ) : ws.status === "ready" ? (
        <PreviewStep
          fileName={stage.fileName}
          library={stage.library}
          data={ws.data}
          onDone={(count) => setStage({ kind: "done", count, fileName: stage.fileName })}
        />
      ) : ws.status === "error" ? (
        <Panel className="p-6 text-[13px] text-risk">Your workspace could not be loaded: {ws.error}</Panel>
      ) : (
        <Skeleton className="h-64 w-full rounded-lg" />
      )}
    </div>
  );
}

/* ----------------------------------------------------------------- Upload */

function UploadStep({ error, onFile }: { error?: string; onFile: (f: File) => void }) {
  const [dragging, setDragging] = useState(false);

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) onFile(f);
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="space-y-4">
        {error ? (
          <div role="alert" className="flex items-start gap-2.5 rounded-md border border-risk/40 bg-risk/10 px-4 py-3 text-[13px] text-fg">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-risk" />
            {error}
          </div>
        ) : null}
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-6 py-16 text-center transition-colors",
            dragging ? "border-accent bg-accent-soft" : "border-ink-600 bg-ink-900 hover:border-ink-500 hover:bg-ink-850",
          )}
        >
          <div className="grid size-12 place-items-center rounded-md border border-ink-600 bg-ink-800">
            <Upload className="size-5 text-accent" />
          </div>
          <p className="mt-4 text-[15px] font-medium text-fg">Drop your Rekordbox XML here</p>
          <p className="mt-1 text-[13px] text-fg-subtle">or click to choose a file. Up to 100 MB.</p>
          <span className="mt-5 inline-flex h-9 items-center gap-2 rounded-md bg-accent px-4 text-sm font-medium text-white">
            <FileUp className="size-4" /> Choose XML file
          </span>
          <input
            type="file"
            accept=".xml,text/xml,application/xml"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onFile(f);
              e.target.value = "";
            }}
          />
        </label>
        <p className="flex items-start gap-2 text-xs leading-relaxed text-fg-subtle">
          <Info className="mt-0.5 size-3.5 shrink-0" />
          Your file is read in this browser. It is not uploaded anywhere, and nothing is written back to Rekordbox.
        </p>
      </div>

      <Panel>
        <PanelHeader title="How to export from Rekordbox" />
        <ol className="space-y-4 p-4 text-[13px] text-fg-muted">
          {[
            <>Open Rekordbox on your computer.</>,
            <>
              Go to <span className="font-medium text-fg">File › Export Collection in xml format</span>.
            </>,
            <>Save the .xml file somewhere easy to find, such as your desktop.</>,
            <>Drop that file here. You can then import everything, or just one playlist.</>,
          ].map((step, i) => (
            <li key={i} className="flex gap-3">
              <span className="font-mono text-[12px] font-semibold text-accent">0{i + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        <div className="border-t border-ink-700 p-4 text-xs leading-relaxed text-fg-subtle">
          We read title, artist, BPM, key, duration, genre and rating. Rekordbox does not store an energy rating, so you
          can set energy in the library after importing.
        </div>
      </Panel>
    </div>
  );
}

/* ---------------------------------------------------------------- Preview */

const STATUS_META: Record<CandidateStatus, { label: string; tone: "excellent" | "neutral" | "experimental" | "risk" | "accent" }> = {
  new: { label: "New", tone: "excellent" },
  "possible-duplicate": { label: "Possible duplicate", tone: "experimental" },
  duplicate: { label: "Duplicate", tone: "neutral" },
  short: { label: "Short clip", tone: "neutral" },
  invalid: { label: "Skipped", tone: "risk" },
};

type RowFilter = "import" | "skip" | "warnings" | "all";

function PreviewStep({
  fileName,
  library,
  data,
  onDone,
}: {
  fileName: string;
  library: RekordboxLibrary;
  data: WorkspaceData;
  onDone: (count: number) => void;
}) {
  const [scope, setScope] = useState<string>("all");
  const [options, setOptions] = useState<ImportOptions>(DEFAULT_IMPORT_OPTIONS);
  const sampleCount = data.tracks.filter((t) => t.source === "sample").length;
  const [replaceSamples, setReplaceSamples] = useState(sampleCount > 0);
  const [filter, setFilter] = useState<RowFilter>("import");
  const [rows, setRows] = useState(ROW_PAGE);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const playlists = useMemo(
    () => library.playlists.map((p, i) => ({ ...p, idx: String(i) })).filter((p) => p.trackIds.length > 0),
    [library.playlists],
  );
  const scopeIds = scope === "all" ? undefined : playlists.find((p) => p.idx === scope)?.trackIds;

  const existing = useMemo(
    () => (replaceSamples ? data.tracks.filter((t) => t.source !== "sample") : data.tracks),
    [replaceSamples, data.tracks],
  );
  const plan = useMemo(
    () => buildImportPlan(library, existing, options, scopeIds),
    [library, existing, options, scopeIds],
  );

  const importSet = useMemo(() => new Set(plan.toImport), [plan.toImport]);
  const unsetEnergy = plan.toImport.filter((c) => c.track?.energyUnset).length;
  const withEnergy = plan.toImport.length - unsetEnergy;
  const maxTracks = PLANS.free.entitlements.maxLibraryTracks;
  const resulting = existing.length + plan.toImport.length;
  const overLimit = maxTracks !== null && resulting > maxTracks;

  const filtered = plan.candidates.filter((c) =>
    filter === "all"
      ? true
      : filter === "import"
        ? importSet.has(c)
        : filter === "skip"
          ? !importSet.has(c)
          : c.warnings.length > 0 && importSet.has(c),
  );
  const warningRows = plan.toImport.filter((c) => c.warnings.length > 0).length;

  async function confirm() {
    setBusy(true);
    setError(null);
    const result = await libraryActions.importMany(
      plan.toImport.map((c) => c.track!),
      { replaceSamples },
    );
    setBusy(false);
    if (result.ok) onDone(result.count);
    else setError(result.error);
  }

  return (
    <div className="space-y-5">
      {/* File summary + scope */}
      <Panel className="flex flex-col gap-4 p-4 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-md border border-ink-600 bg-ink-800">
            <FileCode2 className="size-[18px] text-accent" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[14px] font-medium text-fg">{fileName}</p>
            <p className="text-xs text-fg-subtle">
              {library.product ? `${library.product.name} ${library.product.version} · ` : ""}
              {pluralise(library.tracks.length, "track")} · {pluralise(playlists.length, "playlist")}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="import-scope" className="shrink-0 text-xs text-fg-subtle">
            Import from
          </label>
          <Select
            id="import-scope"
            value={scope}
            onChange={(e) => {
              setScope(e.target.value);
              setRows(ROW_PAGE);
            }}
            className="md:w-72"
          >
            <option value="all">Whole collection ({library.tracks.length})</option>
            {playlists.map((p) => (
              <option key={p.idx} value={p.idx}>
                {[...p.path, p.name].join(" / ")} ({p.trackIds.length})
              </option>
            ))}
          </Select>
        </div>
      </Panel>

      {/* Counts */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-ink-700 bg-ink-700 sm:grid-cols-5">
        {(
          [
            ["Ready to import", plan.toImport.length, "text-accent"],
            ["New", plan.counts.new, "text-excellent"],
            ["Duplicates", plan.counts.duplicate + plan.counts["possible-duplicate"], "text-fg"],
            ["Short clips", plan.counts.short, "text-fg"],
            ["Skipped", plan.counts.invalid, "text-risk"],
          ] as const
        ).map(([label, n, tone]) => (
          <div key={label} className="bg-ink-900 px-4 py-3">
            <p className="text-[10px] font-medium uppercase tracking-[0.1em] text-fg-subtle">{label}</p>
            <p className={cn("tnum mt-1 font-mono text-[22px] leading-none", tone)}>{n}</p>
          </div>
        ))}
      </div>

      {/* Options + notes */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel>
          <PanelHeader title="Options" />
          <div className="space-y-3 p-4 text-[13px]">
            <OptionRow
              id="opt-short"
              checked={options.includeShort}
              onChange={(v) => setOptions((o) => ({ ...o, includeShort: v }))}
              label={`Include short clips (${plan.counts.short})`}
              hint="Tracks under 1 minute, usually loops or samples."
              disabled={plan.counts.short === 0}
            />
            <OptionRow
              id="opt-pdup"
              checked={options.includePossibleDuplicates}
              onChange={(v) => setOptions((o) => ({ ...o, includePossibleDuplicates: v }))}
              label={`Include possible duplicates (${plan.counts["possible-duplicate"]})`}
              hint="Same title and artist as a track already in your library."
              disabled={plan.counts["possible-duplicate"] === 0}
            />
            {sampleCount > 0 ? (
              <OptionRow
                id="opt-samples"
                checked={replaceSamples}
                onChange={setReplaceSamples}
                label={`Remove the ${sampleCount} sample tracks`}
                hint="Replace the fictional sample library with your music."
              />
            ) : null}
          </div>
        </Panel>
        <Panel>
          <PanelHeader title="What to know" />
          <ul className="space-y-2.5 p-4 text-[13px] leading-relaxed text-fg-muted">
            <li className="flex gap-2">
              <Info className="mt-0.5 size-4 shrink-0 text-accent" />
              <span>
                Rekordbox does not store energy.{" "}
                {unsetEnergy > 0 ? (
                  <>
                    {pluralise(unsetEnergy, "track")} will show energy as <span className="text-fg">not set</span> until
                    you rate {unsetEnergy === 1 ? "it" : "them"}.
                  </>
                ) : null}
                {withEnergy > 0 ? (
                  <> {pluralise(withEnergy, "track")} had an energy rating in comments (e.g. Mixed In Key) and will use it.</>
                ) : null}
              </span>
            </li>
            {warningRows > 0 ? (
              <li className="flex gap-2">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-experimental" />
                <span>
                  {pluralise(warningRows, "track")} needed interpretation (for example, artist read from the title).{" "}
                  <button className="text-accent hover:underline" onClick={() => setFilter("warnings")}>
                    Review them
                  </button>
                  .
                </span>
              </li>
            ) : null}
            <li className="flex gap-2">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-excellent" />
              <span>Keys are converted to Camelot. Tracks without a key are imported with no key, never a guessed one.</span>
            </li>
          </ul>
        </Panel>
      </div>

      {/* Rows */}
      <Panel>
        <div className="flex flex-wrap items-center gap-1 border-b border-ink-700 p-2">
          {(
            [
              ["import", `Will import (${plan.toImport.length})`],
              ["skip", `Not importing (${plan.candidates.length - plan.toImport.length})`],
              ["warnings", `Needs review (${warningRows})`],
              ["all", `All (${plan.candidates.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => {
                setFilter(key);
                setRows(ROW_PAGE);
              }}
              className={cn(
                "h-8 rounded-sm px-3 text-[12px] font-medium transition-colors",
                filter === key ? "bg-ink-750 text-fg" : "text-fg-subtle hover:text-fg",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        {filtered.length === 0 ? (
          <p className="px-4 py-10 text-center text-[13px] text-fg-subtle">Nothing in this view.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] table-fixed text-left">
              <thead>
                <tr className="border-b border-ink-700 text-[10px] uppercase tracking-[0.1em] text-fg-subtle">
                  <th className="w-36 py-2 pl-4 font-medium">Status</th>
                  <th className="px-3 py-2 font-medium">Track</th>
                  <th className="w-20 px-3 py-2 text-right font-medium">BPM</th>
                  <th className="w-20 px-3 py-2 font-medium">Key</th>
                  <th className="w-32 px-3 py-2 font-medium">Genre</th>
                  <th className="w-20 px-3 py-2 text-right font-medium">Time</th>
                  <th className="w-64 py-2 pl-3 pr-4 font-medium">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-800">
                {filtered.slice(0, rows).map((c) => (
                  <CandidateRow key={c.raw.trackId} c={c} willImport={importSet.has(c)} />
                ))}
              </tbody>
            </table>
          </div>
        )}
        {filtered.length > rows ? (
          <div className="flex justify-center border-t border-ink-700 p-3">
            <Button size="sm" variant="secondary" onClick={() => setRows((r) => r + ROW_PAGE)}>
              Show more ({filtered.length - rows} left)
            </Button>
          </div>
        ) : null}
      </Panel>

      {/* Confirm bar */}
      <div className="sticky bottom-4 z-10 flex flex-col gap-3 rounded-lg border border-ink-600 bg-ink-850/95 p-4 shadow-2xl backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <div className="text-[13px]">
          {overLimit ? (
            <p className="flex items-start gap-2 text-risk">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              This would take your library to {resulting.toLocaleString("en-GB")} tracks. The Free plan allows{" "}
              {maxTracks?.toLocaleString("en-GB")}. Import a single playlist instead.
            </p>
          ) : error ? (
            <p className="text-risk">{error}</p>
          ) : (
            <p className="text-fg-muted">
              <span className="font-medium text-fg">{pluralise(plan.toImport.length, "track")}</span> will be added
              {replaceSamples && sampleCount > 0 ? `, and ${sampleCount} sample tracks removed` : ""}. Your library will
              have {pluralise(resulting, "track")}.
            </p>
          )}
        </div>
        <div className="flex shrink-0 gap-2">
          <Link href="/library" className="inline-flex h-9 items-center px-3 text-sm text-fg-muted hover:text-fg">
            Cancel
          </Link>
          <Button onClick={confirm} disabled={busy || overLimit || plan.toImport.length === 0}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <FileUp className="size-4" />}
            {plan.toImport.length === 0 ? "Nothing to import" : `Import ${pluralise(plan.toImport.length, "track")}`}
          </Button>
        </div>
      </div>
    </div>
  );
}

function OptionRow({
  id,
  checked,
  onChange,
  label,
  hint,
  disabled,
}: {
  id: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint: string;
  disabled?: boolean;
}) {
  return (
    <div className={cn("flex items-start gap-3", disabled && "opacity-50")}>
      <Checkbox id={id} checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="mt-0.5" />
      <label htmlFor={id} className="cursor-pointer">
        <span className="block font-medium text-fg">{label}</span>
        <span className="block text-xs text-fg-subtle">{hint}</span>
      </label>
    </div>
  );
}

function CandidateRow({ c, willImport }: { c: ImportCandidate; willImport: boolean }) {
  const meta = STATUS_META[c.status];
  const t = c.track;
  const notes = [c.reason, ...c.warnings].filter(Boolean) as string[];
  return (
    <tr className={cn("align-top", !willImport && "opacity-60")}>
      <td className="py-2.5 pl-4">
        <Badge tone={willImport ? meta.tone : "neutral"}>{willImport && c.status !== "new" ? `${meta.label} · included` : meta.label}</Badge>
      </td>
      <td className="px-3 py-2.5">
        <p className="truncate text-[13px] text-fg">{t?.title ?? (c.raw.name || "(no title)")}</p>
        <p className="truncate text-[11px] text-fg-subtle">{t?.artist ?? c.raw.artist}</p>
      </td>
      <td className="tnum px-3 py-2.5 text-right font-mono text-[12px] text-fg-muted">
        {c.raw.averageBpm > 0 ? formatBpm(c.raw.averageBpm) : "-"}
      </td>
      <td className="px-3 py-2.5">
        <KeyBadge camelot={t?.camelotKey ?? null} />
      </td>
      <td className="truncate px-3 py-2.5 text-[12px] text-fg-muted">{t?.genre ?? "-"}</td>
      <td className="tnum px-3 py-2.5 text-right font-mono text-[12px] text-fg-subtle">
        {c.raw.totalTime > 0 ? formatDuration(c.raw.totalTime) : "-"}
      </td>
      <td className="py-2.5 pl-3 pr-4 text-[11px] leading-snug text-fg-subtle">
        {notes.length ? notes.map((n) => <p key={n}>{n}</p>) : <span className="text-ink-500">-</span>}
      </td>
    </tr>
  );
}
