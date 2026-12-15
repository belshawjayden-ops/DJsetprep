import { describe, expect, it } from "vitest";
import { createSeedWorkspace } from "@/lib/data/repository";
import { workspaceSchema, type WorkspaceData } from "./schemas";
import { parseMinutes, parseSetForm, emptySetForm } from "./set-input";
import {
  SetLimitError,
  addTracksToSet,
  clearSet,
  createSet,
  deleteSet,
  duplicateSetAsVersion,
  moveInSet,
  removeFromSet,
  updateSetDetails,
} from "./set-mutations";
import { hasVersions, planSet, setLabel } from "./set-plan";
import { deleteTracks } from "./track-mutations";

const NOW = new Date("2026-12-15T20:00:00Z");
const LATER = new Date("2026-12-15T21:00:00Z");
const details = { name: "Friday warm-up", targetDurationMin: 60, startBpm: 120, endBpm: 126 };

function withSet(): { data: WorkspaceData; ids: string[] } {
  const base = createSeedWorkspace(NOW);
  const data = createSet(base, details, { id: "s1", now: NOW, plan: "free" });
  return { data, ids: base.tracks.map((t) => t.id) };
}
const set = (d: WorkspaceData, id = "s1") => d.sets.find((s) => s.id === id)!;

describe("set form", () => {
  it("parses minutes in several formats", () => {
    expect(parseMinutes("90")).toBe(90);
    expect(parseMinutes("1:30")).toBe(90);
    expect(parseMinutes("1h30")).toBe(90);
    expect(parseMinutes("2h")).toBe(120);
    expect(parseMinutes("1h 15m")).toBe(75);
    expect(parseMinutes("abc")).toBeNull();
    expect(parseMinutes("1:75")).toBeNull();
  });

  it("accepts valid details and allows a falling BPM path", () => {
    const r = parseSetForm({ ...emptySetForm, name: " Closing ", targetDuration: "1:30", startBpm: "130", endBpm: "118,5" });
    expect(r).toEqual({ ok: true, details: { name: "Closing", targetDurationMin: 90, startBpm: 130, endBpm: 118.5 } });
  });

  it("reports field errors", () => {
    const r = parseSetForm({ name: "", targetDuration: "5", startBpm: "300", endBpm: "", notes: "" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["endBpm", "name", "startBpm", "targetDuration"]);
  });
});

describe("set mutations", () => {
  it("creates a valid empty set", () => {
    const { data } = withSet();
    expect(set(data)).toMatchObject({ name: "Friday warm-up", trackIds: [], version: 1 });
    expect(workspaceSchema.safeParse(data).success).toBe(true);
  });

  it("enforces the free plan limit of 3 sets, Pro is unlimited", () => {
    let d = createSeedWorkspace(NOW);
    for (const id of ["a", "b", "c"]) d = createSet(d, details, { id, now: NOW, plan: "free" });
    expect(() => createSet(d, details, { id: "d", now: NOW, plan: "free" })).toThrow(SetLimitError);
    expect(() => duplicateSetAsVersion(d, "a", { id: "d", now: NOW, plan: "free" })).toThrow(SetLimitError);
    expect(createSet(d, details, { id: "d", now: NOW, plan: "pro" }).sets).toHaveLength(4);
  });

  it("adds tracks, skipping duplicates and unknown ids, and can insert at a position", () => {
    const { data, ids } = withSet();
    const a = addTracksToSet(data, "s1", [ids[0], ids[1], ids[0], "missing"], LATER);
    expect(a.added).toBe(2);
    expect(a.skipped).toBe(2);
    expect(set(a.data).trackIds).toEqual([ids[0], ids[1]]);
    expect(set(a.data).updatedAt).toBe(LATER.toISOString());
    const b = addTracksToSet(a.data, "s1", [ids[2]], LATER, 1);
    expect(set(b.data).trackIds).toEqual([ids[0], ids[2], ids[1]]);
    expect(addTracksToSet(b.data, "s1", [ids[0]], LATER).added).toBe(0);
  });

  it("moves, removes and clears", () => {
    const { data, ids } = withSet();
    let d = addTracksToSet(data, "s1", ids.slice(0, 4), NOW).data;
    d = moveInSet(d, "s1", 0, 3, LATER);
    expect(set(d).trackIds).toEqual([ids[1], ids[2], ids[3], ids[0]]);
    d = moveInSet(d, "s1", 3, 0, LATER);
    expect(set(d).trackIds).toEqual(ids.slice(0, 4));
    expect(moveInSet(d, "s1", 1, 1, LATER)).toBe(d);
    expect(() => moveInSet(d, "s1", 9, 0, LATER)).toThrow();
    d = removeFromSet(d, "s1", ids[1], LATER);
    expect(set(d).trackIds).toEqual([ids[0], ids[2], ids[3]]);
    expect(set(clearSet(d, "s1", LATER)).trackIds).toEqual([]);
  });

  it("updates details, keeps tracks and can clear notes", () => {
    const { data, ids } = withSet();
    let d = addTracksToSet(data, "s1", [ids[0]], NOW).data;
    d = updateSetDetails(d, "s1", { ...details, name: "Renamed", notes: "Open with vocals" }, LATER);
    expect(set(d)).toMatchObject({ name: "Renamed", notes: "Open with vocals", trackIds: [ids[0]] });
    d = updateSetDetails(d, "s1", { ...details, name: "Renamed" }, LATER);
    expect(set(d).notes).toBeUndefined();
  });

  it("duplicates as numbered versions of the same family", () => {
    const { data, ids } = withSet();
    let d = addTracksToSet(data, "s1", [ids[0], ids[1]], NOW).data;
    d = duplicateSetAsVersion(d, "s1", { id: "s2", now: LATER, plan: "free" });
    d = duplicateSetAsVersion(d, "s2", { id: "s3", now: LATER, plan: "free" });
    expect(set(d, "s2")).toMatchObject({ version: 2, versionOf: "s1", trackIds: [ids[0], ids[1]] });
    expect(set(d, "s3")).toMatchObject({ version: 3, versionOf: "s1" });
    expect(setLabel(set(d, "s3"))).toBe("Friday warm-up (v3)");
    expect(hasVersions(set(d, "s1"), d.sets)).toBe(true);
    expect(hasVersions(set(withSet().data), withSet().data.sets)).toBe(false);
    // Copies are independent.
    d = removeFromSet(d, "s2", ids[0], LATER);
    expect(set(d, "s1").trackIds).toHaveLength(2);
    expect(workspaceSchema.safeParse(d).success).toBe(true);
  });

  it("deletes a set and removes deleted tracks from running orders", () => {
    const { data, ids } = withSet();
    let d = addTracksToSet(data, "s1", [ids[0], ids[1]], NOW).data;
    d = deleteTracks(d, [ids[0]]);
    expect(set(d).trackIds).toEqual([ids[1]]);
    expect(deleteSet(d, "s1").sets).toHaveLength(0);
    expect(() => deleteSet(d, "nope")).toThrow();
  });
});

describe("planSet", () => {
  it("computes timing, BPM targets and data gaps", () => {
    const { data } = withSet();
    const t = data.tracks.slice(0, 3).map((x, i) => ({ ...x, id: `p${i}`, durationSec: 600, bpm: 120 + i * 3 }));
    t[1] = { ...t[1], camelotKey: null, energyUnset: true };
    const s = { ...set(data), trackIds: ["p0", "p1", "p2", "ghost"], targetDurationMin: 30 };
    const p = planSet(s, new Map(t.map((x) => [x.id, x])));
    expect(p.slots.map((x) => x.startSec)).toEqual([0, 600, 1200]);
    expect(p.slots.map((x) => x.targetBpm)).toEqual([120, 122, 124]);
    expect(p.slots.map((x) => x.bpmOffset)).toEqual([0, 1, 2]);
    expect(p).toMatchObject({ plannedSec: 1800, targetSec: 1800, remainingSec: 0, progress: 1, unknownKeys: 1, unratedEnergy: 1 });
    expect(p.bpmRange).toEqual({ min: 120, max: 126 });
  });

  it("handles an empty set", () => {
    const { data } = withSet();
    const p = planSet(set(data), new Map());
    expect(p).toMatchObject({ plannedSec: 0, remainingSec: 3600, bpmRange: null, slots: [] });
  });
});
