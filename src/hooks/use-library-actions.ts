"use client";

import { workspaceStore } from "@/lib/data/workspace-store";
import type { TrackInput } from "@/lib/domain/track-input";
import {
  LibraryLimitError,
  addTrack,
  deleteTracks,
  importTracks,
  removeSampleTracks,
  updateTrack,
} from "@/lib/domain/track-mutations";
import { toast } from "@/components/ui/toast";
import { pluralise } from "@/lib/format";
import type { PlanId } from "@/lib/billing/plans";

// Billing is not live: everyone is on Free until Stripe is connected.
const CURRENT_PLAN: PlanId = "free";

function report(err: unknown, fallback: string) {
  const msg = err instanceof LibraryLimitError || err instanceof Error ? err.message : fallback;
  toast(msg || fallback, "error");
}

/** UI-facing library actions: persist, then report success or failure. */
export const libraryActions = {
  async add(input: TrackInput): Promise<boolean> {
    try {
      await workspaceStore.update((d) =>
        addTrack(d, input, { id: crypto.randomUUID(), now: new Date(), plan: CURRENT_PLAN }),
      );
      toast(`Added “${input.title}”`);
      return true;
    } catch (err) {
      report(err, "Could not add the track.");
      return false;
    }
  },

  async update(id: string, input: TrackInput): Promise<boolean> {
    try {
      await workspaceStore.update((d) => updateTrack(d, id, input));
      toast(`Saved changes to “${input.title}”`);
      return true;
    } catch (err) {
      report(err, "Could not save the track.");
      return false;
    }
  },

  async remove(ids: string[]): Promise<boolean> {
    try {
      await workspaceStore.update((d) => deleteTracks(d, ids));
      toast(`Deleted ${pluralise(ids.length, "track")}`);
      return true;
    } catch (err) {
      report(err, "Could not delete tracks.");
      return false;
    }
  },

  /** Import a batch in a single write. Optionally replaces the sample library. */
  async importMany(
    items: Parameters<typeof importTracks>[1],
    opts: { replaceSamples: boolean },
  ): Promise<{ ok: true; count: number } | { ok: false; error: string }> {
    try {
      await workspaceStore.update((d) => {
        const base = opts.replaceSamples ? removeSampleTracks(d) : d;
        return importTracks(base, items, {
          now: new Date(),
          plan: CURRENT_PLAN,
          makeId: () => crypto.randomUUID(),
        });
      });
      toast(`Imported ${pluralise(items.length, "track")}`);
      return { ok: true, count: items.length };
    } catch (err) {
      const error = err instanceof Error ? err.message : "Import failed. Nothing was saved.";
      toast(error, "error");
      return { ok: false, error };
    }
  },

  async removeSamples(): Promise<boolean> {
    try {
      await workspaceStore.update(removeSampleTracks);
      toast("Sample tracks removed");
      return true;
    } catch (err) {
      report(err, "Could not remove sample tracks.");
      return false;
    }
  },
};
