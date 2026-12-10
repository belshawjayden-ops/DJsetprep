import { describe, expect, it } from "vitest";
import { buildSampleTracks } from "@/lib/data/sample-tracks";
import { createSeedWorkspace } from "@/lib/data/repository";
import { workspaceSchema } from "./schemas";
import { bpmHistogram, prepChecklist, recentTracks, summariseLibrary } from "./selectors";

const NOW = new Date("2026-12-10T12:00:00Z");

describe("sample data", () => {
  it("is valid against the workspace schema", () => {
    expect(workspaceSchema.safeParse(createSeedWorkspace(NOW)).success).toBe(true);
  });

  it("derives a Camelot key for every sample track", () => {
    expect(buildSampleTracks(NOW).every((t) => t.camelotKey !== null)).toBe(true);
  });
});

describe("summariseLibrary", () => {
  it("handles an empty library", () => {
    const s = summariseLibrary([]);
    expect(s.trackCount).toBe(0);
    expect(s.bpmMin).toBeNull();
    expect(s.averageEnergy).toBeNull();
  });

  it("summarises real values", () => {
    const tracks = buildSampleTracks(NOW);
    const s = summariseLibrary(tracks);
    expect(s.trackCount).toBe(tracks.length);
    expect(s.sampleCount).toBe(tracks.length);
    expect(s.bpmMin).toBe(Math.min(...tracks.map((t) => t.bpm)));
    expect(s.bpmMax).toBe(Math.max(...tracks.map((t) => t.bpm)));
    expect(s.genres.reduce((n, g) => n + g.count, 0)).toBe(tracks.length);
  });
});

describe("bpmHistogram", () => {
  it("counts every track exactly once", () => {
    const tracks = buildSampleTracks(NOW);
    const buckets = bpmHistogram(tracks, 2);
    expect(buckets.reduce((n, b) => n + b.count, 0)).toBe(tracks.length);
  });
});

describe("recentTracks", () => {
  it("orders newest first", () => {
    const r = recentTracks(buildSampleTracks(NOW), 3);
    expect(r[0].dateAdded >= r[1].dateAdded).toBe(true);
    expect(r).toHaveLength(3);
  });
});

describe("prepChecklist", () => {
  it("marks import as next when only sample tracks exist and never marks review/export done", () => {
    const steps = prepChecklist(createSeedWorkspace(NOW));
    expect(steps[0]).toMatchObject({ id: "import", status: "next" });
    expect(steps.find((s) => s.id === "review")?.status).not.toBe("done");
    expect(steps.find((s) => s.id === "export")?.status).not.toBe("done");
    expect(steps.filter((s) => s.status === "next")).toHaveLength(1);
  });
});
