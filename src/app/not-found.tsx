import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-1 flex-col items-center justify-center gap-6 px-5 text-center">
      <Link href="/" aria-label="DJ SetPrep home">
        <Logo />
      </Link>
      <div>
        <p className="font-mono text-[12px] uppercase tracking-[0.2em] text-fg-subtle">404</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-fg">This page is not in the crate</h1>
        <p className="mt-2 text-[14px] text-fg-muted">The link may be old, or the page has moved.</p>
      </div>
      <div className="flex gap-2">
        <ButtonLink href="/">Home</ButtonLink>
        <ButtonLink href="/dashboard" variant="secondary">
          Open the app
        </ButtonLink>
      </div>
    </main>
  );
}
