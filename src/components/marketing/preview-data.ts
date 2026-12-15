/**
 * Fictional example set used ONLY for the marketing preview. Transition
 * labels are produced by the same engine the app uses (rateTransition), so
 * the landing page cannot promise something the product does not do.
 */
import type { CamelotKey } from "@/lib/music/camelot";
import { rateTransition, TIER_LABEL, type Tier, type TransitionReport } from "@/lib/music/harmony";

export type PreviewLabel = (typeof TIER_LABEL)[Tier];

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

const RAW: Omit<PreviewTrack, "into">[] = [
  { title: "Midnight Ferry", artist: "Arlo Kade", bpm: 122, camelot: "8A", energy: 4, duration: "7:04" },
  {
    title: "Glasshouse", artist: "Wren Taylor", bpm: 123, camelot: "9B", energy: 4, duration: "6:41" },
  {
    title: "Lowercase", artist: "Mika Osei", bpm: 124, camelot: "9A", energy: 5, duration: "6:58" },
  {
    title: "Tidal Logic", artist: "Arlo Kade", bpm: 125, camelot: "9B", energy: 6, duration: "7:12" },
  {
    title: "Northern Line", artist: "Dex Halden", bpm: 126, camelot: "11B", energy: 8, duration: "6:20" },
  {
    title: "Iron Choir", artist: "Sena Vale", bpm: 128, camelot: "11A", energy: 9, duration: "6:47" },
];

const reports: Array<TransitionReport | null> = RAW.map((t, i) =>
  i === 0 ? null : rateTransition({ ...RAW[i - 1], camelotKey: RAW[i - 1].camelot }, { ...t, camelotKey: t.camelot }),
);

export const PREVIEW_TRACKS: PreviewTrack[] = RAW.map((t, i) => {
  const r = reports[i];
  return r?.tier ? { ...t, into: { label: TIER_LABEL[r.tier], note: r.summary } } : t;
});

/** The boost into Northern Line, shown on its own in the features section. */
export const PREVIEW_FEATURE = { from: RAW[3], to: RAW[4], report: reports[4]! };

/** Energy across all 12 planned tracks (6 shown in the list). */
export const PREVIEW_ENERGY = [4, 4, 5, 6, 8, 9, 7, 8, 9, 8, 6, 5].map((energy, i) => ({
  pos: i + 1,
  energy,
}));
