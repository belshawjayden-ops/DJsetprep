/**
 * Pure mutations for sets. The store persists the result.
 */
import type { DjSet, TransitionOverride, WorkspaceData } from "./schemas";
import type { SetDetails } from "./set-input";
import { canCreateSet, getEntitlements, type PlanId } from "@/lib/billing/plans";

export class SetLimitError extends Error {
  constructor(public readonly limit: number) {
    super(`Your plan allows up to ${limit} saved sets. Delete a set or upgrade to Pro when it launches.`);
    this.name = "SetLimitError";
  }
}

function assertCanCreate(data: WorkspaceData, plan: PlanId) {
  if (!canCreateSet(plan, data.sets.length)) {
    throw new SetLimitError(getEntitlements(plan).maxSavedSets ?? 0);
  }
}

function findSet(data: WorkspaceData, id: string): DjSet {
  const set = data.sets.find((s) => s.id === id);
  if (!set) throw new Error("Set not found.");
  return set;
}

function replaceSet(data: WorkspaceData, next: DjSet): WorkspaceData {
  return { ...data, sets: data.sets.map((s) => (s.id === next.id ? next : s)) };
}

export function createSet(
  data: WorkspaceData,
  details: SetDetails,
  opts: { id: string; now: Date; plan: PlanId },
): WorkspaceData {
  assertCanCreate(data, opts.plan);
  const ts = opts.now.toISOString();
  const set: DjSet = { id: opts.id, ...details, trackIds: [], version: 1, createdAt: ts, updatedAt: ts };
  return { ...data, sets: [...data.sets, set] };
}

export function updateSetDetails(data: WorkspaceData, id: string, details: SetDetails, now: Date): WorkspaceData {
  const set = findSet(data, id);
  const { notes: _drop, ...rest } = set;
  void _drop;
  return replaceSet(data, { ...rest, ...details, updatedAt: now.toISOString() });
}

export function deleteSet(data: WorkspaceData, id: string): WorkspaceData {
  findSet(data, id);
  return { ...data, sets: data.sets.filter((s) => s.id !== id) };
}

/** Copy a set as the next version in its family. Counts towards the set limit. */
export function duplicateSetAsVersion(
  data: WorkspaceData,
  id: string,
  opts: { id: string; now: Date; plan: PlanId },
): WorkspaceData {
  assertCanCreate(data, opts.plan);
  const source = findSet(data, id);
  const root = source.versionOf ?? source.id;
  const family = data.sets.filter((s) => s.id === root || s.versionOf === root);
  const version = Math.max(...family.map((s) => s.version)) + 1;
  const ts = opts.now.toISOString();
  // A new version starts unreviewed and unexported.
  const { reviewedAt: _r, exportedAt: _e, ...rest } = source;
  void _r;
  void _e;
  const copy: DjSet = {
    ...rest,
    id: opts.id,
    trackIds: [...source.trackIds],
    version,
    versionOf: root,
    createdAt: ts,
    updatedAt: ts,
  };
  return { ...data, sets: [...data.sets, copy] };
}

/**
 * Add tracks to a set (at the end, or at `index`). Tracks already in the set
 * or not in the library are skipped. Returns how many were added.
 */
export function addTracksToSet(
  data: WorkspaceData,
  setId: string,
  trackIds: string[],
  now: Date,
  index?: number,
): { data: WorkspaceData; added: number; skipped: number } {
  const set = findSet(data, setId);
  const inLibrary = new Set(data.tracks.map((t) => t.id));
  const present = new Set(set.trackIds);
  const toAdd: string[] = [];
  for (const id of trackIds) {
    if (inLibrary.has(id) && !present.has(id)) {
      toAdd.push(id);
      present.add(id);
    }
  }
  if (toAdd.length === 0) return { data, added: 0, skipped: trackIds.length };
  const at = index === undefined ? set.trackIds.length : Math.max(0, Math.min(index, set.trackIds.length));
  const order = [...set.trackIds.slice(0, at), ...toAdd, ...set.trackIds.slice(at)];
  return {
    data: replaceSet(data, { ...set, trackIds: order, updatedAt: now.toISOString() }),
    added: toAdd.length,
    skipped: trackIds.length - toAdd.length,
  };
}

export function removeFromSet(data: WorkspaceData, setId: string, trackId: string, now: Date): WorkspaceData {
  const set = findSet(data, setId);
  return replaceSet(data, {
    ...set,
    trackIds: set.trackIds.filter((id) => id !== trackId),
    updatedAt: now.toISOString(),
  });
}

/** Move the track at `from` so it ends up at `to` (both indexes in the current order). */
export function moveInSet(data: WorkspaceData, setId: string, from: number, to: number, now: Date): WorkspaceData {
  const set = findSet(data, setId);
  const n = set.trackIds.length;
  if (from < 0 || from >= n) throw new Error("Track position out of range.");
  const target = Math.max(0, Math.min(to, n - 1));
  if (target === from) return data;
  const order = [...set.trackIds];
  const [moved] = order.splice(from, 1);
  order.splice(target, 0, moved);
  return replaceSet(data, { ...set, trackIds: order, updatedAt: now.toISOString() });
}

/** Replace the running order (auto-build). Ids must be unique tracks in the library. */
export function setTrackOrder(data: WorkspaceData, setId: string, trackIds: string[], now: Date): WorkspaceData {
  const set = findSet(data, setId);
  const inLibrary = new Set(data.tracks.map((t) => t.id));
  if (new Set(trackIds).size !== trackIds.length) throw new Error("A track appears twice in the order.");
  if (trackIds.some((id) => !inLibrary.has(id))) throw new Error("Some tracks are no longer in your library.");
  return replaceSet(data, { ...set, trackIds: [...trackIds], updatedAt: now.toISOString() });
}

export function clearSet(data: WorkspaceData, setId: string, now: Date): WorkspaceData {
  const set = findSet(data, setId);
  return replaceSet(data, { ...set, trackIds: [], updatedAt: now.toISOString() });
}

export const transitionKey = (fromId: string, toId: string) => `${fromId}>${toId}`;

/** Set or clear (null / empty) the DJ's own label and note for a transition. */
export function setTransitionOverride(
  data: WorkspaceData,
  setId: string,
  fromId: string,
  toId: string,
  override: TransitionOverride | null,
  now: Date,
): WorkspaceData {
  const set = findSet(data, setId);
  const key = transitionKey(fromId, toId);
  const next = { ...(set.transitionOverrides ?? {}) };
  const note = override?.note?.trim();
  if (!override || (!override.tier && !note)) delete next[key];
  else next[key] = { ...(override.tier ? { tier: override.tier } : {}), ...(note ? { note } : {}) };
  const { transitionOverrides: _old, ...rest } = set;
  void _old;
  return replaceSet(data, {
    ...rest,
    ...(Object.keys(next).length ? { transitionOverrides: next } : {}),
    updatedAt: now.toISOString(),
  });
}

export function markSetReviewed(data: WorkspaceData, setId: string, now: Date): WorkspaceData {
  const set = findSet(data, setId);
  return replaceSet(data, { ...set, reviewedAt: now.toISOString() });
}

export function markSetExported(data: WorkspaceData, setId: string, now: Date): WorkspaceData {
  const set = findSet(data, setId);
  return replaceSet(data, { ...set, exportedAt: now.toISOString() });
}
