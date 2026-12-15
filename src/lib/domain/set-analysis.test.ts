import { describe, expect, it } from "vitest";
import { createSeedWorkspace } from "@/lib/data/repository";
import type { DjSet, Track, WorkspaceData } from "./schemas";
import { workspaceSchema } from "./schemas";
import { analyseSet, suggestNext } from "./set-analysis";
import {
  createSet,
  duplicateSetAsVersion,
  markSetExported,
  markSetReviewed,
  setTransitionOverride,
  transitionKey,
} from "./set-mutations";
import { csvCell, csvFileName, setToCsv, toCsv } from "@/lib/export/csv";
import { prepChecklist } from "./selectors";

const NOW = new Date("2026-12-15T20:00:00Z");
const base = createSeedWorkspace(NOW).tracks[0];
const mk = (id: string, bpm: number, key: string | null, energy: number, extra: Partial<Track> = {}): Track =>
  ({
    ...base,
    id,
    title: `T ${id}`,
    artist: "A",
    bpm,
    camelotKey: key,
    musicalKey: null,
    energy,
    durationSec: 360,
    energyUnset: false,
    genre: "Tech House",
    ...extra,
  }) as Track;

const tracks = [
  mk("a", 122, "8A", 4),
  mk("b", 123, "9A", 5),
  mk("c", 124, "3A", 9), // clashing key, big energy jump
  mk("d", 140, "3A", 9), // tempo jump
  mk("e", 140, null, 5, { energyUnset: true }),
];
const set: DjSet = {
  id: "s",
  name: 'Test, "quoted" set',
  targetDurationMin: 60,
  startBpm: 122,
  endBpm: 128,
  trackIds: tracks.map((t) => t.id),
  version: 1,
  createdAt: NOW.toISOString(),
  updatedAt: NOW.toISOString(),
};
const byId = new Map(tracks.map((t) => [t.id, t]));

describe("analyseSet", () => {
  it("rates each transition and counts tiers", () => {
    const a = analyseSet(set, byId);
    expect(a.transitions.map((t) => t.tier)).toEqual(["excellent", "risk", "risk", null]);
    expect(a.counts).toEqual({
      excellent: 1,
      compatible: 0,
      experimental: 0,
      risk: 2,
      unknown: 1,
    });
    expect(a.curve.map((p) => p.energy)).toEqual([4, 5, 9, 9, null]);
    expect(a.peakAt).toBe(0.5);
  });

  it("writes plain-English warnings, risks first", () => {
    const a = analyseSet(set, byId);
    const ids = a.warnings.map((w) => w.id);
    expect(ids.slice(0, 2)).toEqual(["key-2", "bpm-3"]);
    expect(ids).toContain("energy-2");
    expect(ids).toContain("unknown-keys");
    expect(ids).toContain("unrated");
    expect(a.warnings[0].text).toContain("keys clash (9A to 3A)");
  });

  it("applies the DJ's override and drops its warnings", () => {
    const ws: WorkspaceData = { schemaVersion: 1, tracks, sets: [set] };
    const next = setTransitionOverride(ws, "s", "b", "c", { tier: "compatible", note: "Cut on the drop" }, NOW);
    expect(next.sets[0].transitionOverrides).toEqual({
      [transitionKey("b", "c")]: {
        tier: "compatible",
        note: "Cut on the drop",
      },
    });
    const a = analyseSet(next.sets[0], byId);
    expect(a.transitions[1]).toMatchObject({
      tier: "compatible",
      override: { note: "Cut on the drop" },
    });
    expect(a.warnings.map((w) => w.id)).not.toContain("key-2");
    expect(workspaceSchema.safeParse(next).success).toBe(true);
    // Clearing removes it entirely
    const cleared = setTransitionOverride(next, "s", "b", "c", { note: "  " }, NOW);
    expect(cleared.sets[0].transitionOverrides).toBeUndefined();
  });

  it("flags an early peak in a building set", () => {
    const early = [
      mk("p", 122, "8A", 10),
      mk("q", 123, "8A", 5),
      mk("r", 124, "8A", 5),
      mk("s2", 125, "8A", 6),
      mk("t", 126, "8A", 6),
    ];
    const a = analyseSet({ ...set, trackIds: early.map((t) => t.id) }, new Map(early.map((t) => [t.id, t])));
    expect(a.warnings.map((w) => w.id)).toContain("early-peak");
  });
});

describe("suggestNext", () => {
  it("returns only harmonic, tempo-close tracks, best first", () => {
    const lib = [
      mk("x1", 124, "8A", 5),
      mk("x2", 125, "9A", 5),
      mk("x3", 124, "3A", 5),
      mk("x4", 135, "8A", 5),
      mk("x5", 127, "8B", 5),
      mk("x6", 124, null, 5),
    ];
    const s = suggestNext(mk("last", 124, "8A", 5), lib, new Set(["x5"]));
    expect(s.map((x) => x.track.id)).toEqual(["x1", "x2"]);
  });
});

describe("review, export and versions", () => {
  it("marks review and export, and new versions start fresh", () => {
    let ws = createSet(
      createSeedWorkspace(NOW),
      { name: "S", targetDurationMin: 60, startBpm: 120, endBpm: 125 },
      { id: "s1", now: NOW, plan: "free" },
    );
    ws = markSetExported(markSetReviewed(ws, "s1", NOW), "s1", NOW);
    expect(ws.sets[0]).toMatchObject({
      reviewedAt: NOW.toISOString(),
      exportedAt: NOW.toISOString(),
    });
    ws = duplicateSetAsVersion(ws, "s1", { id: "s2", now: NOW, plan: "free" });
    expect(ws.sets[1].reviewedAt).toBeUndefined();
    expect(ws.sets[1].exportedAt).toBeUndefined();
  });

  it("drives the dashboard checklist", () => {
    const seed = createSeedWorkspace(NOW);
    const s: DjSet = {
      ...set,
      trackIds: seed.tracks.slice(0, 3).map((t) => t.id),
    };
    const steps = (d: WorkspaceData) => Object.fromEntries(prepChecklist(d).map((x) => [x.id, x.status]));
    expect(steps({ ...seed, sets: [s] })).toMatchObject({
      library: "done",
      set: "done",
    });
    expect(steps({ ...seed, sets: [s] }).review).not.toBe("done");
    expect(
      steps({
        ...seed,
        sets: [
          {
            ...s,
            reviewedAt: NOW.toISOString(),
            exportedAt: NOW.toISOString(),
          },
        ],
      }),
    ).toMatchObject({ review: "done", export: "done" });
    const unrated = {
      ...seed,
      tracks: seed.tracks.map((t, i) => (i === 0 ? { ...t, energyUnset: true } : t)),
    };
    expect(steps(unrated).library).not.toBe("done");
  });
});

describe("csv", () => {
  it("quotes and neutralises formulas", () => {
    expect(csvCell('He said "hi", ok')).toBe('"He said ""hi"", ok"');
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvCell("-1")).toBe("'-1");
    expect(csvCell(-1)).toBe("-1");
    expect(csvCell("line\nbreak")).toBe('"line\nbreak"');
    expect(csvCell(null)).toBe("");
    expect(
      toCsv([
        ["a", 1],
        ["b", 2],
      ]),
    ).toBe("a,1\r\nb,2\r\n");
  });

  it("exports a full prep sheet", () => {
    const csv = setToCsv(set, analyseSet(set, byId));
    expect(csv.startsWith("﻿#,Start,Title")).toBe(true);
    const lines = csv.slice(1).split("\r\n");
    expect(lines[1]).toBe("1,0:00,T a,A,122,122,Am,8A,4,6:00,Tech House,,,,,,");
    expect(lines[2]).toContain("Excellent,Adjacent key,0.8,No,1,");
    expect(lines[3]).toContain("Risky,Clashing keys");
    expect(csv).toContain('Set,"Test, ""quoted"" set"');
  });

  it("makes a safe file name", () => {
    expect(csvFileName({ ...set, name: "Friday: Warm-up / Peak!", version: 2 })).toBe(
      "friday-warm-up-peak-v2-prep-sheet.csv",
    );
  });
});
