import { describe, expect, it } from "vitest";
import { ALL_CAMELOT_KEYS, camelotToMusical, canonicalKeyName, parseCamelot, toCamelot } from "./camelot";

describe("toCamelot", () => {
  it.each([
    ["Am", "8A"],
    ["C", "8B"],
    ["F#m", "11A"],
    ["Gbm", "11A"],
    ["Db", "3B"],
    ["C#", "3B"],
    ["Abm", "1A"],
    ["G#m", "1A"],
    ["Ebm", "2A"],
    ["E", "12B"],
  ])("converts %s to %s", (input, expected) => {
    expect(toCamelot(input)).toBe(expected);
  });

  it("accepts long-form and unicode notation", () => {
    expect(toCamelot("A minor")).toBe("8A");
    expect(toCamelot("Bb major")).toBe("6B");
    expect(toCamelot("F♯m")).toBe("11A");
    expect(toCamelot("B♭ min")).toBe("3A");
  });

  it("passes through valid Camelot keys and normalises case", () => {
    expect(toCamelot("8a")).toBe("8A");
    expect(toCamelot(" 12B ")).toBe("12B");
  });

  it("returns null for missing or unrecognised keys rather than guessing", () => {
    expect(toCamelot("")).toBeNull();
    expect(toCamelot(null)).toBeNull();
    expect(toCamelot("H")).toBeNull();
    expect(toCamelot("13A")).toBeNull();
    expect(toCamelot("Am7")).toBeNull();
  });
});

describe("camelot table integrity", () => {
  it("covers all 24 keys exactly once", () => {
    expect(new Set(ALL_CAMELOT_KEYS).size).toBe(24);
  });

  it("round-trips every key", () => {
    for (const key of ALL_CAMELOT_KEYS) {
      expect(toCamelot(camelotToMusical(key))).toBe(key);
    }
  });

  it("canonicalises enharmonic spellings", () => {
    expect(canonicalKeyName("G#m")).toBe("Abm");
    expect(canonicalKeyName("A#")).toBe("Bb");
  });

  it("parseCamelot rejects junk", () => {
    expect(parseCamelot("0A")).toBeNull();
    expect(parseCamelot("8C")).toBeNull();
  });
});
