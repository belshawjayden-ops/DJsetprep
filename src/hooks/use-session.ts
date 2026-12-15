"use client";

import { useEffect, useSyncExternalStore } from "react";
import { sessionStore } from "@/lib/auth/session-store";
import type { PlanId } from "@/lib/billing/plans";

export function useSession() {
  const state = useSyncExternalStore(sessionStore.subscribe, sessionStore.getSnapshot, sessionStore.getServerSnapshot);
  useEffect(() => sessionStore.start(), []);
  return state;
}

/** The signed-in user's plan; Free for guests and browser-only mode. */
export function usePlan(): PlanId {
  const s = useSession();
  return s.status === "signed-in" ? s.user.plan : "free";
}
