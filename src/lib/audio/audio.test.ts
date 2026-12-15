import { describe, expect, it } from "vitest";
import { ANALYSIS_RATE, energiesFromFeatures, extractFeatures } from "./features";
import { candidatesFor, confirmByDuration, isAudioFileName, nameTokens } from "./match";
import { setEnergyMap } from "@/lib/domain/track-mutations";
import type { Track, WorkspaceData } from "@/lib/domain/schemas";

const SR = ANALYSIS_RATE;
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296 - 0.5;
  };
}

/** Synthetic track: a quiet pad, or a pad with kicks and hats at a given level. */
function synth(opts: { seconds?: number; bpm: number; drums: number; hats: number; pad: number; breakdown?: number }) {
  const n = (opts.seconds ?? 60) * SR;
  const x = new Float32Array(n);
  const r = rng(7);
  const beat = (60 / opts.bpm) * SR;
  for (let i = 0; i < n; i++) {
    const inBreak = opts.breakdown ? i > n * 0.4 && i < n * (0.4 + opts.breakdown) : false;
    let v = opts.pad * Math.sin((2 * Math.PI * 220 * i) / SR);
    if (!inBreak) {
      const t = i % beat;
      v += opts.drums * Math.exp(-t / (0.05 * SR)) * Math.sin((2 * Math.PI * 55 * t) / SR);
      const h = (i + beat / 2) % beat;
      v += opts.hats * Math.exp(-h / (0.01 * SR)) * r();
    } else v *= 0.5;
    x[i] = v;
  }
  return x;
}

describe("audio energy features", () => {
  it("returns null for silence and very short audio", () => {
    expect(extractFeatures(new Float32Array(SR * 10))).toBeNull();
    expect(extractFeatures(new Float32Array(500).fill(0.5))).toBeNull();
  });

  it("ranks a driving track above a deep one", () => {
    const deep = extractFeatures(synth({ bpm: 120, drums: 0.15, hats: 0.02, pad: 0.2, breakdown: 0.3 }))!;
    const mid = extractFeatures(synth({ bpm: 125, drums: 0.4, hats: 0.15, pad: 0.15, breakdown: 0.1 }))!;
    const peak = extractFeatures(synth({ bpm: 130, drums: 0.8, hats: 0.5, pad: 0.1 }))!;
    expect(peak.punch).toBeGreaterThan(deep.punch);
    expect(peak.loudness).toBeGreaterThan(deep.loudness);
    const e = energiesFromFeatures([
      { id: "deep", features: deep, bpm: 120 },
      { id: "mid", features: mid, bpm: 125 },
      { id: "peak", features: peak, bpm: 130 },
    ]);
    expect(e.get("deep")!).toBeLessThan(e.get("mid")!);
    expect(e.get("mid")!).toBeLessThan(e.get("peak")!);
    for (const v of e.values()) expect(v).toBeGreaterThanOrEqual(1);
    for (const v of e.values()) expect(v).toBeLessThanOrEqual(10);
  });

  it("keeps most of a library in the middle of the scale", () => {
    const items = Array.from({ length: 40 }, (_, i) => ({
      id: String(i),
      bpm: 124 + (i % 6),
      features: { v: 2, loudness: -10 + (i % 7) * 0.5, sustain: 0.5 + (i % 5) * 0.08, brightness: -30 + (i % 3) * 2, punch: 1 + (i % 4) * 0.3 },
    }));
    const values = [...energiesFromFeatures(items).values()];
    const middle = values.filter((v) => v >= 3 && v <= 8).length;
    expect(middle / values.length).toBeGreaterThan(0.8);
  });
});

const track = (id: string, artist: string, title: string, durationSec = 330): Track =>
  ({ id, artist, title, durationSec, bpm: 126, energy: 5, energyUnset: true }) as Track;

describe("matching files to tracks", () => {
  const lib = [
    track("a", "Late Hours", "Does Me Good (Original Mix)", 351),
    track("b", "", "Michael Test - Lets Get Up (Twin Edit)", 339),
    track("c", "josh test", "soul catcher", 340),
    track("d", "Locked", "Rumble", 300),
    track("e", "Cloud Nine", "Like What?", 364),
    track("f", "Cloud Nine", "Like That", 200),
    track("g", "Other", "Rumble", 410),
  ];
  const byId = new Map(lib.map((t) => [t.id, t]));
  const best = (name: string) => candidatesFor([name], lib)[0];

  it("recognises audio file names", () => {
    expect(isAudioFileName("x.MP3")).toBe(true);
    expect(isAudioFileName("cover.jpg")).toBe(false);
    expect(isAudioFileName("README")).toBe(false);
    expect(nameTokens("08-josh_baker-soul-35b8bb0f.mp3")).toEqual(["josh", "baker", "soul"]);
  });

  it("matches common Rekordbox file naming", () => {
    expect(best("Late Hours - Does Me Good (Original Mix).mp3")[0].trackId).toBe("a");
    expect(best("Music/Edits/Michael Test - Lets Get Up (Twin Edit).wav")[0].trackId).toBe("b");
    expect(best("08-josh_test-soul_catcher-35b8bb0f.mp3")[0].trackId).toBe("c");
    expect(best("03 - Rumble.flac")[0].trackId).toBeDefined();
    expect(best("Cloud Nine - Like What-.mp3")[0].trackId).toBe("e");
    expect(best("Totally Different Song.mp3")).toEqual([]);
  });

  it("uses the file length to settle close calls", () => {
    const c = best("03 - Rumble.flac");
    expect(c.map((x) => x.trackId).sort()).toEqual(["d", "g"]);
    expect(confirmByDuration(c, 409.2, byId)).toBe("g");
    expect(confirmByDuration(c, 301, byId)).toBe("d");
    expect(confirmByDuration(c, 500, byId)).toBeNull();
  });

  it("saves a different energy per track", () => {
    const data = { tracks: lib, sets: [] } as unknown as WorkspaceData;
    const out = setEnergyMap(data, new Map([["a", 8], ["c", 3]]));
    expect(out.tracks.find((t) => t.id === "a")).toMatchObject({ energy: 8, energyUnset: false });
    expect(out.tracks.find((t) => t.id === "b")).toMatchObject({ energy: 5, energyUnset: true });
    expect(() => setEnergyMap(data, new Map([["a", 11]]))).toThrow();
  });
});
