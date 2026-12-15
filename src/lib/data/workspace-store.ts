/**
 * External store for the user's workspace (tracks + sets).
 * React binds to it via useSyncExternalStore.
 *
 * Signed in: data lives in Supabase. Signed out (or Supabase not set up):
 * data lives in this browser. Changes show instantly and are saved in order;
 * if a save fails, the store reloads what was really saved and the caller
 * gets the error to show.
 */
import type { WorkspaceData } from "@/lib/domain/schemas";
import { sessionStore, type SessionState } from "@/lib/auth/session-store";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { LocalWorkspaceRepository, type WorkspaceRepository } from "./repository";
import { SupabaseWorkspaceRepository } from "./cloud-repository";

export type StorageMode = "local" | "supabase";

export type WorkspaceState =
  | { status: "loading" }
  | { status: "error"; error: string; mode: StorageMode }
  | { status: "ready"; data: WorkspaceData; seeded: boolean; mode: StorageMode };

type Listener = () => void;

let state: WorkspaceState = { status: "loading" };
let repo: WorkspaceRepository | null = null;
/** Who the current repository belongs to: "local" or a user id. */
let owner: string | null = null;
/** Last state known to be persisted. */
let saved: WorkspaceData | null = null;
let generation = 0;
let saveChain: Promise<void> = Promise.resolve();
let initialised = false;
const listeners = new Set<Listener>();

const SERVER_STATE: WorkspaceState = { status: "loading" };

function setState(next: WorkspaceState) {
  state = next;
  listeners.forEach((l) => l());
}

async function connect(r: WorkspaceRepository, who: string) {
  const my = ++generation;
  repo = r;
  owner = who;
  saved = null;
  saveChain = Promise.resolve();
  setState({ status: "loading" });
  try {
    const result = await r.load();
    if (my !== generation) return;
    if (result.ok) {
      saved = result.data;
      setState({ status: "ready", data: result.data, seeded: result.seeded, mode: r.kind });
    } else {
      setState({ status: "error", error: result.error, mode: r.kind });
    }
  } catch (err) {
    if (my !== generation) return;
    setState({ status: "error", error: err instanceof Error ? err.message : "Could not load workspace.", mode: r.kind });
  }
}

function repoFor(s: SessionState): [WorkspaceRepository, string] {
  const sb = getBrowserSupabase();
  if (s.status === "signed-in" && sb) return [new SupabaseWorkspaceRepository(sb), s.user.id];
  return [new LocalWorkspaceRepository(window.localStorage), "local"];
}

function follow(s: SessionState) {
  if (s.status === "loading") return;
  const who = s.status === "signed-in" ? s.user.id : "local";
  if (who === owner) return;
  const [r, id] = repoFor(s);
  void connect(r, id);
}

export const workspaceStore = {
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot: () => state,
  getServerSnapshot: () => SERVER_STATE,

  /** Pass a repository to pin one (tests); otherwise follow the signed-in user. */
  async init(repository?: WorkspaceRepository) {
    if (initialised) return;
    initialised = true;
    if (repository) return connect(repository, "fixed");
    sessionStore.subscribe(() => follow(sessionStore.getSnapshot()));
    follow(await sessionStore.ready());
  },

  /** Load again from storage (after an error). */
  async reload() {
    if (repo && owner) await connect(repo, owner);
  },

  /**
   * Browser mode: replace everything with the sample library.
   * Account mode: fill an EMPTY account with the sample library (never deletes).
   */
  async reset() {
    if (!repo) return;
    const data = await repo.reset();
    saved = data;
    setState({ status: "ready", data, seeded: true, mode: repo.kind });
  },

  async update(mutator: (draft: WorkspaceData) => WorkspaceData) {
    if (state.status !== "ready" || !repo) {
      throw new Error("Workspace is not ready.");
    }
    const prev = state.data;
    const next = mutator(prev);
    if (next === prev) return;
    const r = repo;
    const my = generation;
    setState({ status: "ready", data: next, seeded: false, mode: r.kind });

    const job = saveChain.then(async () => {
      if (my !== generation) return;
      await r.save(next, saved ?? prev);
      if (my === generation) saved = next;
    });
    saveChain = job.catch(() => undefined);
    try {
      await job;
    } catch (err) {
      if (my === generation) {
        if (r.kind === "supabase") {
          const fresh = await r.load();
          if (my === generation && fresh.ok) {
            saved = fresh.data;
            setState({ status: "ready", data: fresh.data, seeded: false, mode: r.kind });
          }
        } else if (saved) {
          setState({ status: "ready", data: saved, seeded: false, mode: r.kind });
        }
      }
      throw err;
    }
  },

  /** Wait until all pending saves have finished (sign-out, tests). */
  flush: () => saveChain,
};
