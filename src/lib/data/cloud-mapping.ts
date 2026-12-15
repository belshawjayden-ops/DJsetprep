/**
 * Mapping between the domain model and Supabase rows, plus the diff that
 * turns "old workspace -> new workspace" into the smallest set of writes.
 * Pure: no network, so it is unit tested.
 */
import type { DjSet, Track, WorkspaceData } from "@/lib/domain/schemas";
import { locationKey } from "@/lib/rekordbox/location";

export interface TrackRow {
  id: string;
  title: string;
  artist: string;
  bpm: number;
  musical_key: string | null;
  camelot_key: string | null;
  duration_sec: number;
  genre: string | null;
  energy: number;
  energy_unset: boolean;
  rating: number;
  date_added: string;
  source: Track["source"];
  rekordbox_id: string | null;
  location: string | null;
}

export interface SetRow {
  id: string;
  name: string;
  target_duration_min: number;
  start_bpm: number;
  end_bpm: number;
  track_ids: string[];
  version: number;
  version_of: string | null;
  notes: string | null;
  transition_overrides: Record<string, unknown>;
  reviewed_at: string | null;
  exported_at: string | null;
  created_at: string;
  updated_at: string;
}

export const TRACK_COLUMNS =
  "id,title,artist,bpm,musical_key,camelot_key,duration_sec,genre,energy,energy_unset,rating,date_added,source,rekordbox_id,location";
export const SET_COLUMNS =
  "id,name,target_duration_min,start_bpm,end_bpm,track_ids,version,version_of,notes,transition_overrides,reviewed_at,exported_at,created_at,updated_at";

const iso = (v: string) => new Date(v).toISOString();
const num = (v: number | string) => (typeof v === "string" ? Number(v) : v);

export function trackToRow(t: Track): TrackRow {
  return {
    id: t.id,
    title: t.title,
    artist: t.artist,
    bpm: t.bpm,
    musical_key: t.musicalKey,
    camelot_key: t.camelotKey,
    duration_sec: t.durationSec,
    genre: t.genre,
    energy: t.energy,
    energy_unset: t.energyUnset ?? false,
    rating: t.rating,
    date_added: t.dateAdded,
    source: t.source,
    rekordbox_id: t.rekordboxId ?? null,
    location: t.location ? locationKey(t.location) : null,
  };
}

/** Output is checked by workspaceSchema in the repository. */
export function rowToTrack(r: TrackRow): unknown {
  return {
    id: r.id,
    title: r.title,
    artist: r.artist,
    bpm: num(r.bpm),
    musicalKey: r.musical_key,
    camelotKey: r.camelot_key,
    durationSec: r.duration_sec,
    genre: r.genre,
    energy: r.energy,
    rating: r.rating,
    dateAdded: iso(r.date_added),
    source: r.source,
    ...(r.rekordbox_id ? { rekordboxId: r.rekordbox_id } : {}),
    ...(r.location ? { location: r.location } : {}),
    ...(r.energy_unset ? { energyUnset: true } : {}),
  };
}

export function setToRow(s: DjSet): SetRow {
  return {
    id: s.id,
    name: s.name,
    target_duration_min: s.targetDurationMin,
    start_bpm: s.startBpm,
    end_bpm: s.endBpm,
    track_ids: s.trackIds,
    version: s.version,
    version_of: s.versionOf ?? null,
    notes: s.notes ?? null,
    transition_overrides: s.transitionOverrides ?? {},
    reviewed_at: s.reviewedAt ?? null,
    exported_at: s.exportedAt ?? null,
    created_at: s.createdAt,
    updated_at: s.updatedAt,
  };
}

export function rowToSet(r: SetRow): unknown {
  const overrides = r.transition_overrides ?? {};
  return {
    id: r.id,
    name: r.name,
    targetDurationMin: r.target_duration_min,
    startBpm: num(r.start_bpm),
    endBpm: num(r.end_bpm),
    trackIds: r.track_ids ?? [],
    version: r.version,
    ...(r.version_of ? { versionOf: r.version_of } : {}),
    ...(r.notes ? { notes: r.notes } : {}),
    ...(Object.keys(overrides).length ? { transitionOverrides: overrides } : {}),
    ...(r.reviewed_at ? { reviewedAt: iso(r.reviewed_at) } : {}),
    ...(r.exported_at ? { exportedAt: iso(r.exported_at) } : {}),
    createdAt: iso(r.created_at),
    updatedAt: iso(r.updated_at),
  };
}

export interface WorkspaceDiff {
  upsertTracks: TrackRow[];
  deleteTrackIds: string[];
  upsertSets: SetRow[];
  deleteSetIds: string[];
}

function diffBy<T extends { id: string }, R>(prev: T[], next: T[], toRow: (x: T) => R) {
  const before = new Map(prev.map((x) => [x.id, x]));
  const after = new Set(next.map((x) => x.id));
  const upsert: R[] = [];
  for (const x of next) {
    const old = before.get(x.id);
    // Mutations return new objects only for what changed, so identity is a fast first check.
    if (old === x) continue;
    if (old && JSON.stringify(toRow(old)) === JSON.stringify(toRow(x))) continue;
    upsert.push(toRow(x));
  }
  const remove = prev.filter((x) => !after.has(x.id)).map((x) => x.id);
  return { upsert, remove };
}

export function diffWorkspace(prev: WorkspaceData, next: WorkspaceData): WorkspaceDiff {
  const t = diffBy(prev.tracks, next.tracks, trackToRow);
  const s = diffBy(prev.sets, next.sets, setToRow);
  return { upsertTracks: t.upsert, deleteTrackIds: t.remove, upsertSets: s.upsert, deleteSetIds: s.remove };
}

export const isEmptyDiff = (d: WorkspaceDiff) =>
  !d.upsertTracks.length && !d.deleteTrackIds.length && !d.upsertSets.length && !d.deleteSetIds.length;

/** Turn database errors into something a DJ can act on. */
export function friendlyDbError(err: { message?: string; code?: string } | null | undefined): string {
  const m = err?.message ?? "";
  if (/plan_limit_tracks/.test(m)) return "The Free plan holds up to 500 tracks. Delete some tracks first.";
  if (/plan_limit_sets/.test(m)) return "The Free plan allows 3 saved sets. Delete a set first.";
  if (err?.code === "42501" || /JWT|permission/i.test(m)) return "Your session has expired. Log in again.";
  if (/fetch|network/i.test(m)) return "Could not reach the server. Check your connection and try again.";
  return "Could not save to your account. Your last change was not saved.";
}
