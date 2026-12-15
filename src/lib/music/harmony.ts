/**
 * Transition engine: rates the move from one track to the next using the
 * Camelot wheel, BPM difference and energy change. Pure metadata maths. It
 * does not listen to audio, so labels are guidance, not a guarantee.
 */
import { camelotParts, type CamelotKey } from "./camelot";

export const TIERS = ["excellent", "compatible", "experimental", "risk"] as const;
export type Tier = (typeof TIERS)[number];

export const TIER_LABEL: Record<Tier, string> = {
  excellent: "Excellent",
  compatible: "Compatible",
  experimental: "Experimental",
  risk: "Risky",
};

const RANK: Record<Tier, number> = { excellent: 0, compatible: 1, experimental: 2, risk: 3 };
export const worstTier = (...tiers: Tier[]): Tier => tiers.reduce((a, b) => (RANK[b] > RANK[a] ? b : a));
export const tierRank = (t: Tier) => RANK[t];

/* ------------------------------------------------------------------ Key */

export type KeyRelation =
  | "same"
  | "adjacent-up"
  | "adjacent-down"
  | "relative"
  | "diagonal"
  | "diagonal-other"
  | "boost-two"
  | "drop-two"
  | "semitone-up"
  | "semitone-down"
  | "clash";

export interface KeyResult {
  relation: KeyRelation | "unknown";
  tier: Tier | null;
  name: string;
  explanation: string;
}

/** Steps clockwise round the wheel from a to b, 0..11. */
const stepsUp = (a: number, b: number) => (((b - a) % 12) + 12) % 12;

export function rateKey(from: CamelotKey | null, to: CamelotKey | null): KeyResult {
  if (!from || !to) {
    return {
      relation: "unknown",
      tier: null,
      name: "Key unknown",
      explanation: "One of these tracks has no key, so the harmonic match cannot be checked. Add the key in your library.",
    };
  }
  const a = camelotParts(from);
  const b = camelotParts(to);
  const up = stepsUp(a.number, b.number);
  const sameMode = a.mode === b.mode;

  if (sameMode) {
    switch (up) {
      case 0:
        return { relation: "same", tier: "excellent", name: "Same key", explanation: `Both tracks are in ${from}, so melodies and basslines sit together naturally.` };
      case 1:
        return { relation: "adjacent-up", tier: "excellent", name: "Adjacent key", explanation: `${from} to ${to} is one step clockwise on the wheel (up a fifth). A smooth, slightly lifting move.` };
      case 11:
        return { relation: "adjacent-down", tier: "excellent", name: "Adjacent key", explanation: `${from} to ${to} is one step anticlockwise on the wheel (down a fifth). Smooth, with a slightly calmer feel.` };
      case 2:
        return { relation: "boost-two", tier: "experimental", name: "Two-step key boost", explanation: `${from} to ${to} jumps two steps up the wheel. It can lift the room, but long blends may clash: try a short mix or a drop swap.` };
      case 10:
        return { relation: "drop-two", tier: "experimental", name: "Two steps down", explanation: `${from} to ${to} moves two steps down the wheel. Keep the overlap short and let the new track take over quickly.` };
      case 7:
        return { relation: "semitone-up", tier: "experimental", name: "Semitone lift (+7)", explanation: `${from} to ${to} is up a semitone. A classic key-change lift, but blending melodies over each other will clash.` };
      case 5:
        return { relation: "semitone-down", tier: "experimental", name: "Semitone drop", explanation: `${from} to ${to} is down a semitone. Use a quick cut or a breakdown rather than a long blend.` };
    }
  } else {
    if (up === 0) {
      const into = b.mode === "B" ? "relative major" : "relative minor";
      const feel = b.mode === "B" ? "brighter" : "darker";
      return { relation: "relative", tier: "excellent", name: `Relative ${b.mode === "B" ? "major" : "minor"}`, explanation: `${from} and ${to} share the same notes. Moving to the ${into} keeps it harmonic with a ${feel} mood.` };
    }
    // Minor to major one step up (8A to 9B) or major to minor one step down (8B to 7A).
    if ((a.mode === "A" && up === 1) || (a.mode === "B" && up === 11)) {
      return { relation: "diagonal", tier: "compatible", name: "Diagonal mix", explanation: `${from} to ${to} changes mode and moves one step. Most notes are shared, so it usually blends well with a moderate overlap.` };
    }
    if (up === 1 || up === 11) {
      return { relation: "diagonal-other", tier: "experimental", name: "Mode change, one step", explanation: `${from} to ${to} changes mode the less common way round. Fewer shared notes, so test it before the gig.` };
    }
  }
  return { relation: "clash", tier: "risk", name: "Clashing keys", explanation: `${from} and ${to} are far apart on the wheel. Overlapping melodies are likely to clash: use a cut, an effect or a percussive section to change over.` };
}

/** Keys that mix well out of `key`, best first. */
export function compatibleKeys(key: CamelotKey): Array<{ key: CamelotKey; tier: Tier; name: string }> {
  const { number: n, mode } = camelotParts(key);
  const wrap = (x: number) => (((x - 1) % 12) + 12) % 12 + 1;
  const other = mode === "A" ? "B" : "A";
  const list: Array<[number, "A" | "B"]> = [
    [n, mode],
    [wrap(n + 1), mode],
    [wrap(n - 1), mode],
    [n, other],
    mode === "A" ? [wrap(n + 1), "B"] : [wrap(n - 1), "A"],
  ];
  return list.map(([num, m]) => {
    const k = `${num}${m}` as CamelotKey;
    const r = rateKey(key, k);
    return { key: k, tier: r.tier!, name: r.name };
  });
}

/* ------------------------------------------------------------------ BPM */

export interface BpmResult {
  tier: Tier;
  /** Percentage change from -> to, as played (after half/double time if used). */
  percent: number;
  halfDouble: boolean;
  name: string;
  explanation: string;
}

const pct = (from: number, to: number) => ((to - from) / from) * 100;
const round1 = (n: number) => Math.round(n * 10) / 10;

export function rateBpm(from: number, to: number): BpmResult {
  const direct = pct(from, to);
  const viaHalf = pct(from, to / 2);
  const viaDouble = pct(from, to * 2);
  const best = [direct, viaHalf, viaDouble].reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a));
  const halfDouble = best !== direct && Math.abs(direct) > 6;
  const p = halfDouble ? best : direct;
  const abs = Math.abs(p);
  const signed = `${p > 0 ? "+" : ""}${round1(p)}%`;
  const hd = halfDouble ? " using half or double time" : "";

  if (abs <= 2) {
    return { tier: "excellent", percent: round1(p), halfDouble, name: abs < 0.05 ? "Same tempo" : `${signed} tempo`, explanation: `A ${signed} tempo change${hd}. Small enough to beatmatch without anyone noticing.` };
  }
  if (abs <= 4) {
    return { tier: "compatible", percent: round1(p), halfDouble, name: `${signed} tempo`, explanation: `A ${signed} tempo change${hd}. Comfortable, though vocals may sound slightly off if you pitch without key lock.` };
  }
  if (abs <= 6) {
    return { tier: "experimental", percent: round1(p), halfDouble, name: `${signed} tempo`, explanation: `A ${signed} tempo change${hd}. Noticeable: ride the pitch gradually over the previous track, or use a short mix.` };
  }
  return { tier: "risk", percent: round1(p), halfDouble, name: `${signed} tempo`, explanation: `A ${signed} tempo change. Too big to blend cleanly: plan a cut, an echo out or a breakdown, or move a bridging track in between.` };
}

/* --------------------------------------------------------------- Energy */

export interface EnergyResult {
  delta: number | null;
  /** Energy never caps a transition below experimental: it changes the feel, not whether it clashes. */
  tier: Tier | null;
  name: string;
  explanation: string;
}

export function rateEnergy(from: number | null, to: number | null): EnergyResult {
  if (from === null || to === null) {
    return { delta: null, tier: null, name: "Energy not rated", explanation: "Rate energy on both tracks to see how this changes the room." };
  }
  const d = to - from;
  const abs = Math.abs(d);
  const signed = `${d > 0 ? "+" : ""}${d}`;
  if (abs === 0) return { delta: 0, tier: "excellent", name: "Energy holds", explanation: `Both tracks sit at energy ${from}. Keeps the floor where it is.` };
  if (abs <= 2) return { delta: d, tier: "excellent", name: `Energy ${signed}`, explanation: d > 0 ? `A gentle lift from ${from} to ${to}.` : `Eases off from ${from} to ${to}, which gives the crowd a breather.` };
  return {
    delta: d,
    tier: "experimental",
    name: `Energy ${signed}`,
    explanation:
      d > 0
        ? `A big jump from ${from} to ${to}. Can work as a deliberate moment; otherwise add a track in between.`
        : `A big drop from ${from} to ${to}. Risky on a busy floor unless you want a reset.`,
  };
}

/* ---------------------------------------------------------- Transition */

export interface TrackLike {
  bpm: number;
  camelotKey: CamelotKey | null;
  energy: number;
  energyUnset?: boolean;
}

export interface TransitionReport {
  /** Overall tier, or null when the key is unknown (BPM and energy still rated). */
  tier: Tier | null;
  key: KeyResult;
  bpm: BpmResult;
  energy: EnergyResult;
  /** Short line for the running order, e.g. "Adjacent key · +1.6% tempo". */
  summary: string;
}

export function rateTransition(from: TrackLike, to: TrackLike): TransitionReport {
  const key = rateKey(from.camelotKey, to.camelotKey);
  const bpm = rateBpm(from.bpm, to.bpm);
  const energy = rateEnergy(from.energyUnset ? null : from.energy, to.energyUnset ? null : to.energy);
  const parts = [key.tier, bpm.tier, energy.tier].filter((t): t is Tier => t !== null);
  const tier = key.tier === null ? null : worstTier(...parts);
  const summary = [key.name, bpm.name, energy.delta !== null && energy.delta !== 0 ? energy.name : null]
    .filter(Boolean)
    .join(" · ");
  return { tier, key, bpm, energy, summary };
}
