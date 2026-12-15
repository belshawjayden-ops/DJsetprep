"use client";

/**
 * Who is signed in, as an external store for useSyncExternalStore.
 * "unavailable" means Supabase is not configured: the app runs in browser-only mode.
 */
import type { PlanId } from "@/lib/billing/plans";
import { getBrowserSupabase } from "@/lib/supabase/client";

export interface SessionUser {
  id: string;
  email: string;
  plan: PlanId;
}

export type SessionState =
  | { status: "loading" }
  | { status: "unavailable" }
  | { status: "signed-out" }
  | { status: "signed-in"; user: SessionUser };

type Listener = () => void;
const listeners = new Set<Listener>();
let state: SessionState = { status: "loading" };
let started = false;
const SERVER: SessionState = { status: "loading" };

function set(next: SessionState) {
  const same =
    next.status === state.status &&
    (next.status !== "signed-in" ||
      (state.status === "signed-in" &&
        state.user.id === next.user.id &&
        state.user.email === next.user.email &&
        state.user.plan === next.user.plan));
  if (same) return;
  state = next;
  listeners.forEach((l) => l());
}

async function loadPlan(userId: string): Promise<PlanId> {
  const sb = getBrowserSupabase();
  if (!sb) return "free";
  const { data } = await sb.from("profiles").select("plan").eq("id", userId).maybeSingle();
  return data?.plan === "pro" ? "pro" : "free";
}

export const sessionStore = {
  subscribe(l: Listener) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  getSnapshot: () => state,
  getServerSnapshot: () => SERVER,

  start() {
    if (started) return;
    started = true;
    const sb = getBrowserSupabase();
    if (!sb) {
      set({ status: "unavailable" });
      return;
    }
    sb.auth.onAuthStateChange((_event, session) => {
      const u = session?.user;
      if (!u) {
        set({ status: "signed-out" });
        return;
      }
      // Never call Supabase inside this callback (it can deadlock): defer.
      setTimeout(async () => {
        const plan = await loadPlan(u.id);
        set({ status: "signed-in", user: { id: u.id, email: u.email ?? "", plan } });
      }, 0);
    });
  },

  /** Resolves once the session is known. */
  ready(): Promise<SessionState> {
    this.start();
    if (state.status !== "loading") return Promise.resolve(state);
    return new Promise((resolve) => {
      const off = this.subscribe(() => {
        if (state.status !== "loading") {
          off();
          resolve(state);
        }
      });
    });
  },

  /** Current plan for limit checks; signed-out and local users are on Free. */
  plan(): PlanId {
    return state.status === "signed-in" ? state.user.plan : "free";
  },

  /** Logs out this browser only; other devices stay logged in. */
  async signOut() {
    await getBrowserSupabase()?.auth.signOut({ scope: "local" });
  },
};
