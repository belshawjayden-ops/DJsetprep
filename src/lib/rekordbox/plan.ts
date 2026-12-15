/**
 * Turns parsed Rekordbox data into an import plan: which tracks are new,
 * which are duplicates, which are skipped and why. Pure; nothing is saved.
 */
import { locationKey } from "./location";
import type { Track } from "@/lib/domain/schemas";
import type { TrackInput } from "@/lib/domain/track-input";
import { canonicalKeyName, toCamelot } from "@/lib/music/camelot";
import type { RekordboxLibrary, RekordboxTrack } from "./parse";

export type CandidateStatus = "new" | "possible-duplicate" | "duplicate" | "short" | "invalid";

export interface ImportCandidate {
  raw: RekordboxTrack;
  status: CandidateStatus;
  /** Why it is skipped / flagged (shown to the user) */
  reason: string | null;
  /** Non-blocking notes about how data was interpreted */
  warnings: string[];
  /** Mapped track data; null when the row is invalid */
  track: (TrackInput & { energyUnset: boolean; rekordboxId: string; location?: string }) | null;
}

export interface ImportOptions {
  includeShort: boolean;
  includePossibleDuplicates: boolean;
}

export const DEFAULT_IMPORT_OPTIONS: ImportOptions = {
  includeShort: false,
  includePossibleDuplicates: false,
};

/** Tracks shorter than this are treated as loops / one-shots by default. */
export const SHORT_TRACK_SECONDS = 60;

const norm = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, " ")
    .trim();

const keyOf = (title: string, artist: string) => `${norm(title)}\u0000${norm(artist)}`;

function cleanGenre(genre: string): { genre: string | null; warning?: string } {
  if (!genre) return { genre: null };
  if (/^(https?:\/\/|www\.)/i.test(genre) || /\.(com|net|org|co\.uk)\b/i.test(genre)) {
    return { genre: null, warning: "Genre looked like a web address, so it was left blank" };
  }
  return { genre: genre.slice(0, 60) };
}

function splitArtist(name: string, artist: string): { title: string; artist: string; warning?: string } {
  if (artist) return { title: name, artist };
  const m = /^(.+?)\s+[-–—]\s+(.+)$/.exec(name);
  if (m) return { artist: m[1].trim(), title: m[2].trim(), warning: "Artist taken from the title" };
  return { title: name, artist: "Unknown artist", warning: "No artist in Rekordbox" };
}

/**
 * Mixed In Key and similar tools write energy into comments, either as
 * "Energy 7" or in the short "8A - 7" form (Camelot key, then energy).
 */
export function energyFromComments(comments: string): number | null {
  const named = /\benergy\s*[:\-]?\s*(10|[1-9])\b/i.exec(comments);
  if (named) return Number(named[1]);
  const short = /^\s*(?:1[0-2]|[1-9])[AB]\s*-\s*(10|[1-9])(?![\d.])/i.exec(comments);
  return short ? Number(short[1]) : null;
}

function mapTrack(raw: RekordboxTrack): Pick<ImportCandidate, "track" | "warnings"> {
  const warnings: string[] = [];
  const split = splitArtist(raw.name, raw.artist);
  if (split.warning) warnings.push(split.warning);
  const g = cleanGenre(raw.genre);
  if (g.warning) warnings.push(g.warning);

  const camelotKey = toCamelot(raw.tonality);
  if (!raw.tonality) warnings.push("No key in Rekordbox");
  else if (!camelotKey) warnings.push(`Key "${raw.tonality}" not recognised`);

  const energy = energyFromComments(raw.comments);

  return {
    warnings,
    track: {
      title: split.title.slice(0, 200),
      artist: split.artist.slice(0, 200),
      bpm: Math.round(raw.averageBpm * 100) / 100,
      musicalKey: camelotKey ? canonicalKeyName(camelotKey) : null,
      camelotKey,
      durationSec: Math.round(raw.totalTime),
      genre: g.genre,
      energy: energy ?? 5,
      energyUnset: energy === null,
      rating: Math.max(0, Math.min(5, Math.round(raw.rating / 51))),
      rekordboxId: raw.trackId,
      location: raw.location ? locationKey(raw.location) : undefined,
    },
  };
}

function invalidReason(raw: RekordboxTrack): string | null {
  if (!raw.name) return "No title";
  if (raw.averageBpm <= 0) return "No BPM (usually a sample or one-shot)";
  if (raw.averageBpm < 40 || raw.averageBpm > 250) return "BPM outside 40 to 250";
  if (raw.totalTime <= 0) return "No duration";
  if (raw.totalTime > 3 * 3600) return "Longer than 3 hours";
  return null;
}

export interface ImportPlan {
  candidates: ImportCandidate[];
  counts: Record<CandidateStatus, number>;
  toImport: ImportCandidate[];
}

export function buildImportPlan(
  library: RekordboxLibrary,
  existing: Track[],
  opts: ImportOptions = DEFAULT_IMPORT_OPTIONS,
  scopeTrackIds?: string[],
): ImportPlan {
  const byId = new Map(library.tracks.map((t) => [t.trackId, t]));
  const scoped: RekordboxTrack[] = scopeTrackIds
    ? [...new Set(scopeTrackIds)].map((id) => byId.get(id)).filter((t): t is RekordboxTrack => !!t)
    : library.tracks;

  const existingIds = new Set(existing.map((t) => t.rekordboxId).filter(Boolean));
  const existingLocations = new Set(existing.flatMap((t) => (t.location ? [locationKey(t.location)] : [])));
  const existingKeys = new Set(existing.map((t) => keyOf(t.title, t.artist)));
  const seenInFile = new Set<string>();

  const candidates: ImportCandidate[] = scoped.map((raw) => {
    const invalid = invalidReason(raw);
    if (invalid) return { raw, status: "invalid", reason: invalid, warnings: [], track: null };

    const { track, warnings } = mapTrack(raw);
    const k = keyOf(track!.title, track!.artist);

    let status: CandidateStatus = "new";
    let reason: string | null = null;
    if (existingIds.has(raw.trackId) || (raw.location && existingLocations.has(locationKey(raw.location)))) {
      status = "duplicate";
      reason = "Already in your library";
    } else if (seenInFile.has(k)) {
      status = "duplicate";
      reason = "Appears more than once in this file";
    } else if (existingKeys.has(k)) {
      status = "possible-duplicate";
      reason = "Same title and artist already in your library";
    } else if (raw.totalTime < SHORT_TRACK_SECONDS) {
      status = "short";
      reason = "Under 1 minute (likely a loop or sample)";
    }
    seenInFile.add(k);
    return { raw, status, reason, warnings, track };
  });

  const counts: Record<CandidateStatus, number> = {
    new: 0,
    "possible-duplicate": 0,
    duplicate: 0,
    short: 0,
    invalid: 0,
  };
  for (const c of candidates) counts[c.status]++;

  const toImport = candidates.filter(
    (c) =>
      c.status === "new" ||
      (c.status === "short" && opts.includeShort) ||
      (c.status === "possible-duplicate" && opts.includePossibleDuplicates),
  );

  return { candidates, counts, toImport };
}
