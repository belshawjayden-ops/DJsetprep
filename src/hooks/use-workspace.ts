"use client";

import { useEffect, useSyncExternalStore } from "react";
import { workspaceStore } from "@/lib/data/workspace-store";

export function useWorkspace() {
  const state = useSyncExternalStore(
    workspaceStore.subscribe,
    workspaceStore.getSnapshot,
    workspaceStore.getServerSnapshot,
  );

  useEffect(() => {
    void workspaceStore.init();
  }, []);

  return state;
}
