import { describe, expect, it } from "vitest";
import { compatibleKeys, rateBpm, rateEnergy, rateKey, rateTransition, worstTier } from "./harmony";

describe("rateKey", () => {
  it.each([
    ["8A", "8A", "same", "excellent"],
    ["8A", "9A", "adjacent-up", "excellent"],
    ["8A", "7A", "adjacent-down", "excellent"],
    ["12B", "1B", "adjacent-up", "excellent"],
    ["1A", "12A", "adjacent-down", "excellent"],
    ["8A", "8B", "relative", "excellent"],
    ["8B", "8A", "relative", "excellent"],
    ["8A", "9B", "diagonal", "compatible"],
    ["8B", "7A", "diagonal", "compatible"],
    ["8A", "7B", "diagonal-other", "experimental"],
    ["8A", "10A", "boost-two", "experimental"],
    ["11B", "1B", "boost-two", "experimental"],
    ["8A", "6A", "drop-two", "experimental"],
    ["8A", "3A", "semitone-up", "experimental"],
    ["8A", "1A", "semitone-down", "experimental"],
    ["8A", "2A", "clash", "risk"],
    ["8A", "4B", "clash", "risk"],
  ] as const)("%s -> %s is %s (%s)", (a, b, rel, tier) => {
    const r = rateKey(a, b);
    expect(r.relation).toBe(rel);
    expect(r.tier).toBe(tier);
    expect(r.explanation.length).toBeGreaterThan(20);
  });

  it("returns unknown without a key", () => {
    expect(rateKey(null, "8A")).toMatchObject({ relation: "unknown", tier: null });
    expect(rateKey("8A", null).tier).toBeNull();
  });

  it("names relative major vs minor", () => {
    expect(rateKey("8A", "8B").name).toBe("Relative major");
    expect(rateKey("8B", "8A").name).toBe("Relative minor");
  });
});

describe("compatibleKeys", () => {
  it("lists the classic five, best first", () => {
    expect(compatibleKeys("8A").map((k) => k.key)).toEqual(["8A", "9A", "7A", "8B", "9B"]);
    expect(compatibleKeys("1B").map((k) => k.key)).toEqual(["1B", "2B", "12B", "1A", "12A"]);
    expect(compatibleKeys("8A").at(-1)?.tier).toBe("compatible");
  });
});

describe("rateBpm", () => {
  it.each([
    [124, 124, "excellent", 0],
    [124, 126, "excellent", 1.6],
    [124, 128, "compatible", 3.2],
    [124, 130, "experimental", 4.8],
    [124, 140, "risk", 12.9],
    [128, 122, "experimental", -4.7],
  ])("%d -> %d", (a, b, tier, p) => {
    const r = rateBpm(a, b);
    expect(r.tier).toBe(tier);
    expect(r.percent).toBe(p);
  });

  it("treats half and double time as a match", () => {
    expect(rateBpm(87, 174)).toMatchObject({ tier: "excellent", halfDouble: true, percent: 0 });
    expect(rateBpm(172, 86.5)).toMatchObject({ tier: "excellent", halfDouble: true });
  });
});

describe("rateEnergy", () => {
  it("rates changes and handles unrated", () => {
    expect(rateEnergy(5, 5).name).toBe("Energy holds");
    expect(rateEnergy(5, 7)).toMatchObject({ delta: 2, tier: "excellent" });
    expect(rateEnergy(5, 8)).toMatchObject({ delta: 3, tier: "experimental" });
    expect(rateEnergy(8, 4)).toMatchObject({ delta: -4, tier: "experimental" });
    expect(rateEnergy(null, 4)).toMatchObject({ delta: null, tier: null });
  });
});

describe("rateTransition", () => {
  const t = (bpm: number, key: string | null, energy: number, energyUnset = false) =>
    ({ bpm, camelotKey: key, energy, energyUnset }) as Parameters<typeof rateTransition>[0];

  it("takes the worst of key, BPM and energy", () => {
    expect(rateTransition(t(124, "8A", 5), t(125, "9A", 6)).tier).toBe("excellent");
    expect(rateTransition(t(124, "8A", 5), t(128, "9A", 6)).tier).toBe("compatible");
    expect(rateTransition(t(124, "8A", 5), t(125, "9A", 9)).tier).toBe("experimental");
    expect(rateTransition(t(124, "8A", 5), t(140, "8A", 5)).tier).toBe("risk");
    expect(rateTransition(t(124, "8A", 5), t(124, "2A", 5)).tier).toBe("risk");
  });

  it("has no overall tier without a key, but still rates tempo", () => {
    const r = rateTransition(t(124, null, 5), t(126, "8A", 5));
    expect(r.tier).toBeNull();
    expect(r.bpm.tier).toBe("excellent");
  });

  it("ignores unrated energy", () => {
    const r = rateTransition(t(124, "8A", 5, true), t(124, "8A", 9));
    expect(r.energy.delta).toBeNull();
    expect(r.tier).toBe("excellent");
  });

  it("builds a short summary", () => {
    expect(rateTransition(t(124, "8A", 5), t(126, "9A", 7)).summary).toBe("Adjacent key · +1.6% tempo · Energy +2");
    expect(rateTransition(t(124, "8A", 5), t(124, "8A", 5)).summary).toBe("Same key · Same tempo");
  });

  it("orders tiers", () => {
    expect(worstTier("excellent", "risk", "compatible")).toBe("risk");
  });
});
