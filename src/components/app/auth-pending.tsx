import { ArrowRight, HardDrive, KeyRound } from "lucide-react";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";

/**
 * Shown on login/signup until Supabase Auth is connected (stage 6).
 * Does not pretend to create accounts.
 */
export function AuthPending({ mode }: { mode: "login" | "signup" }) {
  const heading = mode === "login" ? "Log in to DJ SetPrep" : "Create your account";
  return (
    <div className="w-full max-w-[400px] rounded-lg border border-ink-700 bg-ink-900 p-7">
      <h1 className="text-xl font-semibold tracking-tight text-fg">{heading}</h1>
      <div className="mt-5 flex gap-3 rounded-md border border-accent-line bg-accent-soft p-3.5">
        <KeyRound className="mt-0.5 size-4 shrink-0 text-accent" />
        <p className="text-[13px] leading-relaxed text-fg-muted">
          Accounts are not connected yet. Email sign-in arrives with Supabase in build stage 6.
          You can use the full workspace now in local mode.
        </p>
      </div>
      <ButtonLink href="/dashboard" className="mt-5 w-full" size="lg">
        Open local workspace <ArrowRight className="size-4" />
      </ButtonLink>
      <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-fg-subtle">
        <HardDrive className="mt-0.5 size-3.5 shrink-0" />
        Local mode stores your library and sets in this browser only. Clearing site data removes them.
      </p>
      <p className="mt-6 border-t border-ink-700 pt-5 text-center text-[13px] text-fg-subtle">
        {mode === "login" ? (
          <>
            New here?{" "}
            <Link href="/signup" className="text-accent hover:text-accent-hover">
              Create an account
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link href="/login" className="text-accent hover:text-accent-hover">
              Log in
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
