/**
 * Development sample library.
 *
 * All titles and artists are fictional, so no metadata is being invented
 * about real releases. Every track is flagged `source: "sample"` and the UI
 * labels it as sample data. Users can clear it once they import their own.
 */
import type { Track } from "@/lib/domain/schemas";
import { toCamelot } from "@/lib/music/camelot";

type Seed = [
  title: string,
  artist: string,
  bpm: number,
  key: string,
  duration: string,
  genre: string,
  energy: number,
  rating: number,
];

const SEEDS: Seed[] = [
  ["Low Light Theory", "Marlow Vance", 122, "Am", "6:48", "Deep House", 4, 4],
  ["Sodium Hours", "Kessa", 122, "Em", "7:12", "Deep House", 4, 3],
  ["Pressure Cooker Dub", "Tomas Reyne", 123, "C", "6:20", "House", 5, 4],
  ["Hallway Conversations", "Juno Ashby", 124, "Dm", "6:55", "House", 5, 5],
  ["Back Room Ritual", "Ode Collective", 124, "F", "7:01", "Minimal", 5, 3],
  ["Groove Mechanic", "Sable & Finch", 125, "Gm", "6:12", "Tech House", 6, 4],
  ["Cut The Lights", "Danny Holloway", 126, "Bb", "5:58", "Tech House", 7, 5],
  ["Rubber Floor", "Priya Lake", 126, "Cm", "6:30", "Tech House", 7, 4],
  ["Two Step Tuesday", "Nell Okafor", 132, "Fm", "5:34", "UK Garage", 6, 4],
  ["Southbank Shuffle", "Ricky Moran", 131, "Ab", "5:22", "UK Garage", 6, 3],
  ["Signal Lost", "Vektor Haus", 128, "Fm", "7:20", "Techno", 7, 4],
  ["Cold Ironworks", "Hertz Atelier", 130, "Cm", "6:44", "Techno", 8, 5],
  ["Subterranean Mile", "Ana Kovac", 130, "Gm", "7:05", "Techno", 8, 4],
  ["Hydraulic", "Vektor Haus", 132, "Dm", "6:38", "Techno", 9, 5],
  ["Peak Time Protocol", "Lise Moreau", 133, "Am", "6:50", "Techno", 9, 4],
  ["Static Bloom", "Kessa", 124, "Bm", "6:26", "Minimal", 5, 4],
  ["Paper Thin Walls", "Ode Collective", 123, "F#m", "7:40", "Minimal", 4, 3],
  ["Warehouse Prayer", "Juno Ashby", 127, "Em", "6:08", "Tech House", 7, 4],
  ["Night Bus Home", "Marlow Vance", 120, "G", "6:58", "Deep House", 3, 4],
  ["Afterglow Edit", "Tomas Reyne", 118, "D", "7:15", "Deep House", 3, 5],
  ["Bassline Theory", "Nell Okafor", 134, "Bbm", "5:46", "UK Garage", 7, 4],
  ["Concrete Garden", "Hertz Atelier", 129, "Ebm", "6:52", "Techno", 8, 3],
  ["Ultraviolet Hours", "Priya Lake", 128, "A", "6:16", "House", 6, 4],
  ["Final Approach", "Lise Moreau", 126, "E", "7:30", "Techno", 6, 5],
];

function parseMmSs(value: string): number {
  const [m, s] = value.split(":").map(Number);
  return m * 60 + s;
}

/**
 * Build the sample library. `now` is injectable so dates are deterministic
 * in tests; tracks are spread over the last few weeks so "recently added"
 * views are meaningful.
 */
export function buildSampleTracks(now: Date = new Date()): Track[] {
  return SEEDS.map(([title, artist, bpm, key, duration, genre, energy, rating], i) => {
    const added = new Date(now.getTime() - i * 19 * 60 * 60 * 1000);
    return {
      id: `sample-${String(i + 1).padStart(2, "0")}`,
      title,
      artist,
      bpm,
      musicalKey: key,
      camelotKey: toCamelot(key),
      durationSec: parseMmSs(duration),
      genre,
      energy,
      rating,
      dateAdded: added.toISOString(),
      source: "sample" as const,
    };
  });
}
