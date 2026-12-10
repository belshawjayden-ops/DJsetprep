/**
 * Fictional example set used ONLY for the marketing preview.
 * Labels follow Camelot rules (same key, +/-1, relative, +2 boost) and are
 * shown as an illustration, not as analysis of real audio.
 */
import type { CamelotKey } from "@/lib/music/camelot";

export type PreviewLabel = "Excellent" | "Compatible" | "Experimental";

export interface PreviewTrack {
  title: string;
  artist: string;
  bpm: number;
  camelot: CamelotKey;
  energy: number;
  duration: string;
  /** Label for the transition INTO this track */
  into?: { label: PreviewLabel; note: string };
}

export const PREVIEW_SET = {
  name: "Friday warm-up into peak",
  target: "1:30:00",
  planned: "1:27:42",
  bpmRange: "122 → 128",
  trackCount: 12,
};

export const PREVIEW_TRACKS: PreviewTrack[] = [
  { title: "Midnight Ferry", artist: "Arlo Kade", bpm: 122, camelot: "8A", energy: 4, duration: "7:04" },
  {
    title: "Glasshouse", artist: "Wren Taylor", bpm: 123, camelot: "9A", energy: 4, duration: "6:41",
    into: { label: "Compatible", note: "Adjacent key, +1 BPM" },
  },
  {
    title: "Lowercase", artist: "Mika Osei", bpm: 124, camelot: "9A", energy: 5, duration: "6:58",
    into: { label: "Excellent", note: "Same key, +1 BPM" },
  },
  {
    title: "Tidal Logic", artist: "Arlo Kade", bpm: 125, camelot: "9B", energy: 6, duration: "7:12",
    into: { label: "Compatible", note: "Relative major, lift in mood" },
  },
  {
    title: "Northern Line", artist: "Dex Halden", bpm: 126, camelot: "11B", energy: 8, duration: "6:20",
    into: { label: "Experimental", note: "+2 energy boost, energy jumps 6 → 8" },
  },
  {
    title: "Iron Choir", artist: "Sena Vale", bpm: 128, camelot: "11A", energy: 9, duration: "6:47",
    into: { label: "Compatible", note: "Relative minor, +2 BPM" },
  },
];

/** Energy across all 12 planned tracks (6 shown in the list). */
export const PREVIEW_ENERGY = [4, 4, 5, 6, 8, 9, 7, 8, 9, 8, 6, 5].map((energy, i) => ({
  pos: i + 1,
  energy,
}));
