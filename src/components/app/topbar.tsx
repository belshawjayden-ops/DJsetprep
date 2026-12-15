"use client";

import { Menu, X } from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { appNav, isActive } from "@/config/app-nav";
import { SidebarContent } from "./sidebar";

export function Topbar() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-ink-700 bg-ink-950/85 px-4 backdrop-blur-md lg:hidden">
        <button
          onClick={() => setOpen(true)}
          className="grid size-9 place-items-center rounded-md text-fg-muted hover:bg-ink-800"
          aria-label="Open navigation"
        >
          <Menu className="size-5" />
        </button>
        <span className="text-sm font-medium text-fg">
          <Suspense fallback="DJ SetPrep">
            <CurrentLabel />
          </Suspense>
        </span>
      </header>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <button
            className="absolute inset-0 bg-black/60"
            aria-label="Close navigation"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-[260px] border-r border-ink-700 bg-ink-900 animate-fade-up">
            <button
              onClick={() => setOpen(false)}
              className="absolute right-2 top-2.5 grid size-9 place-items-center rounded-md text-fg-muted hover:bg-ink-800"
              aria-label="Close navigation"
            >
              <X className="size-5" />
            </button>
            <SidebarContent onNavigate={() => setOpen(false)} />
          </div>
        </div>
      ) : null}
    </>
  );
}

function CurrentLabel() {
  const pathname = usePathname();
  return appNav.find((i) => isActive(pathname, i))?.label ?? "DJ SetPrep";
}
