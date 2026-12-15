/**
 * Auto-build: picks and orders tracks for a set from key, BPM and energy
 * metadata. A beam search keeps the best few partial running orders at each
 * step, so one awkward early pick does not ruin the rest of the set.
 * Pure and deterministic: the same library and options give the same order.
 *
 * It uses the same ratings as the transition engine, so a set it builds is
 * rated well by the review panel. It does not listen to audio.
 */
import type { Track } from "@/lib/domain/schemas";
import { rateBpm, rateKey, type Tier } from "./harmony";

export const ENERGY_SHAPES = ["build", "arc", "steady", "ignore"] as const;
export type EnergyShape = (typeof ENERGY_SHAPES)[number];

export const ENERGY_SHAPE_LABEL: Record<EnergyShape, { label: string; hint: string }> = {
  build: { label: "Build up", hint: "Start low, finish at the peak" },
  arc: { label: "Peak, then ease off", hint: "Climb to a peak about two thirds in" },
  steady: { label: "Keep it steady", hint: "Hold a consistent groove" },
  ignore: { label: "Ignore energy", hint: "Only key and tempo matter" },
};

export interface AutoBuildOptions {
  targetSec: number;
  startBpm: number;
  endBpm: number;
  shape: EnergyShape;
}

export interface AutoBuildResult {
  tracks: Track[];
  plannedSec: number;
  /** True when the pool ran out before the target length was reached. */
  short: boolean;
  /** Tracks in the pool before filtering by tempo. */
  poolSize: number;
}

/** Energy the shape asks for at a point in the set (0..1), or null to ignore. */
export function energyTarget(shape: EnergyShape, p: number): number | null {
  const x = Math.max(0, Math.min(1, p));
  switch (shape) {
    case "build":
      return 3 + 6 * x;
    case "arc":
      return x <= 0.68 ? 4 + 5 * (x / 0.68) : 9 - 3 * ((x - 0.68) / 0.32);
    case "steady":
      return 6;
    case "ignore":
      return null;
  }
}

const KEY_COST: Record<Tier, number> = { excellent: 0, compatible: 1.5, experimental: 4, risk: 12 };
const BPM_COST: Record<Tier, number> = { excellent: 0, compatible: 1, experimental: 3, risk: 10 };
const UNKNOWN_KEY_COST = 5;

/** Memoised pair costs: ratings build strings, and the search asks the same pairs often. */
function makeCosts() {
  const keyCache = new Map<string, number>();
  const bpmCache = new Map<string, number>();
  return {
    key(a: Track, b: Track) {
      if (!a.camelotKey || !b.camelotKey) return UNKNOWN_KEY_COST;
      const k = a.camelotKey + b.camelotKey;
      let c = keyCache.get(k);
      if (c === undefined) {
        c = KEY_COST[rateKey(a.camelotKey, b.camelotKey).tier!];
        keyCache.set(k, c);
      }
      return c;
    },
    bpm(a: Track, b: Track) {
      const k = `${a.bpm}|${b.bpm}`;
      let c = bpmCache.get(k);
      if (c === undefined) {
        c = BPM_COST[rateBpm(a.bpm, b.bpm).tier];
        bpmCache.set(k, c);
      }
      return c;
    },
  };
}

interface State {
  seq: Track[];
  used: Set<string>;
  elapsed: number;
  cost: number;
  done: boolean;
}

function stepCost(
  costs: ReturnType<typeof makeCosts>,
  prev: Track | undefined,
  t: Track,
  elapsed: number,
  opts: AutoBuildOptions,
): number {
  const p = opts.targetSec > 0 ? Math.min(1, elapsed / opts.targetSec) : 0;
  const targetBpm = opts.startBpm + (opts.endBpm - opts.startBpm) * p;
  let cost = (Math.abs(t.bpm - targetBpm) / targetBpm) * 100 * 1.2;
  if (prev) {
    cost += costs.key(prev, t) + costs.bpm(prev, t);
    if (!prev.energyUnset && !t.energyUnset && Math.abs(t.energy - prev.energy) >= 3) cost += 3;
  }
  const want = energyTarget(opts.shape, p);
  if (want !== null) cost += t.energyUnset ? 2 : Math.abs(t.energy - want) * 1.2;
  return cost;
}

const BRANCH = 10;
const BEAM = 32;

function search(
  pool: Track[],
  opts: AutoBuildOptions,
  start: Track[],
  isDone: (s: State) => boolean,
  maxSteps: number,
): State {
  const costs = makeCosts();
  const initial: State = {
    seq: start,
    used: new Set(start.map((t) => t.id)),
    elapsed: start.reduce((s, t) => s + t.durationSec, 0),
    cost: 0,
    done: false,
  };
  initial.done = isDone(initial);
  let beam: State[] = [initial];

  for (let step = 0; step < maxSteps && beam.some((s) => !s.done); step++) {
    const next: State[] = [];
    for (const s of beam) {
      if (s.done) {
        next.push(s);
        continue;
      }
      const prev = s.seq.at(-1);
      const options = pool
        .filter((t) => !s.used.has(t.id))
        .map((t) => ({ t, c: stepCost(costs, prev, t, s.elapsed, opts) }))
        .sort((a, b) => a.c - b.c || (a.t.id < b.t.id ? -1 : 1))
        .slice(0, BRANCH);
      if (options.length === 0) {
        next.push({ ...s, done: true });
        continue;
      }
      for (const { t, c } of options) {
        const used = new Set(s.used);
        used.add(t.id);
        const n: State = { seq: [...s.seq, t], used, elapsed: s.elapsed + t.durationSec, cost: s.cost + c, done: false };
        n.done = isDone(n);
        next.push(n);
      }
    }
    // Compare by average cost per added track, so longer and shorter paths are fair.
    const added = (s: State) => Math.max(1, s.seq.length - start.length);
    beam = next.sort((a, b) => a.cost / added(a) - b.cost / added(b)).slice(0, BEAM);
  }
  return beam[0];
}

/**
 * Build a running order up to the target length. Tracks in `keep` stay at the
 * start in their current order and the search continues from the last one.
 */
export function autoBuild(library: Track[], opts: AutoBuildOptions, keep: Track[] = []): AutoBuildResult {
  const lo = Math.min(opts.startBpm, opts.endBpm) * 0.94;
  const hi = Math.max(opts.startBpm, opts.endBpm) * 1.06;
  const kept = new Set(keep.map((t) => t.id));
  const pool = library.filter((t) => !kept.has(t.id) && t.bpm >= lo && t.bpm <= hi);
  // Stop once the set is within two minutes of the target.
  const isDone = (s: State) => s.elapsed >= opts.targetSec - 120;
  const best = search(pool, opts, keep, isDone, 400);
  return {
    tracks: best.seq,
    plannedSec: best.elapsed,
    short: best.elapsed < opts.targetSec - 120,
    poolSize: library.length - kept.size,
  };
}

/** Re-order exactly these tracks for the smoothest flow. */
export function autoOrder(tracks: Track[], opts: AutoBuildOptions): Track[] {
  if (tracks.length < 3) return tracks;
  const isDone = (s: State) => s.seq.length === tracks.length;
  return search(tracks, opts, [], isDone, tracks.length).seq;
}
