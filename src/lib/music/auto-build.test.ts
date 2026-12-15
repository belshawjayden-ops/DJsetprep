import { describe, expect, it } from "vitest";
import { createSeedWorkspace } from "@/lib/data/repository";
import type { Track } from "@/lib/domain/schemas";
import { analyseSet } from "@/lib/domain/set-analysis";
import { autoBuild, autoOrder, energyTarget } from "./auto-build";

const NOW = new Date("2026-12-15T12:00:00Z");
const base = createSeedWorkspace(NOW).tracks[0];
const KEYS = ["1A", "2A", "3A", "4A", "5A", "6A", "7A", "8A", "9A", "10A", "11A", "12A", "1B", "5B", "8B", "11B"];
// A varied, deterministic fake library.
const library: Track[] = Array.from({ length: 160 }, (_, i) => ({
  ...base,
  id: `t${i}`,
  title: `T${i}`,
  bpm: 116 + ((i * 7) % 20),
  camelotKey: KEYS[(i * 5) % KEYS.length] as Track["camelotKey"],
  energy: 1 + ((i * 3) % 10),
  energyUnset: i % 9 === 0,
  durationSec: 300 + ((i * 13) % 120),
}));
const opts = { targetSec: 60 * 60, startBpm: 120, endBpm: 128, shape: "build" as const };

const review = (tracks: Track[]) =>
  analyseSet(
    {
      id: "s",
      name: "x",
      targetDurationMin: 60,
      startBpm: 120,
      endBpm: 128,
      trackIds: tracks.map((t) => t.id),
      version: 1,
      createdAt: NOW.toISOString(),
      updatedAt: NOW.toISOString(),
    },
    new Map(library.map((t) => [t.id, t])),
  );

describe("autoBuild", () => {
  it("fills the target length with well-rated, unique transitions", () => {
    const r = autoBuild(library, opts);
    expect(r.short).toBe(false);
    expect(r.plannedSec).toBeGreaterThanOrEqual(opts.targetSec - 120);
    expect(new Set(r.tracks.map((t) => t.id)).size).toBe(r.tracks.length);
    const a = review(r.tracks);
    expect(a.counts.risk).toBe(0);
    expect(a.counts.excellent + a.counts.compatible).toBeGreaterThanOrEqual(Math.ceil(a.transitions.length * 0.7));
    // Tempo follows the plan: starts near 120, ends near 128.
    expect(Math.abs(r.tracks[0].bpm - 120)).toBeLessThanOrEqual(3);
    expect(Math.abs(r.tracks.at(-1)!.bpm - 128)).toBeLessThanOrEqual(4);
  });

  it("is deterministic", () => {
    expect(autoBuild(library, opts).tracks.map((t) => t.id)).toEqual(autoBuild(library, opts).tracks.map((t) => t.id));
  });

  it("keeps existing tracks at the start and continues from them", () => {
    const keep = [library[5], library[40]];
    const r = autoBuild(library, opts, keep);
    expect(r.tracks.slice(0, 2).map((t) => t.id)).toEqual(["t5", "t40"]);
    expect(r.tracks.filter((t) => t.id === "t5")).toHaveLength(1);
  });

  it("reports when the library is too small", () => {
    const r = autoBuild(library.slice(0, 4), opts);
    expect(r.short).toBe(true);
  });

  it("builds energy upwards for a building set", () => {
    const r = autoBuild(library, opts);
    const rated = r.tracks.filter((t) => !t.energyUnset);
    const half = Math.floor(rated.length / 2);
    const avg = (xs: Track[]) => xs.reduce((s, t) => s + t.energy, 0) / xs.length;
    expect(avg(rated.slice(half))).toBeGreaterThan(avg(rated.slice(0, half)));
  });
});

describe("autoOrder", () => {
  it("uses every track once and improves a shuffled order", () => {
    const picked = autoBuild(library, opts).tracks;
    const shuffled = [...picked].sort((a, b) => (a.id < b.id ? 1 : -1));
    const ordered = autoOrder(shuffled, opts);
    expect([...ordered].map((t) => t.id).sort()).toEqual([...shuffled].map((t) => t.id).sort());
    const score = (ts: Track[]) => {
      const c = review(ts).counts;
      return c.excellent * 2 + c.compatible - c.experimental - c.risk * 3;
    };
    expect(score(ordered)).toBeGreaterThan(score(shuffled));
  });
});

describe("energyTarget", () => {
  it("follows each shape", () => {
    expect(energyTarget("build", 0)).toBe(3);
    expect(energyTarget("build", 1)).toBe(9);
    expect(energyTarget("arc", 0.68)).toBeCloseTo(9);
    expect(energyTarget("arc", 1)).toBeCloseTo(6);
    expect(energyTarget("ignore", 0.5)).toBeNull();
  });
});
