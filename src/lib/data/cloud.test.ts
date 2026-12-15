import { describe, expect, it } from "vitest";
import { createSeedWorkspace } from "./repository";
import {
  diffWorkspace,
  friendlyDbError,
  isEmptyDiff,
  rowToSet,
  rowToTrack,
  setToRow,
  trackToRow,
} from "./cloud-mapping";
import { localItemsWorthCopying, mergeIntoAccount } from "./merge-local";
import { djSetSchema, trackSchema, type DjSet, type WorkspaceData } from "@/lib/domain/schemas";
import { isLocationKey, locationKey } from "@/lib/rekordbox/location";
import { safeNext } from "@/lib/auth/redirect";
import { friendlyAuthError, signupSchema, newPasswordSchema } from "@/lib/auth/schemas";
import { setEnergyForTracks } from "@/lib/domain/track-mutations";

const NOW = new Date("2026-12-15T12:00:00Z");
const seed = createSeedWorkspace(NOW);
const set: DjSet = {
  id: "s1",
  name: "Friday",
  targetDurationMin: 60,
  startBpm: 122,
  endBpm: 126.5,
  trackIds: seed.tracks.slice(0, 3).map((t) => t.id),
  version: 2,
  versionOf: "s0",
  notes: "Warm",
  transitionOverrides: { "a>b": { tier: "risk", note: "Cut" } },
  reviewedAt: NOW.toISOString(),
  createdAt: NOW.toISOString(),
  updatedAt: NOW.toISOString(),
};

describe("row mapping", () => {
  it("round-trips tracks and sets, including numeric strings from Postgres", () => {
    const t = {
      ...seed.tracks[0],
      rekordboxId: "42",
      location: "file://localhost/C:/Users/Jo/Music/a.mp3",
      energyUnset: true,
    };
    const row = trackToRow(t);
    expect(row.location && isLocationKey(row.location)).toBe(true);
    const back = trackSchema.parse(
      rowToTrack({ ...row, bpm: String(row.bpm) as unknown as number, date_added: "2026-12-15 12:00:00+00" }),
    );
    expect({ ...back, location: undefined }).toEqual({ ...t, location: undefined, dateAdded: NOW.toISOString() });
    const s = djSetSchema.parse(rowToSet(setToRow(set)));
    expect(s).toEqual(set);
    const bare = djSetSchema.parse(
      rowToSet({
        ...setToRow({
          ...set,
          notes: undefined,
          transitionOverrides: undefined,
          versionOf: undefined,
          reviewedAt: undefined,
        }),
      }),
    );
    expect(bare.notes).toBeUndefined();
    expect(bare.transitionOverrides).toBeUndefined();
  });
});

describe("diffWorkspace", () => {
  it("writes only what changed", () => {
    const prev: WorkspaceData = { ...seed, sets: [set] };
    expect(isEmptyDiff(diffWorkspace(prev, prev))).toBe(true);
    const ids = [seed.tracks[1].id, seed.tracks[2].id];
    const next = setEnergyForTracks(prev, ids, 9);
    const d = diffWorkspace(prev, next);
    expect(d.upsertTracks.map((r) => r.id).sort()).toEqual([...ids].sort());
    expect(d.upsertSets).toEqual([]);
    const removed = { ...next, tracks: next.tracks.slice(1), sets: [] };
    const d2 = diffWorkspace(next, removed);
    expect(d2.deleteTrackIds).toEqual([next.tracks[0].id]);
    expect(d2.deleteSetIds).toEqual(["s1"]);
    expect(d2.upsertTracks).toEqual([]);
  });

  it("treats an equal copy as unchanged", () => {
    const copy = JSON.parse(JSON.stringify(seed)) as WorkspaceData;
    expect(isEmptyDiff(diffWorkspace(seed, copy))).toBe(true);
  });
});

describe("friendly errors", () => {
  it("explains limits and sessions", () => {
    expect(friendlyDbError({ message: "plan_limit_tracks: the Free plan allows 500 tracks" })).toMatch(/500 tracks/);
    expect(friendlyDbError({ message: "plan_limit_sets: x" })).toMatch(/3 saved sets/);
    expect(friendlyDbError({ code: "42501", message: "new row violates row-level security" })).toMatch(/Log in again/);
    expect(friendlyAuthError({ code: "invalid_credentials" })).toBe("Email or password is not right.");
    expect(friendlyAuthError({ status: 429, message: "email rate limit exceeded" })).toMatch(/Too many/);
  });
});

describe("copying browser data into an account", () => {
  const local: WorkspaceData = {
    ...seed,
    tracks: [...seed.tracks, { ...seed.tracks[0], id: "mine", source: "rekordbox" }],
    sets: [{ ...set, trackIds: [seed.tracks[0].id, "mine"] }],
  };
  const empty: WorkspaceData = { schemaVersion: 1, tracks: [], sets: [] };

  it("skips unused sample tracks and anything already in the account", () => {
    const c = localItemsWorthCopying(local, empty);
    expect(c.tracks.map((t) => t.id)).toEqual([seed.tracks[0].id, "mine"]);
    expect(c.sets).toHaveLength(1);
    const again = localItemsWorthCopying(local, { ...empty, tracks: c.tracks, sets: c.sets });
    expect(again.tracks.length + again.sets.length).toBe(0);
    expect(localItemsWorthCopying(seed, empty).tracks).toEqual([]);
  });

  it("respects plan limits", () => {
    const full: WorkspaceData = {
      ...empty,
      sets: [
        { ...set, id: "w" },
        { ...set, id: "x" },
        { ...set, id: "y" },
      ],
    };
    const r = mergeIntoAccount(full, localItemsWorthCopying(local, full), "free");
    expect(r.ok).toBe(false);
    expect(mergeIntoAccount(full, localItemsWorthCopying(local, full), "pro").ok).toBe(true);
    const ok = mergeIntoAccount(empty, localItemsWorthCopying(local, empty), "free");
    expect(ok.ok && ok.data.tracks.length).toBe(2);
  });
});

describe("location fingerprint", () => {
  it("is stable, short and does not reveal the path", () => {
    const p = "file://localhost/C:/Users/Jayden/Music/Track.mp3";
    const k = locationKey(p);
    expect(k).toBe(locationKey(p));
    expect(locationKey(k)).toBe(k);
    expect(k).not.toContain("Jayden");
    expect(k.length).toBeLessThanOrEqual(64);
    expect(locationKey(p + "x")).not.toBe(k);
  });
});

describe("auth helpers", () => {
  it("only allows same-site redirects", () => {
    expect(safeNext("/sets/abc?x=1")).toBe("/sets/abc?x=1");
    expect(safeNext("https://evil.example")).toBe("/dashboard");
    expect(safeNext("//evil.example")).toBe("/dashboard");
    expect(safeNext("/\\evil.example")).toBe("/dashboard");
    expect(safeNext(null)).toBe("/dashboard");
  });

  it("validates sign-up and new passwords", () => {
    expect(signupSchema.safeParse({ email: " DJ@Example.com ", password: "12345678", consent: true }).data?.email).toBe(
      "dj@example.com",
    );
    expect(signupSchema.safeParse({ email: "dj@example.com", password: "short", consent: true }).success).toBe(false);
    expect(signupSchema.safeParse({ email: "dj@example.com", password: "12345678", consent: false }).success).toBe(
      false,
    );
    expect(newPasswordSchema.safeParse({ password: "12345678", confirm: "12345679" }).success).toBe(false);
  });
});
