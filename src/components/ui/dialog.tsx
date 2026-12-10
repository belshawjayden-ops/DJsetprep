"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Modal built on the native <dialog> element: focus trapping, Escape to
 * close and inert background come from the browser.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        // Click on the backdrop (the dialog element itself) closes.
        if (e.target === e.currentTarget) onClose();
      }}
      className={cn(
        "m-auto w-[calc(100%-2rem)] max-w-lg rounded-lg border border-ink-600 bg-ink-900 p-0 text-fg shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-[2px] open:animate-fade-up",
        className,
      )}
    >
      {open ? (
        <div>
          <header className="flex items-start justify-between gap-4 border-b border-ink-700 px-5 py-4">
            <div>
              <h2 className="text-[15px] font-semibold text-fg">{title}</h2>
              {description ? <p className="mt-0.5 text-[13px] text-fg-subtle">{description}</p> : null}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="-mr-1.5 grid size-8 place-items-center rounded-md text-fg-subtle hover:bg-ink-800 hover:text-fg"
              aria-label="Close"
            >
              <X className="size-4" />
            </button>
          </header>
          {children}
        </div>
      ) : null}
    </dialog>
  );
}
