"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Download, KeyRound, LogOut, Trash2, UserRound } from "lucide-react";
import { useSession } from "@/hooks/use-session";
import { useWorkspace } from "@/hooks/use-workspace";
import { sessionStore } from "@/lib/auth/session-store";
import { workspaceStore } from "@/lib/data/workspace-store";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { PLANS } from "@/lib/billing/plans";
import { pluralise } from "@/lib/format";
import { PageHeader } from "@/components/app/page-header";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { Button, ButtonLink } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Dialog } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { toast } from "@/components/ui/toast";

export function AccountView() {
  const session = useSession();
  const ws = useWorkspace();
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  const header = <PageHeader title="Account" description="Your login, plan and data." />;

  if (session.status === "loading") {
    return (
      <div className="space-y-6">
        {header}
        <Skeleton className="h-48 w-full max-w-2xl" />
      </div>
    );
  }

  if (session.status !== "signed-in") {
    return (
      <div className="space-y-6">
        {header}
        <Panel className="max-w-2xl">
          <EmptyState
            icon={UserRound}
            title="You are not logged in"
            description={
              session.status === "unavailable"
                ? "Accounts are not switched on for this site yet. Your work is saved in this browser."
                : "Your work is saved in this browser only. Create a free account to keep it safe and use it on other devices."
            }
            action={
              session.status === "signed-out" ? (
                <div className="flex gap-2">
                  <ButtonLink href="/signup" size="sm">
                    Create account
                  </ButtonLink>
                  <ButtonLink href="/login" size="sm" variant="secondary">
                    Log in
                  </ButtonLink>
                </div>
              ) : undefined
            }
            className="py-14"
          />
        </Panel>
      </div>
    );
  }

  const { user } = session;
  const plan = PLANS[user.plan];

  const signOut = async () => {
    await workspaceStore.flush();
    await sessionStore.signOut();
    router.replace("/");
  };

  const download = () => {
    if (ws.status !== "ready") return;
    const payload = {
      exportedAt: new Date().toISOString(),
      account: { email: user.email, plan: user.plan },
      workspace: ws.data,
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `djsetprep-data-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="max-w-2xl space-y-6">
      {header}

      <Panel>
        <PanelHeader title="Login" />
        <dl className="divide-y divide-ink-800 px-4 pb-2 text-[13px]">
          <Row label="Email">{user.email}</Row>
          <Row label="Password">
            <ButtonLink href="/reset-password" size="sm" variant="secondary">
              <KeyRound className="size-3.5" /> Change password
            </ButtonLink>
          </Row>
          <Row label="Session">
            <Button size="sm" variant="secondary" onClick={signOut}>
              <LogOut className="size-3.5" /> Log out
            </Button>
          </Row>
        </dl>
      </Panel>

      <Panel>
        <PanelHeader title="Plan" />
        <div className="px-4 pb-4 pt-3 text-[13px] text-fg-muted">
          <p>
            <span className="font-medium text-fg">{plan.name}</span>
            {user.plan === "free" ? " · 500 tracks and 3 saved sets. Pro (£9.99 a month) is coming soon." : null}
          </p>
          {ws.status === "ready" ? (
            <p className="mt-1 text-fg-subtle">
              Using {pluralise(ws.data.tracks.length, "track")} and {pluralise(ws.data.sets.length, "set")}.
            </p>
          ) : null}
        </div>
      </Panel>

      <Panel>
        <PanelHeader title="Your data" description="Track metadata and sets only. We never receive your audio files." />
        <div className="flex flex-col gap-3 px-4 pb-4 pt-4 sm:flex-row">
          <Button variant="secondary" onClick={download} disabled={ws.status !== "ready"}>
            <Download className="size-4" /> Download my data (JSON)
          </Button>
          <Button
            variant="ghost"
            className="text-risk hover:bg-risk/10 hover:text-risk"
            onClick={() => setDeleting(true)}
          >
            <Trash2 className="size-4" /> Delete account
          </Button>
        </div>
      </Panel>

      <DeleteAccountDialog
        open={deleting}
        email={user.email}
        onClose={() => setDeleting(false)}
        onDeleted={async () => {
          await sessionStore.signOut();
          toast("Your account and its data have been deleted.");
          router.replace("/");
        }}
      />
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <dt className="text-fg-subtle">{label}</dt>
      <dd className="min-w-0 truncate text-right text-fg">{children}</dd>
    </div>
  );
}

function DeleteAccountDialog({
  open,
  email,
  onClose,
  onDeleted,
}: {
  open: boolean;
  email: string;
  onClose: () => void;
  onDeleted: () => Promise<void>;
}) {
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const matches = typed.trim().toLowerCase() === "delete";
  return (
    <Dialog open={open} onClose={() => !busy && onClose()} title="Delete your account?" className="max-w-md">
      <div className="space-y-3 px-5 py-4 text-[13px] leading-relaxed text-fg-muted">
        <p>
          This permanently deletes <span className="text-fg">{email}</span>, your library and all your sets. It cannot
          be undone. Download your data first if you want a copy.
        </p>
        <p>Your Rekordbox library and music files are not affected.</p>
        <label className="block">
          <span className="mb-1.5 block text-[12px] text-fg-muted">
            Type <span className="font-mono text-fg">DELETE</span> to confirm
          </span>
          <Input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
            aria-label="Type DELETE to confirm"
          />
        </label>
        {error ? <p className="text-risk">{error}</p> : null}
      </div>
      <footer className="flex justify-end gap-2 border-t border-ink-700 px-5 py-3.5">
        <Button variant="ghost" size="sm" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button
          size="sm"
          disabled={!matches || busy}
          className="bg-risk hover:bg-risk/85 active:bg-risk/75"
          onClick={async () => {
            const sb = getBrowserSupabase();
            if (!sb) return;
            setBusy(true);
            setError(null);
            await workspaceStore.flush();
            const { error: err } = await sb.rpc("delete_my_account");
            if (err) {
              setBusy(false);
              setError("Could not delete your account. Please try again, or email us and we will do it for you.");
              return;
            }
            await onDeleted();
          }}
        >
          Delete account
        </Button>
      </footer>
    </Dialog>
  );
}
