/**
 * Validation for manually entered / edited track metadata.
 * Takes raw form strings, returns either a clean value or per-field errors.
 */
import { z } from "zod";
import { canonicalKeyName, toCamelot, type CamelotKey } from "@/lib/music/camelot";

export interface TrackFormValues {
  title: string;
  artist: string;
  bpm: string;
  key: string;
  duration: string;
  genre: string;
  energy: string;
  rating: string;
}

export type TrackFormField = keyof TrackFormValues;

export interface TrackInput {
  title: string;
  artist: string;
  bpm: number;
  musicalKey: string | null;
  camelotKey: CamelotKey | null;
  durationSec: number;
  genre: string | null;
  energy: number;
  rating: number;
}

export type TrackInputResult =
  | { ok: true; value: TrackInput }
  | { ok: false; errors: Partial<Record<TrackFormField, string>> };

/** "6:12" -> 372, "1:02:05" -> 3725, "372" -> 372 (seconds). Null if invalid. */
export function parseDurationText(text: string): number | null {
  const s = text.trim();
  if (/^\d+$/.test(s)) return Number(s);
  const m = /^(?:(\d+):)?(\d{1,2}):(\d{2})$/.exec(s);
  if (!m) return null;
  const [, h, min, sec] = m;
  if (Number(sec) > 59 || (h !== undefined && Number(min) > 59)) return null;
  return Number(h ?? 0) * 3600 + Number(min) * 60 + Number(sec);
}

const formSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200, "Title is too long"),
  artist: z.string().trim().min(1, "Artist is required").max(200, "Artist is too long"),
  bpm: z
    .string()
    .trim()
    .min(1, "BPM is required")
    .transform((v) => Number(v.replace(",", ".")))
    .pipe(
      z
        .number({ error: "BPM must be a number" })
        .min(40, "BPM must be between 40 and 250")
        .max(250, "BPM must be between 40 and 250"),
    ),
  key: z.string().trim().max(12, "Key is too long"),
  duration: z
    .string()
    .trim()
    .min(1, "Duration is required")
    .transform((v, ctx) => {
      const secs = parseDurationText(v);
      if (secs === null) {
        ctx.addIssue({ code: "custom", message: "Use m:ss, e.g. 6:30" });
        return z.NEVER;
      }
      return secs;
    })
    .pipe(
      z
        .number()
        .min(1, "Duration must be more than 0")
        .max(3 * 3600, "Duration must be under 3 hours"),
    ),
  genre: z.string().trim().max(60, "Genre is too long"),
  energy: z.coerce
    .number({ error: "Choose an energy level" })
    .int()
    .min(1, "Energy must be 1 to 10")
    .max(10, "Energy must be 1 to 10"),
  rating: z.coerce.number().int().min(0, "Rating must be 0 to 5").max(5, "Rating must be 0 to 5"),
});

export function parseTrackForm(values: TrackFormValues): TrackInputResult {
  const parsed = formSchema.safeParse(values);
  const errors: Partial<Record<TrackFormField, string>> = {};

  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as TrackFormField;
      if (field && !errors[field]) errors[field] = issue.message;
    }
  }

  // Key is optional, but if given it must be recognisable. Never guess.
  let musicalKey: string | null = null;
  let camelotKey: CamelotKey | null = null;
  const keyText = values.key.trim();
  if (keyText) {
    camelotKey = toCamelot(keyText);
    if (!camelotKey) {
      errors.key ??= "Unrecognised key. Try Am, F#m, Db or 8A";
    } else {
      // Store the canonical musical name (derived if the user typed Camelot).
      musicalKey = canonicalKeyName(camelotKey);
    }
  }

  if (!parsed.success || Object.keys(errors).length > 0) return { ok: false, errors };

  const d = parsed.data;
  return {
    ok: true,
    value: {
      title: d.title,
      artist: d.artist,
      bpm: Math.round(d.bpm * 100) / 100,
      musicalKey,
      camelotKey,
      durationSec: Math.round(d.duration),
      genre: d.genre ? d.genre : null,
      energy: d.energy,
      rating: d.rating,
    },
  };
}

export function emptyTrackForm(): TrackFormValues {
  return { title: "", artist: "", bpm: "", key: "", duration: "", genre: "", energy: "5", rating: "0" };
}
