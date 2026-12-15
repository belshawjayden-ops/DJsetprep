/**
 * Supabase-backed workspace for signed-in users. Row Level Security limits
 * every query to the signed-in user's rows; we never send user_id ourselves
 * (the column defaults to auth.uid()).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { workspaceSchema, type WorkspaceData } from "@/lib/domain/schemas";
import { buildSampleTracks } from "./sample-tracks";
import type { LoadResult, WorkspaceRepository } from "./repository";
import {
  SET_COLUMNS,
  TRACK_COLUMNS,
  diffWorkspace,
  friendlyDbError,
  isEmptyDiff,
  rowToSet,
  rowToTrack,
  type SetRow,
  type TrackRow,
} from "./cloud-mapping";

const PAGE = 1000; // PostgREST max rows per request on Supabase
const CHUNK = 500;

export class CloudSaveError extends Error {}

const EMPTY: WorkspaceData = { schemaVersion: 1, tracks: [], sets: [] };

export class SupabaseWorkspaceRepository implements WorkspaceRepository {
  readonly kind = "supabase" as const;

  constructor(private readonly sb: SupabaseClient) {}

  private async all<R>(table: string, columns: string, order: string): Promise<R[]> {
    const out: R[] = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await this.sb
        .from(table)
        .select(columns)
        .order(order, { ascending: true })
        .order("id", { ascending: true })
        .range(from, from + PAGE - 1);
      if (error) throw new CloudSaveError(friendlyDbError(error));
      out.push(...(data as R[]));
      if (!data || data.length < PAGE) return out;
    }
  }

  async load(): Promise<LoadResult> {
    try {
      const [tracks, sets] = await Promise.all([
        this.all<TrackRow>("tracks", TRACK_COLUMNS, "date_added"),
        this.all<SetRow>("sets", SET_COLUMNS, "created_at"),
      ]);
      const parsed = workspaceSchema.safeParse({
        schemaVersion: 1,
        tracks: tracks.map(rowToTrack),
        sets: sets.map(rowToSet),
      });
      if (!parsed.success) return { ok: false, error: "Some data in your account is not in the expected format." };
      return { ok: true, data: parsed.data, seeded: false };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "Could not load your account." };
    }
  }

  async save(next: WorkspaceData, prev: WorkspaceData = EMPTY): Promise<void> {
    workspaceSchema.parse(next);
    const d = diffWorkspace(prev, next);
    if (isEmptyDiff(d)) return;
    const check = (error: { message?: string; code?: string } | null) => {
      if (error) throw new CloudSaveError(friendlyDbError(error));
    };
    // Deletes first so a swap (delete + add) never trips a plan limit.
    if (d.deleteSetIds.length) check((await this.sb.from("sets").delete().in("id", d.deleteSetIds)).error);
    for (let i = 0; i < d.deleteTrackIds.length; i += CHUNK)
      check(
        (
          await this.sb
            .from("tracks")
            .delete()
            .in("id", d.deleteTrackIds.slice(i, i + CHUNK))
        ).error,
      );
    for (let i = 0; i < d.upsertTracks.length; i += CHUNK)
      check(
        (await this.sb.from("tracks").upsert(d.upsertTracks.slice(i, i + CHUNK), { onConflict: "user_id,id" })).error,
      );
    if (d.upsertSets.length)
      check((await this.sb.from("sets").upsert(d.upsertSets, { onConflict: "user_id,id" })).error);
  }

  /** Only fills an EMPTY account with the sample library. Never deletes account data. */
  async reset(): Promise<WorkspaceData> {
    const current = await this.load();
    if (!current.ok) throw new CloudSaveError(current.error);
    if (current.data.tracks.length || current.data.sets.length) return current.data;
    const seeded: WorkspaceData = { schemaVersion: 1, tracks: buildSampleTracks(new Date()), sets: [] };
    await this.save(seeded, EMPTY);
    return seeded;
  }
}
