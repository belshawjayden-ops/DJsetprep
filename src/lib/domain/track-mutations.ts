/**
 * Pure workspace mutations for tracks. The store persists the result.
 * Deleting tracks also removes them from any set's running order so sets
 * never reference missing tracks.
 */
import type { Track, WorkspaceData } from "./schemas";
import type { TrackInput } from "./track-input";
import type { PlanId } from "@/lib/billing/plans";
import { getEntitlements } from "@/lib/billing/plans";

export class LibraryLimitError extends Error {
  constructor(public readonly limit: number) {
    super(`Your plan allows up to ${limit.toLocaleString("en-GB")} tracks.`);
    this.name = "LibraryLimitError";
  }
}

export function assertCanAddTracks(data: WorkspaceData, count: number, plan: PlanId) {
  const max = getEntitlements(plan).maxLibraryTracks;
  if (max !== null && data.tracks.length + count > max) throw new LibraryLimitError(max);
}

export function addTrack(
  data: WorkspaceData,
  input: TrackInput,
  opts: { id: string; now: Date; plan: PlanId },
): WorkspaceData {
  assertCanAddTracks(data, 1, opts.plan);
  const track: Track = {
    id: opts.id,
    ...input,
    dateAdded: opts.now.toISOString(),
    source: "manual",
  };
  return { ...data, tracks: [...data.tracks, track] };
}

export function updateTrack(data: WorkspaceData, id: string, input: TrackInput): WorkspaceData {
  if (!data.tracks.some((t) => t.id === id)) throw new Error("Track not found.");
  return {
    ...data,
    tracks: data.tracks.map((t) => (t.id === id ? { ...t, ...input, energyUnset: false } : t)),
  };
}

export function deleteTracks(data: WorkspaceData, ids: Iterable<string>): WorkspaceData {
  const remove = new Set(ids);
  return {
    ...data,
    tracks: data.tracks.filter((t) => !remove.has(t.id)),
    sets: data.sets.map((s) =>
      s.trackIds.some((id) => remove.has(id))
        ? { ...s, trackIds: s.trackIds.filter((id) => !remove.has(id)) }
        : s,
    ),
  };
}

export function removeSampleTracks(data: WorkspaceData): WorkspaceData {
  return deleteTracks(
    data,
    data.tracks.filter((t) => t.source === "sample").map((t) => t.id),
  );
}

/** Very light duplicate hint for manual entry: same title + artist. */
export function findDuplicate(
  tracks: Track[],
  input: Pick<TrackInput, "title" | "artist">,
  ignoreId?: string,
): Track | undefined {
  const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
  return tracks.find(
    (t) => t.id !== ignoreId && norm(t.title) === norm(input.title) && norm(t.artist) === norm(input.artist),
  );
}

/** Add a batch of imported tracks in one write, respecting plan limits. */
export function importTracks(
  data: WorkspaceData,
  items: Array<TrackInput & { energyUnset?: boolean; rekordboxId?: string; location?: string }>,
  opts: { now: Date; plan: PlanId; makeId: () => string },
): WorkspaceData {
  assertCanAddTracks(data, items.length, opts.plan);
  const dateAdded = opts.now.toISOString();
  const added: Track[] = items.map((input) => ({
    id: opts.makeId(),
    ...input,
    dateAdded,
    source: "rekordbox" as const,
  }));
  return { ...data, tracks: [...data.tracks, ...added] };
}

/** Set the same energy on many tracks at once. Marks them as rated. */
export function setEnergyForTracks(data: WorkspaceData, ids: Iterable<string>, energy: number): WorkspaceData {
  if (!Number.isInteger(energy) || energy < 1 || energy > 10) throw new Error("Energy must be a whole number from 1 to 10.");
  const target = new Set(ids);
  return {
    ...data,
    tracks: data.tracks.map((t) => (target.has(t.id) ? { ...t, energy, energyUnset: false } : t)),
  };
}

/** Set a different energy on each track (for example from audio analysis). Marks them as rated. */
export function setEnergyMap(data: WorkspaceData, energies: Map<string, number>): WorkspaceData {
  for (const e of energies.values()) {
    if (!Number.isInteger(e) || e < 1 || e > 10) throw new Error("Energy must be a whole number from 1 to 10.");
  }
  return {
    ...data,
    tracks: data.tracks.map((t) => {
      const e = energies.get(t.id);
      return e === undefined ? t : { ...t, energy: e, energyUnset: false };
    }),
  };
}
