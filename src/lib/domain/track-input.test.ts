import { describe, expect, it } from "vitest";
import { emptyTrackForm, parseDurationText, parseTrackForm } from "./track-input";

const valid = { ...emptyTrackForm(), title: " Night Bus ", artist: "Marlow Vance", bpm: "124", duration: "6:30", key: "F#m", genre: "House", energy: "6", rating: "4" };

describe("parseDurationText", () => {
  it.each([["6:30", 390], ["1:02:05", 3725], ["390", 390], ["0:59", 59]])("%s -> %d", (i, o) => {
    expect(parseDurationText(i)).toBe(o);
  });
  it.each(["6:60", "abc", "6.30", ""])("rejects %s", (i) => expect(parseDurationText(i)).toBeNull());
});

describe("parseTrackForm", () => {
  it("accepts valid input and derives Camelot", () => {
    const r = parseTrackForm(valid);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value).toMatchObject({ title: "Night Bus", bpm: 124, musicalKey: "F#m", camelotKey: "11A", durationSec: 390, genre: "House", energy: 6, rating: 4 });
    }
  });

  it("accepts Camelot input and derives the musical key", () => {
    const r = parseTrackForm({ ...valid, key: "8a" });
    expect(r.ok && r.value.musicalKey).toBe("Am");
    expect(r.ok && r.value.camelotKey).toBe("8A");
  });

  it("allows a missing key and genre", () => {
    const r = parseTrackForm({ ...valid, key: "", genre: "" });
    expect(r.ok && r.value.camelotKey).toBeNull();
    expect(r.ok && r.value.genre).toBeNull();
  });

  it("accepts decimal BPM with a comma", () => {
    const r = parseTrackForm({ ...valid, bpm: "123,5" });
    expect(r.ok && r.value.bpm).toBe(123.5);
  });

  it("reports field errors instead of guessing", () => {
    const r = parseTrackForm({ ...valid, title: "", bpm: "fast", key: "H#", duration: "6.30", energy: "11" });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(Object.keys(r.errors).sort()).toEqual(["bpm", "duration", "energy", "key", "title"]);
    }
  });

  it("rejects out-of-range BPM", () => {
    const r = parseTrackForm({ ...valid, bpm: "300" });
    expect(!r.ok && r.errors.bpm).toMatch(/between 40 and 250/);
  });
});
