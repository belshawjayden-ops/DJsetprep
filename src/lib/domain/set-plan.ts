/**
 * Read-only planning numbers for a set: timing, BPM path and data gaps.
 * Transition and energy analysis arrive in stage 5.
 */
import type { DjSet, Track } from "./schemas";

export interface PlannedSlot {
  track: Track;
  index: number;
  /** Seconds from the start of the set when this track starts (end-to-end, no overlap). */
  startSec: number;
  /** BPM the set's plan expects at this point, interpolated from start to end BPM. */
  targetBpm: number;
  /** Track BPM minus target, rounded to 0.1. */
  bpmOffset: number;
}

export interface SetPlan {
  slots: PlannedSlot[];
  plannedSec: number;
  targetSec: number;
  /** Positive: time left to fill. Negative: over target. */
  remainingSec: number;
  progress: number; // 0..1+, planned / target
  bpmRange: { min: number; max: number } | null;
  unknownKeys: number;
  unratedEnergy: number;
}

export function planSet(set: DjSet, tracksById: Map<string, Track>): SetPlan {
  const targetSec = set.targetDurationMin * 60;
  const tracks = set.trackIds.map((id) => tracksById.get(id)).filter((t): t is Track => Boolean(t));
  const plannedSec = tracks.reduce((s, t) => s + t.durationSec, 0);

  let elapsed = 0;
  const slots = tracks.map((track, index) => {
    // Position within the target length, capped at the end.
    const progress = targetSec > 0 ? Math.min(1, elapsed / targetSec) : 0;
    const targetBpm = Math.round((set.startBpm + (set.endBpm - set.startBpm) * progress) * 10) / 10;
    const slot: PlannedSlot = {
      track,
      index,
      startSec: elapsed,
      targetBpm,
      bpmOffset: Math.round((track.bpm - targetBpm) * 10) / 10,
    };
    elapsed += track.durationSec;
    return slot;
  });

  const bpms = tracks.map((t) => t.bpm);
  return {
    slots,
    plannedSec,
    targetSec,
    remainingSec: targetSec - plannedSec,
    progress: targetSec > 0 ? plannedSec / targetSec : 0,
    bpmRange: bpms.length ? { min: Math.min(...bpms), max: Math.max(...bpms) } : null,
    unknownKeys: tracks.filter((t) => !t.camelotKey).length,
    unratedEnergy: tracks.filter((t) => t.energyUnset).length,
  };
}

/** Human label for a set, including its version when it has siblings. */
export function setLabel(set: DjSet): string {
  return set.version > 1 ? `${set.name} (v${set.version})` : set.name;
}

/** True when this set belongs to a family with more than one version. */
export function hasVersions(set: DjSet, all: DjSet[]): boolean {
  return Boolean(set.versionOf) || all.some((s) => s.versionOf === set.id);
}
