"use client";

import Link from "next/link";
import { Cloud, HardDrive, UserRound } from "lucide-react";
import { useSession } from "@/hooks/use-session";
import { Skeleton } from "@/components/ui/skeleton";

/** Where the workspace is saved, and the way in to sign up, log in or manage the account. */
export function AccountChip({ onNavigate }: { onNavigate?: () => void }) {
  const s = useSession();
  if (s.status === "loading") return <Skeleton className="h-9 w-full" />;

  if (s.status === "signed-in") {
    return (
      <Link
        href="/account"
        onClick={onNavigate}
        className="flex items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-ink-800"
        title="Account settings"
      >
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
          <UserRound className="size-3.5" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[12px] text-fg">{s.user.email}</span>
          <span className="flex items-center gap-1 text-[11px] text-fg-subtle">
            <Cloud className="size-3" /> Saved to your account
          </span>
        </span>
      </Link>
    );
  }

  return (
    <div className="space-y-2 px-2 py-1.5">
      <p className="flex items-center gap-2 text-[11px] text-fg-subtle">
        <HardDrive className="size-3.5 shrink-0" />
        Saved in this browser only
      </p>
      {s.status === "signed-out" ? (
        <p className="text-[11px] text-fg-subtle">
          <Link href="/signup" onClick={onNavigate} className="text-accent hover:text-accent-hover">
            Create a free account
          </Link>{" "}
          or{" "}
          <Link href="/login" onClick={onNavigate} className="text-accent hover:text-accent-hover">
            log in
          </Link>{" "}
          to keep your sets safe.
        </p>
      ) : null}
    </div>
  );
}
