"use client";

import { useState, useSyncExternalStore } from "react";
import { HardDriveUpload } from "lucide-react";
import { LocalWorkspaceRepository } from "@/lib/data/repository";
import { localItemsWorthCopying, mergeIntoAccount } from "@/lib/data/merge-local";
import { workspaceStore } from "@/lib/data/workspace-store";
import { useSession } from "@/hooks/use-session";
import type { WorkspaceData } from "@/lib/domain/schemas";
import { pluralise } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

const dismissKey = (userId: string) => `djsetprep:browser-copy-done:${userId}`;
const noop = () => () => {};

/** Offers to copy what a guest built in this browser into the account they just signed in to. */
export function BrowserDataImport({ account }: { account: WorkspaceData }) {
  const session = useSession();
  const [hidden, setHidden] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const userId = session.status === "signed-in" ? session.user.id : null;
  // Read once on the client; the server renders nothing.
  const local = useSyncExternalStore(
    noop,
    () => (typeof window === "undefined" ? null : cachedPeek()),
    () => null,
  );
  if (!userId || hidden || !local) return null;
  if (window.localStorage.getItem(dismissKey(userId))) return null;
  const copy = localItemsWorthCopying(local, account);
  if (!copy.tracks.length && !copy.sets.length) return null;

  const done = () => {
    window.localStorage.setItem(dismissKey(userId), new Date().toISOString());
    setHidden(true);
  };

  return (
    <div className="flex flex-col gap-3 rounded-md border border-accent-line bg-accent-soft px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-2.5">
        <HardDriveUpload className="mt-0.5 size-4 shrink-0 text-accent" />
        <div className="text-[13px] leading-relaxed text-fg-muted">
          <p>
            <span className="font-medium text-fg">This browser has work from before you logged in:</span>{" "}
            {[
              copy.tracks.length ? pluralise(copy.tracks.length, "track") : "",
              copy.sets.length ? pluralise(copy.sets.length, "set") : "",
            ]
              .filter(Boolean)
              .join(" and ")}
            . Copy it to your account?
          </p>
          {error ? <p className="mt-1 text-risk">{error}</p> : null}
        </div>
      </div>
      <div className="flex shrink-0 gap-2">
        <Button size="sm" variant="ghost" onClick={done} disabled={busy}>
          Not now
        </Button>
        <Button
          size="sm"
          disabled={busy}
          onClick={async () => {
            const plan = session.status === "signed-in" ? session.user.plan : "free";
            setError(null);
            setBusy(true);
            try {
              let failure: string | null = null;
              await workspaceStore.update((current) => {
                const r = mergeIntoAccount(current, localItemsWorthCopying(local, current), plan);
                if (!r.ok) {
                  failure = r.error;
                  return current;
                }
                return r.data;
              });
              if (failure) return setError(failure);
              toast("Copied to your account. The copy in this browser is unchanged.");
              done();
            } catch (err) {
              setError(err instanceof Error ? err.message : "Could not copy.");
            } finally {
              setBusy(false);
            }
          }}
        >
          Copy to my account
        </Button>
      </div>
    </div>
  );
}

let peeked: WorkspaceData | null | undefined;
function cachedPeek() {
  if (peeked === undefined) peeked = new LocalWorkspaceRepository(window.localStorage).peek();
  return peeked;
}
