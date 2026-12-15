import { describe, expect, it } from "vitest";
import { createSeedWorkspace } from "@/lib/data/repository";
import { workspaceSchema, type WorkspaceData } from "./schemas";
import { LibraryLimitError, addTrack, deleteTracks, findDuplicate, removeSampleTracks, setEnergyForTracks, updateTrack } from "./track-mutations";
import type { TrackInput } from "./track-input";

const NOW = new Date("2026-12-10T12:00:00Z");
const input: TrackInput = { title: "New One", artist: "Someone", bpm: 126, musicalKey: "Am", camelotKey: "8A", durationSec: 400, genre: "House", energy: 6, rating: 3 };

function withSet(data: WorkspaceData): WorkspaceData {
  return {
    ...data,
    sets: [{ id: "s1", name: "Test", targetDurationMin: 60, startBpm: 122, endBpm: 128, trackIds: [data.tracks[0].id, data.tracks[1].id], version: 1, createdAt: NOW.toISOString(), updatedAt: NOW.toISOString() }],
  };
}

describe("track mutations", () => {
  it("adds a manual track that passes schema validation", () => {
    const next = addTrack(createSeedWorkspace(NOW), input, { id: "t-new", now: NOW, plan: "free" });
    expect(next.tracks.at(-1)).toMatchObject({ id: "t-new", source: "manual" });
    expect(workspaceSchema.safeParse(next).success).toBe(true);
  });

  it("enforces the free plan library limit", () => {
    const base = createSeedWorkspace(NOW);
    const full = { ...base, tracks: Array.from({ length: 1000 }, (_, i) => ({ ...base.tracks[0], id: `t${i}` })) };
    expect(() => addTrack(full, input, { id: "x", now: NOW, plan: "free" })).toThrow(LibraryLimitError);
    expect(() => addTrack(full, input, { id: "x", now: NOW, plan: "pro" })).not.toThrow();
  });

  it("allows the free plan up to exactly 500 tracks", () => {
    const base = createSeedWorkspace(NOW);
    const make = (n: number) => ({ ...base, tracks: Array.from({ length: n }, (_, i) => ({ ...base.tracks[0], id: `t${i}` })) });
    expect(make(499).tracks).toHaveLength(499);
    expect(addTrack(make(499), input, { id: "x", now: NOW, plan: "free" }).tracks).toHaveLength(500);
    expect(() => addTrack(make(500), input, { id: "x", now: NOW, plan: "free" })).toThrow(LibraryLimitError);
  });

  it("updates a track but keeps id, date and source", () => {
    const base = createSeedWorkspace(NOW);
    const t = base.tracks[0];
    const next = updateTrack(base, t.id, input);
    const updated = next.tracks.find((x) => x.id === t.id)!;
    expect(updated).toMatchObject({ title: "New One", id: t.id, dateAdded: t.dateAdded, source: "sample" });
    expect(() => updateTrack(base, "missing", input)).toThrow();
  });

  it("deletes tracks and removes them from sets", () => {
    const base = withSet(createSeedWorkspace(NOW));
    const id = base.tracks[0].id;
    const next = deleteTracks(base, [id]);
    expect(next.tracks.some((t) => t.id === id)).toBe(false);
    expect(next.sets[0].trackIds).toEqual([base.tracks[1].id]);
  });

  it("removes only sample tracks", () => {
    const base = addTrack(createSeedWorkspace(NOW), input, { id: "mine", now: NOW, plan: "free" });
    expect(removeSampleTracks(base).tracks.map((t) => t.id)).toEqual(["mine"]);
  });

  it("finds duplicates by normalised title and artist", () => {
    const base = createSeedWorkspace(NOW);
    const t = base.tracks[0];
    expect(findDuplicate(base.tracks, { title: ` ${t.title.toUpperCase()} `, artist: t.artist })?.id).toBe(t.id);
    expect(findDuplicate(base.tracks, { title: t.title, artist: t.artist }, t.id)).toBeUndefined();
  });
});

describe("bulk energy", () => {
  it("sets energy on the chosen tracks only and marks them rated", () => {
    const base = createSeedWorkspace(NOW);
    const data = { ...base, tracks: base.tracks.map((t) => ({ ...t, energyUnset: true })) };
    const ids = [data.tracks[0].id, data.tracks[2].id];
    const next = setEnergyForTracks(data, ids, 8);
    expect(next.tracks[0]).toMatchObject({ energy: 8, energyUnset: false });
    expect(next.tracks[2]).toMatchObject({ energy: 8, energyUnset: false });
    expect(next.tracks[1].energyUnset).toBe(true);
    expect(workspaceSchema.safeParse(next).success).toBe(true);
  });

  it("rejects energy outside 1 to 10", () => {
    const base = createSeedWorkspace(NOW);
    expect(() => setEnergyForTracks(base, [base.tracks[0].id], 0)).toThrow();
    expect(() => setEnergyForTracks(base, [base.tracks[0].id], 11)).toThrow();
    expect(() => setEnergyForTracks(base, [base.tracks[0].id], 5.5)).toThrow();
  });
});
