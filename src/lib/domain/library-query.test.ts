import { describe, expect, it } from "vitest";
import { buildSampleTracks } from "@/lib/data/sample-tracks";
import { DEFAULT_QUERY, NO_GENRE, isFiltered, listGenres, queryLibrary } from "./library-query";
import type { Track } from "./schemas";

const NOW = new Date("2026-12-10T12:00:00Z");
const tracks = buildSampleTracks(NOW);
const q = (over: Partial<typeof DEFAULT_QUERY>) => ({ ...DEFAULT_QUERY, ...over });

describe("queryLibrary", () => {
  it("returns everything with the default query, newest first", () => {
    const r = queryLibrary(tracks, DEFAULT_QUERY);
    expect(r).toHaveLength(tracks.length);
    expect(r[0].dateAdded >= r[1].dateAdded).toBe(true);
    expect(isFiltered(DEFAULT_QUERY)).toBe(false);
  });

  it("searches title, artist and genre with all terms required", () => {
    expect(queryLibrary(tracks, q({ search: "vektor" })).every((t) => t.artist === "Vektor Haus")).toBe(true);
    expect(queryLibrary(tracks, q({ search: "vektor hydraulic" }))).toHaveLength(1);
    expect(queryLibrary(tracks, q({ search: "garage" })).every((t) => t.genre === "UK Garage")).toBe(true);
    expect(queryLibrary(tracks, q({ search: "zzzz" }))).toHaveLength(0);
  });

  it("filters by genre and energy range", () => {
    const r = queryLibrary(tracks, q({ genre: "Techno", energyMin: 8, energyMax: 9 }));
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((t) => t.genre === "Techno" && t.energy >= 8 && t.energy <= 9)).toBe(true);
  });

  it("filters untagged genres", () => {
    const withUntagged: Track[] = [...tracks, { ...tracks[0], id: "x", genre: null }];
    expect(queryLibrary(withUntagged, q({ genre: NO_GENRE })).map((t) => t.id)).toEqual(["x"]);
    expect(listGenres(withUntagged).hasUntagged).toBe(true);
  });

  it("sorts by BPM both ways", () => {
    const asc = queryLibrary(tracks, q({ sortKey: "bpm", sortDir: "asc" })).map((t) => t.bpm);
    expect(asc).toEqual([...asc].sort((a, b) => a - b));
    const desc = queryLibrary(tracks, q({ sortKey: "bpm", sortDir: "desc" })).map((t) => t.bpm);
    expect(desc).toEqual([...desc].sort((a, b) => b - a));
  });

  it("sorts by Camelot wheel order with unknown keys last", () => {
    const withUnknown: Track[] = [{ ...tracks[0], id: "nokey", camelotKey: null, musicalKey: null }, ...tracks];
    for (const dir of ["asc", "desc"] as const) {
      const r = queryLibrary(withUnknown, q({ sortKey: "key", sortDir: dir }));
      expect(r.at(-1)?.id).toBe("nokey");
    }
    const keys = queryLibrary(tracks, q({ sortKey: "key", sortDir: "asc" })).map((t) => t.camelotKey!);
    const rank = (k: string) => Number(k.slice(0, -1)) * 2 + (k.endsWith("B") ? 1 : 0);
    expect(keys.map(rank)).toEqual([...keys.map(rank)].sort((a, b) => a - b));
  });

  it("excludes unrated energy from energy filters and sorts it last", () => {
    const withUnset: Track[] = [{ ...tracks[0], id: "unrated", energy: 5, energyUnset: true }, ...tracks];
    expect(queryLibrary(withUnset, DEFAULT_QUERY).some((t) => t.id === "unrated")).toBe(true);
    expect(queryLibrary(withUnset, q({ energyMin: 5, energyMax: 5 })).some((t) => t.id === "unrated")).toBe(false);
    for (const dir of ["asc", "desc"] as const) {
      expect(queryLibrary(withUnset, q({ sortKey: "energy", sortDir: dir })).at(-1)?.id).toBe("unrated");
    }
  });
});

describe("unrated energy filter", () => {
  it("shows only tracks whose energy was never set", () => {
    const tracks = buildSampleTracks(NOW);
    const mixed = tracks.map((t, i) => (i < 3 ? { ...t, energyUnset: true } : t));
    const r = queryLibrary(mixed, q({ unratedOnly: true }));
    expect(r).toHaveLength(3);
    expect(r.every((t) => t.energyUnset)).toBe(true);
    expect(isFiltered(q({ unratedOnly: true }))).toBe(true);
  });
});
