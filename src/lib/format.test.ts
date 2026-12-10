import { describe, expect, it } from "vitest";
import { formatBpm, formatDuration, formatLongDuration, formatRelative, pluralise } from "./format";

describe("format", () => {
  it("formats track durations", () => {
    expect(formatDuration(372)).toBe("6:12");
    expect(formatDuration(3725)).toBe("1:02:05");
    expect(formatDuration(-1)).toBe("--:--");
  });

  it("formats set lengths", () => {
    expect(formatLongDuration(5400)).toBe("1h 30m");
    expect(formatLongDuration(1500)).toBe("25m");
    expect(formatLongDuration(7200)).toBe("2h");
    expect(formatLongDuration(0)).toBe("0m");
  });

  it("formats BPM", () => {
    expect(formatBpm(124)).toBe("124");
    expect(formatBpm(123.96)).toBe("124");
    expect(formatBpm(122.5)).toBe("122.5");
  });

  it("formats relative times", () => {
    const now = new Date("2026-12-10T12:00:00Z");
    expect(formatRelative("2026-12-10T11:59:30Z", now)).toBe("just now");
    expect(formatRelative("2026-12-10T11:15:00Z", now)).toBe("45m ago");
    expect(formatRelative("2026-12-08T12:00:00Z", now)).toBe("2d ago");
  });

  it("pluralises", () => {
    expect(pluralise(1, "track")).toBe("1 track");
    expect(pluralise(1200, "track")).toBe("1,200 tracks");
  });
});
