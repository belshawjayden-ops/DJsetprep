/**
 * Match audio files the DJ picks to library tracks. The library keeps only a
 * fingerprint of each Rekordbox file path, so we match on the file name against
 * artist and title, then confirm with the track length once the file is decoded.
 */
import type { Track } from "@/lib/domain/schemas";

export const AUDIO_EXTENSIONS = ["mp3", "wav", "flac", "aiff", "aif", "m4a", "aac", "ogg", "opus", "alac"];

export function isAudioFileName(name: string): boolean {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  return name.includes(".") && AUDIO_EXTENSIONS.includes(ext);
}

export function nameTokens(s: string): string[] {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\.[a-z0-9]{2,4}$/, "")
    .replace(/['’`]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 0 && !/^\d{1,3}$/.test(t) && !/^[0-9a-f]{8,}$/.test(t));
}

function dice(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const t of a) if (b.has(t)) inter++;
  return (2 * inter) / (a.size + b.size);
}

/** How well a file name covers a track's title (and artist when present). */
function nameScore(file: Set<string>, title: Set<string>, both: Set<string>): number {
  if (!title.size) return 0;
  let covered = 0;
  for (const t of title) if (file.has(t)) covered++;
  const titleCover = covered / title.size;
  if (titleCover < 0.6) return 0;
  return Math.max(dice(file, both), 0.85 * titleCover * Math.min(1, dice(file, title) + 0.3));
}

export interface FileCandidate {
  trackId: string;
  score: number;
}

export const MIN_NAME_SCORE = 0.55;

/** Best library candidates for each file name, highest first (at most 3). */
export function candidatesFor(fileNames: string[], tracks: Track[]): FileCandidate[][] {
  const prepared = tracks.map((t) => {
    const title = new Set(nameTokens(t.title));
    const both = new Set([...nameTokens(t.artist), ...title]);
    return { id: t.id, title, both };
  });
  const index = new Map<string, number[]>();
  prepared.forEach((p, i) => {
    for (const tok of p.title) {
      const list = index.get(tok);
      if (list) list.push(i);
      else index.set(tok, [i]);
    }
  });
  return fileNames.map((name) => {
    const base = name.split("/").pop() ?? name;
    const file = new Set(nameTokens(base));
    const seen = new Set<number>();
    for (const tok of file) for (const i of index.get(tok) ?? []) seen.add(i);
    const scored: FileCandidate[] = [];
    for (const i of seen) {
      const s = nameScore(file, prepared[i].title, prepared[i].both);
      if (s >= MIN_NAME_SCORE) scored.push({ trackId: prepared[i].id, score: s });
    }
    return scored.sort((a, b) => b.score - a.score).slice(0, 3);
  });
}

/** Seconds of difference allowed between the decoded file and the Rekordbox track length. */
export const DURATION_TOLERANCE = 3;

/** Pick the candidate whose length agrees with the decoded file, best name first. */
export function confirmByDuration(
  candidates: FileCandidate[],
  durationSec: number,
  tracksById: Map<string, Track>,
): string | null {
  for (const c of candidates) {
    const t = tracksById.get(c.trackId);
    if (t && Math.abs(t.durationSec - durationSec) <= DURATION_TOLERANCE) return c.trackId;
  }
  return null;
}
