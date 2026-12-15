/**
 * Whole-set analysis built on the transition engine: one report per
 * transition (with the DJ's overrides applied), the energy and tempo
 * curves, and plain-English warnings.
 */
import { rateTransition, tierRank, type Tier, type TransitionReport } from "@/lib/music/harmony";
import type { DjSet, Track, TransitionOverride } from "./schemas";
import { planSet, type SetPlan } from "./set-plan";
import { transitionKey } from "./set-mutations";

export interface AnalysedTransition {
  index: number; // position of the track being mixed INTO (1..n-1)
  from: Track;
  to: Track;
  report: TransitionReport;
  override?: TransitionOverride;
  /** The tier to show: the DJ's override if set, else the engine's. */
  tier: Tier | null;
}

export interface CurvePoint {
  pos: number; // 1-based track position
  title: string;
  energy: number | null; // null when unrated
  bpm: number;
  targetBpm: number;
  startMin: number;
}

export interface SetWarning {
  id: string;
  severity: "risk" | "experimental" | "info";
  text: string;
  /** Track position this warning points at, if any. */
  pos?: number;
}

export interface SetAnalysis {
  plan: SetPlan;
  transitions: AnalysedTransition[];
  counts: Record<Tier | "unknown", number>;
  curve: CurvePoint[];
  warnings: SetWarning[];
  /** Position (0..1) in the set where the highest rated energy first appears. */
  peakAt: number | null;
}

export function analyseSet(set: DjSet, tracksById: Map<string, Track>): SetAnalysis {
  const plan = planSet(set, tracksById);
  const slots = plan.slots;
  const transitions: AnalysedTransition[] = [];
  for (let i = 1; i < slots.length; i++) {
    const from = slots[i - 1].track;
    const to = slots[i].track;
    const report = rateTransition(from, to);
    const override = set.transitionOverrides?.[transitionKey(from.id, to.id)];
    transitions.push({
      index: i,
      from,
      to,
      report,
      override,
      tier: override?.tier ?? report.tier,
    });
  }

  const counts = {
    excellent: 0,
    compatible: 0,
    experimental: 0,
    risk: 0,
    unknown: 0,
  };
  for (const t of transitions) counts[t.tier ?? "unknown"]++;

  const curve: CurvePoint[] = slots.map((s) => ({
    pos: s.index + 1,
    title: s.track.title,
    energy: s.track.energyUnset ? null : s.track.energy,
    bpm: s.track.bpm,
    targetBpm: s.targetBpm,
    startMin: Math.round((s.startSec / 60) * 10) / 10,
  }));

  const rated = curve.filter((p) => p.energy !== null);
  let peakAt: number | null = null;
  if (rated.length) {
    const max = Math.max(...rated.map((p) => p.energy!));
    const first = rated.find((p) => p.energy === max)!;
    peakAt = curve.length > 1 ? (first.pos - 1) / (curve.length - 1) : 0;
  }

  const warnings: SetWarning[] = [];
  for (const t of transitions) {
    const who = `${t.from.title} into ${t.to.title}`;
    if (t.override?.tier) continue; // the DJ has made their own call
    if (t.report.key.tier === "risk")
      warnings.push({
        id: `key-${t.index}`,
        severity: "risk",
        pos: t.index + 1,
        text: `${who}: keys clash (${t.from.camelotKey} to ${t.to.camelotKey}).`,
      });
    if (t.report.bpm.tier === "risk")
      warnings.push({
        id: `bpm-${t.index}`,
        severity: "risk",
        pos: t.index + 1,
        text: `${who}: ${t.report.bpm.name} change is too big to blend.`,
      });
    if (t.report.energy.delta !== null && Math.abs(t.report.energy.delta) >= 3)
      warnings.push({
        id: `energy-${t.index}`,
        severity: "experimental",
        pos: t.index + 1,
        text: `${who}: energy ${t.report.energy.delta > 0 ? "jumps" : "drops"} from ${t.from.energy} to ${t.to.energy}.`,
      });
  }
  if (set.startBpm < set.endBpm && peakAt !== null && rated.length >= 4 && peakAt < 0.4) {
    warnings.push({
      id: "early-peak",
      severity: "experimental",
      text: "Your highest energy arrives in the first 40% of a set that builds in tempo. Consider saving the peak for later.",
    });
  }
  const unknownKeys = transitions.filter((t) => t.report.key.tier === null).length;
  if (unknownKeys)
    warnings.push({
      id: "unknown-keys",
      severity: "info",
      text: `${unknownKeys === 1 ? "1 transition" : `${unknownKeys} transitions`} cannot be checked because a track has no key.`,
    });
  if (plan.unratedEnergy)
    warnings.push({
      id: "unrated",
      severity: "info",
      text: `${plan.unratedEnergy === 1 ? "1 track has" : `${plan.unratedEnergy} tracks have`} no energy rating, so the energy curve has gaps.`,
    });

  warnings.sort((a, b) => sev(a.severity) - sev(b.severity) || (a.pos ?? 0) - (b.pos ?? 0));
  return { plan, transitions, counts, curve, warnings, peakAt };
}

const sev = (s: SetWarning["severity"]) => (s === "risk" ? 0 : s === "experimental" ? 1 : 2);

/** Library tracks ranked by how well they follow `last`. Excludes tracks already in the set. */
export function suggestNext(last: Track, library: Track[], exclude: Set<string>, limit = 50) {
  return library
    .filter((t) => t.id !== last.id && !exclude.has(t.id))
    .map((t) => ({ track: t, report: rateTransition(last, t) }))
    .filter((x) => x.report.key.tier !== null && tierRank(x.report.key.tier) <= 1 && tierRank(x.report.bpm.tier) <= 1)
    .sort(
      (a, b) =>
        tierRank(a.report.tier ?? "risk") - tierRank(b.report.tier ?? "risk") ||
        Math.abs(a.report.bpm.percent) - Math.abs(b.report.bpm.percent),
    )
    .slice(0, limit);
}
