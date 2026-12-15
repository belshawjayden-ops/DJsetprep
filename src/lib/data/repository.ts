/**
 * Persistence boundary. The UI only talks to a WorkspaceRepository, never to
 * localStorage or Supabase directly (see cloud-repository.ts).
 */
import { workspaceSchema, type WorkspaceData } from "@/lib/domain/schemas";
import { buildSampleTracks } from "./sample-tracks";

export type LoadResult =
  | { ok: true; data: WorkspaceData; seeded: boolean }
  | { ok: false; error: string };

export interface WorkspaceRepository {
  readonly kind: "local" | "supabase";
  load(): Promise<LoadResult>;
  /** prev is the last saved state, so remote repositories can write only what changed. */
  save(data: WorkspaceData, prev?: WorkspaceData): Promise<void>;
  reset(): Promise<WorkspaceData>;
}

const STORAGE_KEY = "djsetprep:workspace:v1";

export function createSeedWorkspace(now = new Date()): WorkspaceData {
  return { schemaVersion: 1, tracks: buildSampleTracks(now), sets: [] };
}

/** Browser-only repository for local development without credentials. */
export class LocalWorkspaceRepository implements WorkspaceRepository {
  readonly kind = "local" as const;

  constructor(private readonly storage: Storage) {}

  async load(): Promise<LoadResult> {
    const raw = this.storage.getItem(STORAGE_KEY);
    if (raw === null) {
      const seed = createSeedWorkspace();
      this.storage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return { ok: true, data: seed, seeded: true };
    }
    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      return { ok: false, error: "Saved workspace data is corrupted (invalid JSON)." };
    }
    const parsed = workspaceSchema.safeParse(json);
    if (!parsed.success) {
      return {
        ok: false,
        error: "Saved workspace data does not match the expected format.",
      };
    }
    return { ok: true, data: parsed.data, seeded: false };
  }

  /** Read without seeding: null when nothing usable is stored. */
  peek(): WorkspaceData | null {
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (raw === null) return null;
      const parsed = workspaceSchema.safeParse(JSON.parse(raw));
      return parsed.success ? parsed.data : null;
    } catch {
      return null;
    }
  }

  async save(data: WorkspaceData): Promise<void> {
    const parsed = workspaceSchema.parse(data);
    this.storage.setItem(STORAGE_KEY, JSON.stringify(parsed));
  }

  async reset(): Promise<WorkspaceData> {
    const seed = createSeedWorkspace();
    this.storage.setItem(STORAGE_KEY, JSON.stringify(seed));
    return seed;
  }
}
