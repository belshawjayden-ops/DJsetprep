/**
 * Moving a guest's browser workspace into their account. Pure, so tested.
 * Untouched sample tracks are left behind unless a set uses them.
 */
import type { WorkspaceData } from "@/lib/domain/schemas";
import { getEntitlements, type PlanId } from "@/lib/billing/plans";

export interface LocalCopyPlan {
  tracks: WorkspaceData["tracks"];
  sets: WorkspaceData["sets"];
}

export function localItemsWorthCopying(local: WorkspaceData, account: WorkspaceData): LocalCopyPlan {
  const haveTracks = new Set(account.tracks.map((t) => t.id));
  const haveSets = new Set(account.sets.map((s) => s.id));
  const sets = local.sets.filter((s) => !haveSets.has(s.id));
  const used = new Set(sets.flatMap((s) => s.trackIds));
  const tracks = local.tracks.filter((t) => !haveTracks.has(t.id) && (t.source !== "sample" || used.has(t.id)));
  return { tracks, sets };
}

export type MergeResult = { ok: true; data: WorkspaceData } | { ok: false; error: string };

export function mergeIntoAccount(account: WorkspaceData, copy: LocalCopyPlan, plan: PlanId): MergeResult {
  const e = getEntitlements(plan);
  const trackTotal = account.tracks.length + copy.tracks.length;
  const setTotal = account.sets.length + copy.sets.length;
  if (e.maxLibraryTracks !== null && trackTotal > e.maxLibraryTracks)
    return {
      ok: false,
      error: `That would make ${trackTotal} tracks, and the Free plan holds ${e.maxLibraryTracks}. Delete some tracks in this browser or your account first.`,
    };
  if (e.maxSavedSets !== null && setTotal > e.maxSavedSets)
    return {
      ok: false,
      error: `That would make ${setTotal} sets, and the Free plan allows ${e.maxSavedSets}. Delete a set first.`,
    };
  return {
    ok: true,
    data: { ...account, tracks: [...account.tracks, ...copy.tracks], sets: [...account.sets, ...copy.sets] },
  };
}
