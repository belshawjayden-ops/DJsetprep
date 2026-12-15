/**
 * Search, filter and sort for the music library. Pure so it can be unit
 * tested and later mirrored by a Supabase query.
 */
import type { Track } from "./schemas";
import { camelotParts } from "@/lib/music/camelot";

export const SORT_KEYS = [
  "dateAdded",
  "title",
  "artist",
  "bpm",
  "key",
  "energy",
  "duration",
  "rating",
] as const;
export type SortKey = (typeof SORT_KEYS)[number];
export type SortDir = "asc" | "desc";

export interface LibraryQuery {
  search: string;
  genre: string | null; // null = all genres
  energyMin: number;
  energyMax: number;
  /** Only tracks whose energy was never set (for bulk rating after import). */
  unratedOnly: boolean;
  sortKey: SortKey;
  sortDir: SortDir;
}

export const DEFAULT_QUERY: LibraryQuery = {
  search: "",
  genre: null,
  energyMin: 1,
  energyMax: 10,
  unratedOnly: false,
  sortKey: "dateAdded",
  sortDir: "desc",
};

/** Genre value used to filter tracks that have no genre tag. */
export const NO_GENRE = "__none__";

export function isFiltered(q: LibraryQuery): boolean {
  return (
    q.search.trim() !== "" ||
    q.genre !== null ||
    q.energyMin !== 1 ||
    q.energyMax !== 10 ||
    q.unratedOnly
  );
}

/** Camelot wheel order: 1A, 1B, 2A, 2B ... 12B. */
function keyRank(t: Track): number | null {
  if (!t.camelotKey) return null;
  const { number, mode } = camelotParts(t.camelotKey);
  return number * 2 + (mode === "B" ? 1 : 0);
}

function compare(a: Track, b: Track, key: SortKey): number {
  switch (key) {
    case "title":
      return a.title.localeCompare(b.title, "en-GB", { sensitivity: "base" });
    case "artist":
      return a.artist.localeCompare(b.artist, "en-GB", { sensitivity: "base" });
    case "bpm":
      return a.bpm - b.bpm;
    case "energy":
      return a.energy - b.energy;
    case "duration":
      return a.durationSec - b.durationSec;
    case "rating":
      return a.rating - b.rating;
    case "dateAdded":
      return a.dateAdded.localeCompare(b.dateAdded);
    case "key":
      // Handled separately so unknown keys always sort last.
      return 0;
  }
}

export function queryLibrary(tracks: Track[], q: LibraryQuery): Track[] {
  const terms = q.search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const dir = q.sortDir === "asc" ? 1 : -1;

  const energyFiltered = q.energyMin !== 1 || q.energyMax !== 10;
  const filtered = tracks.filter((t) => {
    if (q.unratedOnly && !t.energyUnset) return false;
    if (t.energyUnset) {
      // Unrated tracks have no real energy, so they never match an energy filter.
      if (energyFiltered) return false;
    } else if (t.energy < q.energyMin || t.energy > q.energyMax) {
      return false;
    }
    if (q.genre === NO_GENRE ? t.genre !== null : q.genre !== null && t.genre !== q.genre) {
      return false;
    }
    if (terms.length) {
      const hay = `${t.title} ${t.artist} ${t.genre ?? ""}`.toLowerCase();
      if (!terms.every((term) => hay.includes(term))) return false;
    }
    return true;
  });

  return filtered.sort((a, b) => {
    let primary: number;
    if (q.sortKey === "key") {
      const ra = keyRank(a);
      const rb = keyRank(b);
      if (ra === null && rb === null) primary = 0;
      else if (ra === null) return 1; // unknown keys last regardless of direction
      else if (rb === null) return -1;
      else primary = (ra - rb) * dir;
    } else if (q.sortKey === "energy" && (a.energyUnset || b.energyUnset)) {
      if (a.energyUnset && b.energyUnset) primary = 0;
      else return a.energyUnset ? 1 : -1; // unrated energy always last
    } else {
      primary = compare(a, b, q.sortKey) * dir;
    }
    if (primary !== 0) return primary;
    // Stable, DJ-friendly tie-breakers: BPM then title.
    return a.bpm - b.bpm || a.title.localeCompare(b.title, "en-GB");
  });
}

export function listGenres(tracks: Track[]): { genres: string[]; hasUntagged: boolean } {
  const set = new Set<string>();
  let hasUntagged = false;
  for (const t of tracks) {
    if (t.genre) set.add(t.genre);
    else hasUntagged = true;
  }
  return { genres: [...set].sort((a, b) => a.localeCompare(b, "en-GB")), hasUntagged };
}
