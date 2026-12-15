"use client";

import Link from "next/link";

import { useDeferredValue, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ChevronsUpDown,
  FileUp,
  Info,
  ListMusic,
  Pencil,
  Plus,
  Search,
  SearchX,
  Trash2,
  X,
} from "lucide-react";
import { useWorkspace } from "@/hooks/use-workspace";
import { useNow } from "@/hooks/use-now";
import { libraryActions } from "@/hooks/use-library-actions";
import { setActions } from "@/hooks/use-set-actions";
import { workspaceStore } from "@/lib/data/workspace-store";
import {
  DEFAULT_QUERY,
  NO_GENRE,
  isFiltered,
  listGenres,
  queryLibrary,
  type LibraryQuery,
  type SortKey,
} from "@/lib/domain/library-query";
import type { Track, WorkspaceData } from "@/lib/domain/schemas";
import { PLANS } from "@/lib/billing/plans";
import { formatBpm, formatDuration, formatRelative, pluralise } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button, ButtonLink } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { Badge } from "@/components/ui/badge";
import { Checkbox, Input, Select } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { KeyBadge } from "@/components/music/key-badge";
import { EnergyMeter } from "@/components/music/energy-meter";
import { StarRating } from "@/components/music/star-rating";
import { PageHeader } from "@/components/app/page-header";
import { TrackFormDialog } from "./track-form-dialog";

const PAGE_SIZE = 100;

const SORT_LABELS: Record<SortKey, string> = {
  dateAdded: "Date added",
  title: "Title",
  artist: "Artist",
  bpm: "BPM",
  key: "Key (Camelot)",
  energy: "Energy",
  duration: "Duration",
  rating: "Rating",
};

/** Sensible first direction when a column is chosen. */
const DEFAULT_DIR: Record<SortKey, "asc" | "desc"> = {
  dateAdded: "desc",
  title: "asc",
  artist: "asc",
  bpm: "asc",
  key: "asc",
  energy: "desc",
  duration: "asc",
  rating: "desc",
};

export function LibraryView() {
  const ws = useWorkspace();
  const [editor, setEditor] = useState<{ track: Track | null } | null>(null);

  const header = (
    <PageHeader
      title="Music library"
      description="Every track you can plan with, organised by BPM, key and energy."
      actions={
        <>
          <ButtonLink href="/import" variant="secondary">
            <FileUp className="size-4" /> Import XML
          </ButtonLink>
          <Button onClick={() => setEditor({ track: null })} disabled={ws.status !== "ready"}>
            <Plus className="size-4" /> Add track
          </Button>
        </>
      }
    />
  );

  return (
    <div className="space-y-5">
      {header}
      {ws.status === "loading" ? (
        <LibrarySkeleton />
      ) : ws.status === "error" ? (
        <Panel className="flex items-start gap-3 p-6">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-risk" />
          <div>
            <p className="text-[15px] font-semibold text-fg">We could not load your library</p>
            <p className="mt-1 text-[13px] text-fg-muted">{ws.error}</p>
            <ButtonLink href="/dashboard" size="sm" variant="secondary" className="mt-4">
              Go to dashboard to recover
            </ButtonLink>
          </div>
        </Panel>
      ) : (
        <LibraryContent data={ws.data} onEdit={(track) => setEditor({ track })} onAdd={() => setEditor({ track: null })} />
      )}

      {ws.status === "ready" ? (
        <TrackFormDialog
          open={editor !== null}
          track={editor?.track ?? null}
          allTracks={ws.data.tracks}
          genres={listGenres(ws.data.tracks).genres}
          onClose={() => setEditor(null)}
          onSubmit={(input) =>
            editor?.track ? libraryActions.update(editor.track.id, input) : libraryActions.add(input)
          }
        />
      ) : null}
    </div>
  );
}

function LibraryContent({
  data,
  onEdit,
  onAdd,
}: {
  data: WorkspaceData;
  onEdit: (t: Track) => void;
  onAdd: () => void;
}) {
  const now = useNow();
  const [query, setQuery] = useState<LibraryQuery>(DEFAULT_QUERY);
  const deferredQuery = useDeferredValue(query);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [pendingDelete, setPendingDelete] = useState<string[] | null>(null);
  const [confirmSamples, setConfirmSamples] = useState(false);
  const [limit, setLimit] = useState(PAGE_SIZE);

  const { genres, hasUntagged } = useMemo(() => listGenres(data.tracks), [data.tracks]);
  const results = useMemo(() => queryLibrary(data.tracks, deferredQuery), [data.tracks, deferredQuery]);
  const visible = results.slice(0, limit);
  const sampleCount = data.tracks.filter((t) => t.source === "sample").length;
  const unratedCount = data.tracks.filter((t) => t.energyUnset).length;

  const maxTracks = PLANS.free.entitlements.maxLibraryTracks;

  // Drop selections for tracks that no longer exist (after delete etc.)
  const liveSelected = useMemo(() => {
    const ids = new Set(data.tracks.map((t) => t.id));
    return new Set([...selected].filter((id) => ids.has(id)));
  }, [selected, data.tracks]);

  const visibleSelectedCount = visible.filter((t) => liveSelected.has(t.id)).length;
  const resultsSelectedCount = results.filter((t) => liveSelected.has(t.id)).length;
  const allVisibleSelected = visible.length > 0 && visibleSelectedCount === visible.length;

  const update = (patch: Partial<LibraryQuery>) => {
    setQuery((q) => ({ ...q, ...patch }));
    setLimit(PAGE_SIZE);
  };

  const toggleSort = (key: SortKey) =>
    update(
      query.sortKey === key
        ? { sortDir: query.sortDir === "asc" ? "desc" : "asc" }
        : { sortKey: key, sortDir: DEFAULT_DIR[key] },
    );

  const toggleOne = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const toggleAllVisible = () =>
    setSelected((s) => {
      const n = new Set(s);
      if (allVisibleSelected) visible.forEach((t) => n.delete(t.id));
      else visible.forEach((t) => n.add(t.id));
      return n;
    });

  const deleteTargets = pendingDelete
    ? data.tracks.filter((t) => pendingDelete.includes(t.id))
    : [];
  const setsAffected = pendingDelete
    ? data.sets.filter((s) => s.trackIds.some((id) => pendingDelete.includes(id))).length
    : 0;

  if (data.tracks.length === 0) {
    return (
      <Panel>
        <EmptyState
          icon={ListMusic}
          title="Your library is empty"
          description="Import a Rekordbox XML export, add tracks by hand, or restore the sample library to explore."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <ButtonLink href="/import" size="sm">
                <FileUp className="size-4" /> Import XML
              </ButtonLink>
              <Button size="sm" variant="secondary" onClick={onAdd}>
                <Plus className="size-4" /> Add track
              </Button>
              <Button size="sm" variant="ghost" onClick={() => void workspaceStore.reset()}>
                Restore sample library
              </Button>
            </div>
          }
          className="py-16"
        />
      </Panel>
    );
  }

  return (
    <>
      {sampleCount > 0 ? (
        <div className="flex flex-col gap-3 rounded-md border border-ink-700 bg-ink-900 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2.5 text-[13px] text-fg-muted">
            <Info className="mt-0.5 size-4 shrink-0 text-accent" />
            <span>
              {pluralise(sampleCount, "sample track")} (fictional) are in your library. Remove them
              once you have added your own music.
            </span>
          </p>
          <Button size="sm" variant="outline" className="shrink-0" onClick={() => setConfirmSamples(true)}>
            Remove sample tracks
          </Button>
        </div>
      ) : null}

      <Panel>
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-ink-700 p-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-subtle" />
            <Input
              type="search"
              value={query.search}
              onChange={(e) => update({ search: e.target.value })}
              placeholder="Search title, artist or genre"
              aria-label="Search tracks"
              className="pl-9"
            />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:flex">
            <Select
              aria-label="Filter by genre"
              value={query.genre ?? ""}
              onChange={(e) => update({ genre: e.target.value || null })}
              className="lg:w-40"
            >
              <option value="">All genres</option>
              {genres.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
              {hasUntagged ? <option value={NO_GENRE}>No genre</option> : null}
            </Select>
            <div className="col-span-1 flex items-center gap-1.5 sm:col-span-1">
              <Select
                aria-label="Minimum energy"
                value={query.energyMin}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  update({ energyMin: v, energyMax: Math.max(v, query.energyMax) });
                }}
                className="lg:w-[78px]"
              >
                {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    E{n}
                  </option>
                ))}
              </Select>
              <span className="text-xs text-fg-subtle">to</span>
              <Select
                aria-label="Maximum energy"
                value={query.energyMax}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  update({ energyMax: v, energyMin: Math.min(v, query.energyMin) });
                }}
                className="lg:w-[78px]"
              >
                {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    E{n}
                  </option>
                ))}
              </Select>
            </div>
            <Select
              aria-label="Sort by"
              value={query.sortKey}
              onChange={(e) => {
                const key = e.target.value as SortKey;
                update({ sortKey: key, sortDir: DEFAULT_DIR[key] });
              }}
              className="lg:w-40"
            >
              {Object.entries(SORT_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  Sort: {label}
                </option>
              ))}
            </Select>
            <Button
              variant="secondary"
              onClick={() => update({ sortDir: query.sortDir === "asc" ? "desc" : "asc" })}
              aria-label={`Sort direction: ${query.sortDir === "asc" ? "ascending" : "descending"}`}
              title={query.sortDir === "asc" ? "Ascending" : "Descending"}
            >
              {query.sortDir === "asc" ? <ArrowUp className="size-4" /> : <ArrowDown className="size-4" />}
              <span className="lg:hidden">{query.sortDir === "asc" ? "Ascending" : "Descending"}</span>
            </Button>
          </div>
        </div>

        {/* Result / bulk bar */}
        <div
          className={cn(
            "flex min-h-11 flex-wrap items-center justify-between gap-2 border-b border-ink-700 px-4 py-2 text-[12px]",
            liveSelected.size > 0 ? "bg-accent-soft" : "",
          )}
        >
          {liveSelected.size > 0 ? (
            <>
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-medium text-fg">{pluralise(liveSelected.size, "track")} selected</span>
                {allVisibleSelected && results.length > resultsSelectedCount ? (
                  <button
                    className="text-accent hover:text-accent-hover"
                    onClick={() => setSelected((sel) => new Set([...sel, ...results.map((t) => t.id)]))}
                  >
                    Select all {results.length.toLocaleString("en-GB")} results
                  </button>
                ) : null}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  aria-label="Set energy for selected tracks"
                  value=""
                  onChange={async (e) => {
                    const v = Number(e.target.value);
                    if (v) await setActions.setEnergy([...liveSelected], v);
                  }}
                  className="h-8 w-auto! text-[12px]"
                >
                  <option value="">Set energy…</option>
                  {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      Energy {n}
                    </option>
                  ))}
                </Select>
                <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
                  Clear selection
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-risk/40 text-risk hover:border-risk/70 hover:bg-risk/10"
                  onClick={() => setPendingDelete([...liveSelected])}
                >
                  <Trash2 className="size-3.5" /> Delete selected
                </Button>
              </div>
            </>
          ) : (
            <>
              <span className="text-fg-subtle">
                <span className="tnum font-mono text-fg-muted">{results.length.toLocaleString("en-GB")}</span>{" "}
                of {pluralise(data.tracks.length, "track")}
                {query.unratedOnly ? (
                  <span className="text-experimental"> · without energy. Select them, then use Set energy.</span>
                ) : null}
                {maxTracks !== null ? (
                  <span className="hidden sm:inline">
                    {" "}· Free plan limit {maxTracks.toLocaleString("en-GB")}
                  </span>
                ) : null}
              </span>
              {unratedCount > 0 && !query.unratedOnly ? (
                <button
                  className="ml-auto mr-3 text-experimental hover:underline"
                  onClick={() => update({ ...DEFAULT_QUERY, unratedOnly: true, sortKey: query.sortKey, sortDir: query.sortDir })}
                >
                  {pluralise(unratedCount, "track")} without energy · Show them
                </button>
              ) : null}
              {unratedCount > 0 ? (
                <Link href="/library/rate" className="mr-3 font-medium text-accent hover:text-accent-hover">
                  Quick rate
                </Link>
              ) : null}
              {unratedCount > 0 ? (
                <Link href="/library/analyse" className="mr-3 font-medium text-accent hover:text-accent-hover">
                  Measure from audio
                </Link>
              ) : null}
              {isFiltered(query) ? (
                <button
                  className="inline-flex items-center gap-1 text-fg-muted hover:text-fg"
                  onClick={() => update({ ...DEFAULT_QUERY, sortKey: query.sortKey, sortDir: query.sortDir })}
                >
                  <X className="size-3.5" /> Clear filters
                </button>
              ) : null}
            </>
          )}
        </div>

        {results.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No tracks match"
            description="Try a different search, widen the energy range or choose another genre."
            action={
              <Button
                size="sm"
                variant="secondary"
                onClick={() => update({ ...DEFAULT_QUERY, sortKey: query.sortKey, sortDir: query.sortDir })}
              >
                Clear filters
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] table-fixed text-left">
              <thead>
                <tr className="border-b border-ink-700 text-[10px] uppercase tracking-[0.1em] text-fg-subtle">
                  <th className="w-11 py-2 pl-4">
                    <Checkbox
                      checked={allVisibleSelected}
                      indeterminate={visibleSelectedCount > 0 && !allVisibleSelected}
                      onChange={toggleAllVisible}
                      aria-label="Select all visible tracks"
                    />
                  </th>
                  <SortHeader label="Track" k="title" query={query} onSort={toggleSort} />
                  <SortHeader label="BPM" k="bpm" query={query} onSort={toggleSort} className="w-20" align="right" />
                  <SortHeader label="Key" k="key" query={query} onSort={toggleSort} className="w-28" />
                  <th className="w-28 px-3 py-2 font-medium">Genre</th>
                  <SortHeader label="Energy" k="energy" query={query} onSort={toggleSort} className="w-28" />
                  <SortHeader label="Rating" k="rating" query={query} onSort={toggleSort} className="w-24" />
                  <SortHeader label="Time" k="duration" query={query} onSort={toggleSort} className="w-20" align="right" />
                  <SortHeader label="Added" k="dateAdded" query={query} onSort={toggleSort} className="w-40" align="right" />
                  <th className="w-20 py-2 pr-4">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-800">
                {visible.map((t) => {
                  const isSel = liveSelected.has(t.id);
                  return (
                    <tr
                      key={t.id}
                      className={cn("group transition-colors", isSel ? "bg-accent-soft/70" : "hover:bg-ink-850")}
                    >
                      <td className="py-2 pl-4">
                        <Checkbox
                          checked={isSel}
                          onChange={() => toggleOne(t.id)}
                          aria-label={`Select ${t.title}`}
                        />
                      </td>
                      <td className="px-3 py-2">
                        <button
                          className="block w-full min-w-0 text-left"
                          onClick={() => onEdit(t)}
                          title="Edit track"
                        >
                          <span className="block truncate text-[13px] text-fg group-hover:text-white">{t.title}</span>
                          <span className="block truncate text-[11px] text-fg-subtle">{t.artist}</span>
                        </button>
                      </td>
                      <td className="tnum px-3 py-2 text-right font-mono text-[12px] text-fg-muted">
                        {formatBpm(t.bpm)}
                      </td>
                      <td className="px-3 py-2">
                        <span className="inline-flex items-center gap-2">
                          <KeyBadge camelot={t.camelotKey} />
                          <span className="font-mono text-[11px] text-fg-subtle">{t.musicalKey ?? ""}</span>
                        </span>
                      </td>
                      <td className="truncate px-3 py-2 text-[12px] text-fg-muted">
                        {t.genre ?? <span className="text-fg-subtle">-</span>}
                      </td>
                      <td className="px-3 py-2">
                        <EnergyMeter value={t.energy} unset={t.energyUnset} />
                      </td>
                      <td className="px-3 py-2">
                        <StarRating value={t.rating} />
                      </td>
                      <td className="tnum px-3 py-2 text-right font-mono text-[12px] text-fg-subtle">
                        {formatDuration(t.durationSec)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-right text-[11px] text-fg-subtle">
                        {t.source === "sample" ? <Badge className="mr-1.5">Sample</Badge> : null}
                        {now ? formatRelative(t.dateAdded, now) : ""}
                      </td>
                      <td className="py-2 pr-3">
                        <div className="flex justify-end gap-0.5 opacity-70 transition-opacity group-hover:opacity-100">
                          <button
                            onClick={() => onEdit(t)}
                            className="grid size-7 place-items-center rounded-sm text-fg-subtle hover:bg-ink-700 hover:text-fg"
                            aria-label={`Edit ${t.title}`}
                          >
                            <Pencil className="size-3.5" />
                          </button>
                          <button
                            onClick={() => setPendingDelete([t.id])}
                            className="grid size-7 place-items-center rounded-sm text-fg-subtle hover:bg-risk/15 hover:text-risk"
                            aria-label={`Delete ${t.title}`}
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {results.length > visible.length ? (
          <div className="flex items-center justify-center gap-3 border-t border-ink-700 px-4 py-3 text-[12px] text-fg-subtle">
            Showing {visible.length.toLocaleString("en-GB")} of {results.length.toLocaleString("en-GB")}
            <Button size="sm" variant="secondary" onClick={() => setLimit((l) => l + PAGE_SIZE)}>
              Show more
            </Button>
          </div>
        ) : null}
      </Panel>

      <ConfirmDialog
        open={pendingDelete !== null}
        title={deleteTargets.length === 1 ? "Delete track?" : `Delete ${deleteTargets.length} tracks?`}
        destructive
        confirmLabel="Delete"
        body={
          <>
            {deleteTargets.length === 1 ? (
              <p>
                <span className="text-fg">{deleteTargets[0]?.title}</span> by {deleteTargets[0]?.artist} will be
                removed from your library.
              </p>
            ) : (
              <p>{pluralise(deleteTargets.length, "track")} will be removed from your library.</p>
            )}
            {setsAffected > 0 ? (
              <p className="mt-2 text-experimental">
                {setsAffected === 1 ? "1 set uses" : `${setsAffected} sets use`} these tracks. They will be removed from
                those running orders too.
              </p>
            ) : null}
            <p className="mt-2 text-fg-subtle">This cannot be undone. Your audio files are not affected.</p>
          </>
        }
        onClose={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (!pendingDelete) return;
          const ok = await libraryActions.remove(pendingDelete);
          if (ok) {
            setSelected((s) => {
              const n = new Set(s);
              pendingDelete.forEach((id) => n.delete(id));
              return n;
            });
            setPendingDelete(null);
          }
        }}
      />

      <ConfirmDialog
        open={confirmSamples}
        title="Remove sample tracks?"
        destructive
        confirmLabel="Remove samples"
        body={
          <p>
            {pluralise(sampleCount, "fictional sample track")} will be removed. Tracks you added yourself are kept.
          </p>
        }
        onClose={() => setConfirmSamples(false)}
        onConfirm={async () => {
          if (await libraryActions.removeSamples()) setConfirmSamples(false);
        }}
      />
    </>
  );
}

function SortHeader({
  label,
  k,
  query,
  onSort,
  className,
  align = "left",
}: {
  label: string;
  k: SortKey;
  query: LibraryQuery;
  onSort: (k: SortKey) => void;
  className?: string;
  align?: "left" | "right";
}) {
  const active = query.sortKey === k;
  const Icon = !active ? ChevronsUpDown : query.sortDir === "asc" ? ArrowUp : ArrowDown;
  return (
    <th
      className={cn("px-3 py-2 font-medium", className)}
      aria-sort={active ? (query.sortDir === "asc" ? "ascending" : "descending") : "none"}
    >
      <button
        onClick={() => onSort(k)}
        className={cn(
          "inline-flex items-center gap-1 uppercase tracking-[0.1em] hover:text-fg",
          active && "text-fg",
          align === "right" && "w-full justify-end",
        )}
      >
        {label}
        <Icon className={cn("size-3", active ? "text-accent" : "opacity-50")} />
      </button>
    </th>
  );
}

function LibrarySkeleton() {
  return (
    <Panel aria-busy="true" aria-label="Loading library">
      <div className="border-b border-ink-700 p-3">
        <Skeleton className="h-9 w-full" />
      </div>
      <div className="space-y-3 p-4">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-8 w-full" />
        ))}
      </div>
    </Panel>
  );
}
