"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { HardDrive, Plus } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { ButtonLink } from "@/components/ui/button";
import { appNav, isActive } from "@/config/app-nav";
import { cn } from "@/lib/utils";
import { PlanUsage } from "./plan-usage";

/**
 * The current path is request data on pages with ids in the URL, so the
 * active state streams in behind Suspense; the fallback is the same nav
 * without a highlighted item.
 */
export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Suspense fallback={<NavLinks pathname="" onNavigate={onNavigate} />}>
      <ActiveNav onNavigate={onNavigate} />
    </Suspense>
  );
}

function ActiveNav({ onNavigate }: { onNavigate?: () => void }) {
  return <NavLinks pathname={usePathname()} onNavigate={onNavigate} />;
}

function NavLinks({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-0.5" aria-label="App">
      {appNav.map((item) => {
        const active = isActive(pathname, item);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group relative flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[13px] font-medium transition-colors",
              active ? "bg-ink-800 text-fg" : "text-fg-muted hover:bg-ink-850 hover:text-fg",
            )}
          >
            {active ? (
              <span className="absolute inset-y-2 left-0 w-[2px] rounded-full bg-accent" />
            ) : null}
            <item.icon
              className={cn("size-4", active ? "text-accent" : "text-fg-subtle group-hover:text-fg-muted")}
              strokeWidth={1.9}
            />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center border-b border-ink-700 px-4">
        <Link href="/dashboard" onClick={onNavigate} aria-label="Dashboard">
          <Logo />
        </Link>
      </div>
      <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-3 py-4">
        <ButtonLink href="/sets/new" size="sm" className="w-full" onClick={onNavigate}>
          <Plus className="size-4" /> New set
        </ButtonLink>
        <div>
          <p className="mb-1.5 px-2.5 text-[10px] font-medium uppercase tracking-[0.14em] text-fg-subtle">
            Workspace
          </p>
          <SidebarNav onNavigate={onNavigate} />
        </div>
      </div>
      <div className="space-y-3 border-t border-ink-700 p-3">
        <PlanUsage />
        <div
          className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[11px] text-fg-subtle"
          title="Your data is saved in this browser until accounts are connected."
        >
          <HardDrive className="size-3.5" />
          Local mode: saved in this browser
        </div>
      </div>
    </div>
  );
}

export function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-dvh w-[232px] shrink-0 border-r border-ink-700 bg-ink-900 lg:block">
      <SidebarContent />
    </aside>
  );
}
