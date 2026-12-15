import { describe, expect, it } from "vitest";
import { decodeEntities, parseAttributes } from "./xml";
import { parseRekordboxXml, type RekordboxLibrary } from "./parse";
import { buildImportPlan, energyFromComments } from "./plan";
import { FIXTURE_XML } from "./__fixtures__/library";
import { trackSchema } from "@/lib/domain/schemas";
import { createSeedWorkspace } from "@/lib/data/repository";
import { importTracks, LibraryLimitError } from "@/lib/domain/track-mutations";

function lib(): RekordboxLibrary {
  const r = parseRekordboxXml(FIXTURE_XML);
  if (!r.ok) throw new Error(r.error);
  return r.library;
}
const byTitle = (plan: ReturnType<typeof buildImportPlan>, raw: string) =>
  plan.candidates.find((c) => c.raw.name === raw)!;

describe("xml helpers", () => {
  it("decodes named and numeric entities", () => {
    expect(decodeEntities("A &amp; B &lt;3 &#8217; &#x2019; &quot;x&quot; &unknown;")).toBe("A & B <3 ’ ’ \"x\" &unknown;");
  });
  it("parses attributes with quotes and > inside values", () => {
    expect(parseAttributes(` Name="Raw > Angle" Artist='O&apos;Neil'`)).toEqual({ Name: "Raw > Angle", Artist: "O'Neil" });
  });
});

describe("parseRekordboxXml", () => {
  it("reads product, collection and every track", () => {
    const l = lib();
    expect(l.product).toEqual({ name: "rekordbox", version: "7.2.18" });
    expect(l.declaredEntries).toBe(11);
    expect(l.tracks).toHaveLength(11);
    const t1 = l.tracks[0];
    expect(t1).toMatchObject({ trackId: "1", name: "Night Shift", artist: "Kessa & Finch", averageBpm: 126, totalTime: 372, tonality: "8A", rating: 204 });
    expect(l.tracks.find((t) => t.trackId === "8")?.name).toBe("Raw > Angle");
    expect(l.tracks.find((t) => t.trackId === "9")?.name).toBe("R U Sleepin’");
  });

  it("reads playlists by TrackID and by Location, with folder paths", () => {
    const l = lib();
    const warm = l.playlists.find((p) => p.name === "Warm Up")!;
    expect(warm.trackIds).toEqual(["2", "1", "999"]);
    const peak = l.playlists.find((p) => p.name === "Peak")!;
    expect(peak.path).toEqual(["Club"]);
    expect(peak.trackIds).toEqual(["8", "7"]);
    expect(l.playlists.find((p) => p.name === "Empty")?.trackIds).toEqual([]);
  });

  it("rejects files that are not Rekordbox exports", () => {
    expect(parseRekordboxXml("")).toMatchObject({ ok: false });
    expect(parseRekordboxXml("<html><body>hi</body></html>")).toMatchObject({ ok: false, error: expect.stringMatching(/Rekordbox XML/) });
    expect(parseRekordboxXml('<?xml version="1.0"?><DJ_PLAYLISTS><PLAYLISTS/></DJ_PLAYLISTS>')).toMatchObject({ ok: false, error: expect.stringMatching(/COLLECTION/) });
    expect(parseRekordboxXml('<DJ_PLAYLISTS><COLLECTION Entries="0"></COLLECTION></DJ_PLAYLISTS>')).toMatchObject({ ok: false, error: expect.stringMatching(/No tracks/) });
  });
});

describe("buildImportPlan", () => {
  it("classifies every row with a reason", () => {
    const plan = buildImportPlan(lib(), []);
    expect(plan.counts).toEqual({ new: 7, "possible-duplicate": 0, duplicate: 1, short: 1, invalid: 2 });
    expect(byTitle(plan, "NOISE")).toMatchObject({ status: "invalid", reason: expect.stringMatching(/No BPM/) });
    expect(byTitle(plan, "Too Fast")).toMatchObject({ status: "invalid" });
    expect(byTitle(plan, "Kick Loop 01")).toMatchObject({ status: "short" });
    expect(plan.candidates.filter((c) => c.raw.name === "Night Shift").map((c) => c.status)).toEqual(["new", "duplicate"]);
    expect(plan.toImport).toHaveLength(7);
  });

  it("maps metadata faithfully and flags interpretations", () => {
    const plan = buildImportPlan(lib(), []);
    const ns = byTitle(plan, "Night Shift").track!;
    expect(ns).toMatchObject({ bpm: 126, camelotKey: "8A", musicalKey: "Am", rating: 4, energy: 5, energyUnset: true, rekordboxId: "1" });

    const low = byTitle(plan, "Marlow Vance - Low Light");
    expect(low.track).toMatchObject({ title: "Low Light", artist: "Marlow Vance", bpm: 122.5, camelotKey: "11A", genre: null, energy: 7, energyUnset: false, rating: 5 });
    expect(low.warnings).toEqual(expect.arrayContaining(["Artist taken from the title", expect.stringMatching(/web address/)]));

    const untitled = byTitle(plan, "Untitled Groove");
    expect(untitled.track).toMatchObject({ artist: "Unknown artist", camelotKey: null });
    expect(untitled.warnings).toEqual(expect.arrayContaining(["No artist in Rekordbox", "No key in Rekordbox"]));

    expect(byTitle(plan, "Raw > Angle").warnings).toContain('Key "H" not recognised');
    expect(byTitle(plan, "A > B (Dub)").track?.camelotKey).toBe("12A");
  });

  it("produces tracks that pass the schema", () => {
    for (const c of buildImportPlan(lib(), []).toImport) {
      expect(trackSchema.safeParse({ id: "x", ...c.track, dateAdded: new Date().toISOString(), source: "rekordbox" }).success).toBe(true);
    }
  });

  it("honours include options", () => {
    const plan = buildImportPlan(lib(), [], { includeShort: true, includePossibleDuplicates: false });
    expect(plan.toImport).toHaveLength(8);
  });

  it("detects re-imports exactly and same-title tracks as possible duplicates", () => {
    const l = lib();
    const first = buildImportPlan(l, []);
    const base = createSeedWorkspace(new Date("2026-12-10T12:00:00Z"));
    let n = 0;
    const after = importTracks(base, first.toImport.map((c) => c.track!), { now: new Date(), plan: "free", makeId: () => `i${n++}` });
    const second = buildImportPlan(l, after.tracks);
    expect(second.toImport).toHaveLength(0);
    expect(second.counts.duplicate).toBe(8);

    // Same title/artist but different Rekordbox id and file => possible duplicate
    const manual = { ...after.tracks.find((t) => t.title === "Mystery")!, rekordboxId: undefined, location: undefined };
    const third = buildImportPlan(l, [manual]);
    expect(byTitle(third, "Mystery").status).toBe("possible-duplicate");
    expect(buildImportPlan(l, [manual], { includeShort: false, includePossibleDuplicates: true }).toImport.some((c) => c.raw.name === "Mystery")).toBe(true);
  });

  it("scopes to a playlist and ignores missing ids", () => {
    const l = lib();
    const warm = l.playlists.find((p) => p.name === "Warm Up")!;
    const plan = buildImportPlan(l, [], undefined, warm.trackIds);
    expect(plan.candidates.map((c) => c.raw.trackId)).toEqual(["2", "1"]);
  });

  it("enforces the free plan library limit on import", () => {
    const base = createSeedWorkspace(new Date());
    const items = Array.from({ length: 1000 }, () => buildImportPlan(lib(), []).toImport[0].track!);
    expect(() => importTracks(base, items, { now: new Date(), plan: "free", makeId: () => "x" })).toThrow(LibraryLimitError);
  });
});

describe("energyFromComments", () => {
  it.each([["8A - Energy 7", 7], ["Energy: 10", 10], ["energy-3", 3], ["High energy banger", null], ["Energy 11", null], ["", null], ["8A - 7", 7], ["12B - 10 ", 10], ["8A - 128", null], ["8A - 7.5", null], ["Track 8A - 7", null]])("%s", (c, e) => {
    expect(energyFromComments(c)).toBe(e);
  });
});
