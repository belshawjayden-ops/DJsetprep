/**
 * Energy estimate from the audio itself. Runs in the browser on decoded
 * samples; nothing is uploaded. The measures are deliberately simple and
 * explainable: how loud the main part is, how much of the track stays at
 * full level, how bright it is, and how hard and busy the drums hit.
 * The result is an estimate ranked against the user's other analysed tracks,
 * not an absolute or industry-standard energy value.
 */

export const ANALYSIS_RATE = 11025;
export const FEATURE_VERSION = 2;

export interface AudioFeatures {
  v: number;
  /** dBFS of the loud part (90th percentile frame level). */
  loudness: number;
  /** Share of the main section that stays within 6 dB of the loud part (0 to 1). */
  sustain: number;
  /** Level of the high end in dBFS (higher = brighter, busier top end). */
  brightness: number;
  /** Average rise in high-frequency level per short frame, in dB (drum attack and density). */
  punch: number;
}

const FRAME = 1024;
const SUB = 256;

function percentile(sorted: number[], p: number): number {
  if (!sorted.length) return 0;
  const i = Math.min(sorted.length - 1, Math.max(0, Math.round(p * (sorted.length - 1))));
  return sorted[i];
}

/** Features of a mono signal. Ignores the first and last 10%, where DJ intros and outros sit. */
export function extractFeatures(x: Float32Array, sampleRate: number = ANALYSIS_RATE): AudioFeatures | null {
  const scale = sampleRate / ANALYSIS_RATE;
  const frame = Math.max(64, Math.round(FRAME * scale));
  const sub = Math.max(16, Math.round(SUB * scale));
  const start = Math.floor(x.length * 0.1);
  const end = Math.floor(x.length * 0.9);
  if (end - start < frame * 20) return null; // under about 2 seconds of usable audio

  const rms: number[] = [];
  const hrms: number[] = [];
  for (let f = start; f + frame <= end; f += frame) {
    let s = 0;
    let h = 0;
    for (let i = f; i < f + frame; i++) {
      const v = x[i];
      const d = v - x[i - 1];
      s += v * v;
      h += d * d;
    }
    rms.push(Math.sqrt(s / frame));
    hrms.push(Math.sqrt(h / frame));
  }
  // Loudness and sustain use ~0.75 s windows, so single drum hits do not count as drops.
  const win: number[] = [];
  const hwin: number[] = [];
  const W = 8;
  for (let i = 0; i + W <= rms.length; i += W) {
    let s = 0;
    let h = 0;
    for (let j = i; j < i + W; j++) {
      s += rms[j] * rms[j];
      h += hrms[j] * hrms[j];
    }
    win.push(Math.sqrt(s / W));
    hwin.push(Math.sqrt(h / W));
  }
  const sorted = [...win].sort((a, b) => a - b);
  const loud = percentile(sorted, 0.9);
  if (loud < 1e-4) return null; // silence
  const loudness = 20 * Math.log10(loud);
  const sustain = win.filter((r) => r >= loud * 0.5).length / win.length;
  // Brightness: level of the high end (hats, claps, top-line synths) in the busier part of the track.
  const brightness = 20 * Math.log10(percentile([...hwin].sort((a, b) => a - b), 0.75) + 1e-9);

  // Punch: positive changes in high-band level between 23 ms frames, where the track is playing.
  let rise = 0;
  let count = 0;
  let prev = NaN;
  const floor = loud * 0.1;
  for (let f = start; f + sub <= end; f += sub) {
    let h = 0;
    let s = 0;
    for (let i = f; i < f + sub; i++) {
      const d = x[i] - x[i - 1];
      h += d * d;
      s += x[i] * x[i];
    }
    const level = 10 * Math.log10(h / sub + 1e-12);
    if (Math.sqrt(s / sub) >= floor) {
      if (!Number.isNaN(prev)) {
        rise += Math.max(0, level - prev);
        count++;
      }
      prev = level;
    } else prev = NaN;
  }
  const punch = count ? rise / count : 0;
  return { v: FEATURE_VERSION, loudness, sustain, brightness, punch };
}

export interface ScoredInput {
  id: string;
  features: AudioFeatures;
  bpm: number;
}

const WEIGHTS = { loudness: 0.8, sustain: 1, brightness: 0.7, punch: 1.2, bpm: 0.5 };

function zScores(values: number[]): number[] {
  const n = values.length;
  const mean = values.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
  return values.map((v) => (sd > 1e-9 ? (v - mean) / sd : 0));
}

/**
 * Energy 1 to 10 for each input, ranked against every input given.
 * Most tracks land between 3 and 8; only clear outliers reach 1 or 10.
 */
export function energiesFromFeatures(items: ScoredInput[]): Map<string, number> {
  const out = new Map<string, number>();
  if (items.length === 0) return out;
  if (items.length === 1) return out.set(items[0].id, 5);
  const cols = {
    loudness: zScores(items.map((i) => i.features.loudness)),
    sustain: zScores(items.map((i) => i.features.sustain)),
    brightness: zScores(items.map((i) => i.features.brightness)),
    punch: zScores(items.map((i) => i.features.punch)),
    bpm: zScores(items.map((i) => Math.min(i.bpm, 200))),
  };
  const raw = items.map(
    (_, k) =>
      cols.loudness[k] * WEIGHTS.loudness +
      cols.sustain[k] * WEIGHTS.sustain +
      cols.brightness[k] * WEIGHTS.brightness +
      cols.punch[k] * WEIGHTS.punch +
      cols.bpm[k] * WEIGHTS.bpm,
  );
  const z = zScores(raw);
  items.forEach((it, k) => out.set(it.id, Math.min(10, Math.max(1, Math.round(5.5 + 1.8 * z[k])))));
  return out;
}

/** Plain-English reasons for a track's estimate compared with the others. */
export function describeFeatures(f: AudioFeatures, all: AudioFeatures[]): string[] {
  // Mid-rank, so tracks with equal values are not all called low.
  const rank = (get: (x: AudioFeatures) => number) => {
    const v = get(f);
    const below = all.filter((a) => get(a) < v).length;
    const same = all.filter((a) => get(a) === v).length;
    return (below + (same - 1) / 2) / Math.max(1, all.length - 1);
  };
  const out: string[] = [];
  const p = rank((a) => a.punch);
  if (p >= 0.75) out.push("hard-hitting drums");
  else if (p <= 0.25) out.push("softer drums");
  // Breakdowns are judged on the track itself: under 70% of the main section at full level.
  if (f.sustain < 0.7) out.push("long breakdowns");
  const b = rank((a) => a.brightness);
  if (b >= 0.75) out.push("bright");
  else if (b <= 0.25) out.push("dark, bass-led");
  return out;
}
