"use client";

import { useState, type ReactNode } from "react";
import { Button } from "./button";
import { Dialog } from "./dialog";

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  destructive,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  body: ReactNode;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => Promise<void> | void;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onClose={() => !busy && onClose()} title={title} className="max-w-md">
      <div className="px-5 py-4 text-[13px] leading-relaxed text-fg-muted">{body}</div>
      <footer className="flex justify-end gap-2 border-t border-ink-700 px-5 py-3.5">
        <Button variant="ghost" size="sm" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button
          size="sm"
          disabled={busy}
          className={destructive ? "bg-risk hover:bg-risk/85 active:bg-risk/75" : undefined}
          onClick={async () => {
            setBusy(true);
            try {
              await onConfirm();
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Working..." : confirmLabel}
        </Button>
      </footer>
    </Dialog>
  );
}
