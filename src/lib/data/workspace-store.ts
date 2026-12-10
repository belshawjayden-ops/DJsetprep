/**
 * Minimal external store for the user's workspace (tracks + sets).
 * Framework-agnostic; React binds to it via useSyncExternalStore.
 */
import type { WorkspaceData } from "@/lib/domain/schemas";
import { LocalWorkspaceRepository, type WorkspaceRepository } from "./repository";

export type WorkspaceState =
  | { status: "loading" }
  | { status: "error"; error: string }
  | { status: "ready"; data: WorkspaceData; seeded: boolean };

type Listener = () => void;

let state: WorkspaceState = { status: "loading" };
let repo: WorkspaceRepository | null = null;
let initialised = false;
const listeners = new Set<Listener>();

const SERVER_STATE: WorkspaceState = { status: "loading" };

function setState(next: WorkspaceState) {
  state = next;
  listeners.forEach((l) => l());
}

export const workspaceStore = {
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot: () => state,
  getServerSnapshot: () => SERVER_STATE,

  async init(repository?: WorkspaceRepository) {
    if (initialised) return;
    initialised = true;
    try {
      repo = repository ?? new LocalWorkspaceRepository(window.localStorage);
      const result = await repo.load();
      setState(
        result.ok
          ? { status: "ready", data: result.data, seeded: result.seeded }
          : { status: "error", error: result.error },
      );
    } catch (err) {
      setState({
        status: "error",
        error: err instanceof Error ? err.message : "Could not load workspace.",
      });
    }
  },

  /** Replace the stored workspace with a fresh copy of the sample library. */
  async reset() {
    if (!repo) return;
    const data = await repo.reset();
    setState({ status: "ready", data, seeded: true });
  },

  async update(mutator: (draft: WorkspaceData) => WorkspaceData) {
    if (state.status !== "ready" || !repo) {
      throw new Error("Workspace is not ready.");
    }
    const next = mutator(state.data);
    await repo.save(next);
    setState({ status: "ready", data: next, seeded: false });
  },
};
