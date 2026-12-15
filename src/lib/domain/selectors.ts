/**
 * Pure derivations over workspace data. Everything shown on the dashboard is
 * computed here from real stored values, never hard-coded.
 */
import type { DjSet, Track, WorkspaceData } from "./schemas";

export interface LibrarySummary {
  trackCount: number;
  sampleCount: number;
  bpmMin: number | null;
  bpmMax: number | null;
  averageEnergy: number | null;
  missingKeyCount: number;
  totalDurationSec: number;
  genres: Array<{ genre: string; count: number }>;
}

export function summariseLibrary(tracks: Track[]): LibrarySummary {
  if (tracks.length === 0) {
    return {
      trackCount: 0,
      sampleCount: 0,
      bpmMin: null,
      bpmMax: null,
      averageEnergy: null,
      missingKeyCount: 0,
      totalDurationSec: 0,
      genres: [],
    };
  }
  let bpmMin = Infinity;
  let bpmMax = -Infinity;
  let energySum = 0;
  let energyCount = 0;
  let duration = 0;
  let missingKey = 0;
  let sample = 0;
  const genreMap = new Map<string, number>();

  for (const t of tracks) {
    bpmMin = Math.min(bpmMin, t.bpm);
    bpmMax = Math.max(bpmMax, t.bpm);
    if (!t.energyUnset) {
      energySum += t.energy;
      energyCount++;
    }
    duration += t.durationSec;
    if (!t.camelotKey) missingKey++;
    if (t.source === "sample") sample++;
    const g = t.genre ?? "Unspecified";
    genreMap.set(g, (genreMap.get(g) ?? 0) + 1);
  }

  return {
    trackCount: tracks.length,
    sampleCount: sample,
    bpmMin,
    bpmMax,
    averageEnergy: energyCount ? Math.round((energySum / energyCount) * 10) / 10 : null,
    missingKeyCount: missingKey,
    totalDurationSec: duration,
    genres: [...genreMap.entries()]
      .map(([genre, count]) => ({ genre, count }))
      .sort((a, b) => b.count - a.count || a.genre.localeCompare(b.genre)),
  };
}

export interface BpmBucket {
  label: string;
  from: number;
  to: number;
  count: number;
}

/** Histogram of BPMs in fixed-width buckets covering the library's range. */
export function bpmHistogram(tracks: Track[], width = 2): BpmBucket[] {
  if (tracks.length === 0) return [];
  const bpms = tracks.map((t) => Math.round(t.bpm));
  const start = Math.floor(Math.min(...bpms) / width) * width;
  const end = Math.floor(Math.max(...bpms) / width) * width;
  const buckets: BpmBucket[] = [];
  for (let from = start; from <= end; from += width) {
    const to = from + width - 1;
    buckets.push({
      label: width === 1 ? String(from) : `${from}–${to}`,
      from,
      to,
      count: bpms.filter((b) => b >= from && b <= to).length,
    });
  }
  return buckets;
}

export function recentTracks(tracks: Track[], limit = 6): Track[] {
  return [...tracks]
    .sort((a, b) => b.dateAdded.localeCompare(a.dateAdded))
    .slice(0, limit);
}

export function recentSets(sets: DjSet[], limit = 4): DjSet[] {
  return [...sets].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, limit);
}

export function setDurationSec(set: DjSet, tracksById: Map<string, Track>): number {
  return set.trackIds.reduce((sum, id) => sum + (tracksById.get(id)?.durationSec ?? 0), 0);
}

export type PrepStepStatus = "done" | "next" | "todo";

export interface PrepStep {
  id: "import" | "library" | "set" | "review" | "export";
  label: string;
  detail: string;
  status: PrepStepStatus;
  href: string;
}

/**
 * The DJ's preparation workflow with status derived from their data.
 * Review and export are done once a set has been marked reviewed / exported.
 */
export function prepChecklist(data: WorkspaceData): PrepStep[] {
  const ownTracks = data.tracks.filter((t) => t.source !== "sample").length;
  const hasTracks = data.tracks.length > 0;
  const hasSetWithTracks = data.sets.some((s) => s.trackIds.length >= 2);
  const metadataComplete =
    hasTracks && data.tracks.every((t) => t.camelotKey !== null && !t.energyUnset);
  const reviewed = data.sets.some((s) => s.reviewedAt && s.trackIds.length >= 2);
  const exported = data.sets.some((s) => s.exportedAt);

  const raw: Array<Omit<PrepStep, "status"> & { done: boolean }> = [
    {
      id: "import",
      label: "Import your Rekordbox library",
      detail:
        ownTracks > 0
          ? `${ownTracks} of your own tracks in the library`
          : "Export XML from Rekordbox and import it",
      href: "/import",
      done: ownTracks > 0,
    },
    {
      id: "library",
      label: "Check BPM, key and energy",
      detail: !hasTracks
        ? "Add tracks first"
        : metadataComplete
          ? "Every track has a key and energy rating"
          : "Some tracks are missing a key or energy rating",
      href: "/library",
      done: metadataComplete,
    },
    {
      id: "set",
      label: "Build a running order",
      detail: hasSetWithTracks ? "At least one set has tracks" : "Create a set and add tracks",
      href: "/sets",
      done: hasSetWithTracks,
    },
    {
      id: "review",
      label: "Review transitions and energy",
      detail: reviewed ? "A set has been reviewed" : "Camelot, BPM jumps and energy flow",
      href: "/sets",
      done: reviewed,
    },
    {
      id: "export",
      label: "Export your prep sheet",
      detail: exported ? "Prep sheet exported" : "CSV for the booth or your notes",
      href: "/sets",
      done: exported,
    },
  ];

  let nextAssigned = false;
  return raw.map(({ done, ...step }) => {
    if (done) return { ...step, status: "done" as const };
    if (!nextAssigned) {
      nextAssigned = true;
      return { ...step, status: "next" as const };
    }
    return { ...step, status: "todo" as const };
  });
}
