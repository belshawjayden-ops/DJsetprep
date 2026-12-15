"use client";

import { workspaceStore } from "@/lib/data/workspace-store";
import { sessionStore } from "@/lib/auth/session-store";
import type { SetDetails } from "@/lib/domain/set-input";
import {
  addTracksToSet,
  clearSet,
  createSet,
  setTrackOrder,
  markSetExported,
  markSetReviewed,
  setTransitionOverride,
  deleteSet,
  duplicateSetAsVersion,
  moveInSet,
  removeFromSet,
  updateSetDetails,
} from "@/lib/domain/set-mutations";
import { setEnergyForTracks, setEnergyMap } from "@/lib/domain/track-mutations";
import { toast } from "@/components/ui/toast";
import { pluralise } from "@/lib/format";
import type { TransitionOverride } from "@/lib/domain/schemas";


function fail(err: unknown, fallback: string): false {
  toast(err instanceof Error && err.message ? err.message : fallback, "error");
  return false;
}

/** UI-facing set actions: persist, then report success or failure. */
export const setActions = {
  /** Returns the new set id, or null on failure. */
  async create(details: SetDetails): Promise<string | null> {
    const id = crypto.randomUUID();
    try {
      await workspaceStore.update((d) => createSet(d, details, { id, now: new Date(), plan: sessionStore.plan() }));
      toast(`Created “${details.name}”`);
      return id;
    } catch (err) {
      fail(err, "Could not create the set.");
      return null;
    }
  },

  async updateDetails(id: string, details: SetDetails): Promise<boolean> {
    try {
      await workspaceStore.update((d) => updateSetDetails(d, id, details, new Date()));
      toast("Set details saved");
      return true;
    } catch (err) {
      return fail(err, "Could not save the set.");
    }
  },

  async remove(id: string, name: string): Promise<boolean> {
    try {
      await workspaceStore.update((d) => deleteSet(d, id));
      toast(`Deleted “${name}”`);
      return true;
    } catch (err) {
      return fail(err, "Could not delete the set.");
    }
  },

  async duplicate(id: string): Promise<string | null> {
    const newId = crypto.randomUUID();
    try {
      await workspaceStore.update((d) =>
        duplicateSetAsVersion(d, id, {
          id: newId,
          now: new Date(),
          plan: sessionStore.plan(),
        }),
      );
      toast("Saved as a new version");
      return newId;
    } catch (err) {
      fail(err, "Could not copy the set.");
      return null;
    }
  },

  async addTracks(setId: string, trackIds: string[], index?: number): Promise<boolean> {
    try {
      let added = 0;
      await workspaceStore.update((d) => {
        const r = addTracksToSet(d, setId, trackIds, new Date(), index);
        added = r.added;
        return r.data;
      });
      if (added === 0) toast("Already in this set", "info");
      return added > 0;
    } catch (err) {
      return fail(err, "Could not add the track.");
    }
  },

  async removeTrack(setId: string, trackId: string): Promise<boolean> {
    try {
      await workspaceStore.update((d) => removeFromSet(d, setId, trackId, new Date()));
      return true;
    } catch (err) {
      return fail(err, "Could not remove the track.");
    }
  },

  async move(setId: string, from: number, to: number): Promise<boolean> {
    try {
      await workspaceStore.update((d) => moveInSet(d, setId, from, to, new Date()));
      return true;
    } catch (err) {
      return fail(err, "Could not move the track.");
    }
  },

  async clear(setId: string): Promise<boolean> {
    try {
      await workspaceStore.update((d) => clearSet(d, setId, new Date()));
      toast("Running order cleared");
      return true;
    } catch (err) {
      return fail(err, "Could not clear the set.");
    }
  },

  async setOrder(setId: string, trackIds: string[], message = "Running order updated"): Promise<boolean> {
    try {
      await workspaceStore.update((d) => setTrackOrder(d, setId, trackIds, new Date()));
      toast(message);
      return true;
    } catch (err) {
      return fail(err, "Could not update the running order.");
    }
  },

  async setEnergy(trackIds: string[], energy: number, opts: { quiet?: boolean } = {}): Promise<boolean> {
    try {
      await workspaceStore.update((d) => setEnergyForTracks(d, trackIds, energy));
      if (!opts.quiet) toast(`Energy ${energy} set on ${pluralise(trackIds.length, "track")}`);
      return true;
    } catch (err) {
      return fail(err, "Could not update energy.");
    }
  },

  async setEnergies(energies: Map<string, number>): Promise<boolean> {
    try {
      await workspaceStore.update((d) => setEnergyMap(d, energies));
      toast(`Energy saved on ${pluralise(energies.size, "track")}`);
      return true;
    } catch (err) {
      return fail(err, "Could not save the energy ratings.");
    }
  },

  async setOverride(
    setId: string,
    fromId: string,
    toId: string,
    override: TransitionOverride | null,
  ): Promise<boolean> {
    try {
      await workspaceStore.update((d) => setTransitionOverride(d, setId, fromId, toId, override, new Date()));
      toast(
        override && (override.tier || override.note?.trim()) ? "Transition note saved" : "Back to the suggested rating",
      );
      return true;
    } catch (err) {
      return fail(err, "Could not save the transition.");
    }
  },

  async markReviewed(setId: string): Promise<boolean> {
    try {
      await workspaceStore.update((d) => markSetReviewed(d, setId, new Date()));
      toast("Marked as reviewed");
      return true;
    } catch (err) {
      return fail(err, "Could not mark the set as reviewed.");
    }
  },

  async markExported(setId: string): Promise<boolean> {
    try {
      await workspaceStore.update((d) => markSetExported(d, setId, new Date()));
      return true;
    } catch (err) {
      return fail(err, "Could not record the export.");
    }
  },
};
