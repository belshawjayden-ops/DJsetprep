import { z } from "zod";
import { FEATURE_VERSION, type AudioFeatures } from "./features";

/**
 * Measured features are kept in this browser only, keyed by track id, so
 * later runs rank new tracks against everything analysed before without
 * reading the files again. Only numbers are stored, never audio or paths.
 */
const KEY = "djsetprep:audio-features:v1";

const entry = z.object({
  v: z.number(),
  loudness: z.number(),
  sustain: z.number(),
  brightness: z.number(),
  punch: z.number(),
});
const schema = z.record(z.string(), entry);

export function readFeatureCache(): Map<string, AudioFeatures> {
  try {
    const raw = typeof localStorage === "undefined" ? null : localStorage.getItem(KEY);
    if (!raw) return new Map();
    const parsed = schema.safeParse(JSON.parse(raw));
    if (!parsed.success) return new Map();
    return new Map(Object.entries(parsed.data).filter(([, f]) => f.v === FEATURE_VERSION));
  } catch {
    return new Map();
  }
}

export function writeFeatureCache(cache: Map<string, AudioFeatures>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(cache)));
  } catch {
    // Storage full or blocked: the cache is only a speed-up, so carry on.
  }
}
