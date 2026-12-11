import type { ReactNode } from "react";
import { FileWarning } from "lucide-react";
import { MarketingNav } from "@/components/marketing/marketing-nav";
import { MarketingFooter } from "@/components/marketing/sections";

/** Shared shell for legal pages. Shows a draft notice until legal review is done. */
export function LegalPage({
  title,
  updated,
  draft = true,
  children,
}: {
  title: string;
  updated: string;
  draft?: boolean;
  children: ReactNode;
}) {
  return (
    <>
      <MarketingNav />
      <main className="flex-1">
        <article className="mx-auto max-w-2xl px-5 py-16">
          <h1 className="text-3xl font-semibold tracking-tight text-fg">{title}</h1>
          <p className="mt-2 text-[13px] text-fg-subtle">Last updated {updated}</p>
          {draft ? (
            <div className="mt-6 flex gap-3 rounded-md border border-experimental/30 bg-experimental/10 p-4">
              <FileWarning className="mt-0.5 size-4 shrink-0 text-experimental" />
              <p className="text-[13px] leading-relaxed text-fg-muted">
                Draft. This page has not been reviewed by a lawyer yet and parts in square brackets
                still need filling in. It describes how the product works today.
              </p>
            </div>
          ) : null}
          <div className="legal mt-10 space-y-8 text-[14px] leading-relaxed text-fg-muted">{children}</div>
        </article>
      </main>
      <MarketingFooter />
    </>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-[17px] font-semibold tracking-tight text-fg">{title}</h2>
      {children}
    </section>
  );
}

export function LegalList({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-1.5 pl-5 marker:text-fg-subtle">{children}</ul>;
}
